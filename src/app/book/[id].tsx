/**
 * @fileoverview Resource booking screen styled in Burgundy Wine & Warm Pearl with
 * an InteractiveCard resource header, GSAP picker motion, and duration presets.
 */

import { useMemo, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { addMinutes, differenceInMinutes, format } from 'date-fns';
import {
  ArrowLeft,
  Building2,
  CalendarPlus,
  ChevronDown,
  Clock,
  Info,
  SearchX,
  TriangleAlert,
  Users,
  type LucideIcon,
} from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/contexts/AuthContext';
import { GsapPressable, GsapReveal, GsapRotate } from '@/components/ui/animated';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { EmptyState } from '@/components/ui/empty-state';
import { InteractiveCard } from '@/components/ui/interactive-card';
import { QueryError } from '@/components/ui/query-error';
import { Skeleton } from '@/components/ui/skeleton';
import { api } from '@/lib/api';
import { resourceMeta } from '@/lib/meta';
import { useAppColors, useStyles } from '@/hooks/use-app-colors';
import { MaxContentWidth, Radius, elevation, type AppColors } from '@/constants/theme';
import type { Resource } from '@/types';

/**
 * Computes the next 15-minute boundary from the current wall clock time
 * so newly opened booking forms start on a clean interval.
 *
 * @returns A `Date` rounded up to the next quarter-hour mark.
 */
function defaultStart(): Date {
  const d = new Date();
  d.setMinutes(Math.ceil((d.getMinutes() + 1) / 15) * 15, 0, 0);
  return d;
}

/**
 * Quick-select reservation duration presets in minutes.
 */
const DURATIONS = [30, 60, 120, 180] as const;

/**
 * Detail and reservation screen for `/book/[id]`.
 *
 * @returns The rendered resource booking screen.
 */
export default function BookResourceScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user, activeTenant } = useAuth();
  const router = useRouter();
  const queryClient = useQueryClient();
  const insets = useSafeAreaInsets();
  const [start, setStart] = useState<Date>(() => defaultStart());
  const [end, setEnd] = useState<Date>(() => addMinutes(defaultStart(), 60));
  const [picker, setPicker] = useState<'start' | 'end' | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const c = useAppColors();
  const styles = useStyles(makeStyles);

  const {
    data: resource,
    isLoading,
    isError,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: ['resource', id],
    queryFn: async () => {
      const { resource: r } = await api.get(`/resources/${id}`);
      return r as Resource;
    },
    enabled: !!id,
  });

  const rawDuration = useMemo(() => differenceInMinutes(end, start), [start, end]);
  const durationMinutes = Math.max(0, rawDuration);
  const durationLabel =
    rawDuration <= 0
      ? '—'
      : durationMinutes >= 60
        ? `${Math.floor(durationMinutes / 60)}h${durationMinutes % 60 ? ` ${durationMinutes % 60}m` : ''}`
        : `${durationMinutes}m`;

  /**
   * Navigates back to the previous stack entry or falls back to the Resources tab.
   */
  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.navigate('/resources');
  };

  if (isLoading) {
    return (
      <View style={styles.container}>
        <TopBar onBack={goBack} title="Book resource" topInset={insets.top} />
        <View style={styles.skeletonPage}>
          <Skeleton width="100%" height={190} />
          <Skeleton width="100%" height={90} />
          <Skeleton width="100%" height={90} />
        </View>
      </View>
    );
  }

  if (isError) {
    return (
      <View style={styles.container}>
        <TopBar onBack={goBack} title="Book resource" topInset={insets.top} />
        <QueryError message={(queryError as Error)?.message} onRetry={() => void refetch()} />
      </View>
    );
  }

  if (!resource) {
    return (
      <View style={styles.container}>
        <TopBar onBack={goBack} title="Book resource" topInset={insets.top} />
        <EmptyState
          icon={SearchX}
          title="Resource not found"
          description="This resource may have been removed or is no longer available."
          actionLabel="Browse resources"
          onAction={() => router.replace('/resources')}
        />
      </View>
    );
  }

  if (!activeTenant || !user) {
    return (
      <View style={styles.container}>
        <TopBar onBack={goBack} title="Book resource" topInset={insets.top} />
        <EmptyState
          icon={Building2}
          title="Choose a campus first"
          description="Pick a campus or club from the Dashboard before booking a resource."
          actionLabel="Go to Dashboard"
          onAction={() => router.replace('/')}
        />
      </View>
    );
  }

  const meta = resourceMeta(resource.type, c);
  const TypeIcon = meta.icon;

  /**
   * Synchronizes the native date/time picker selection and keeps `end` strictly after `start`.
   */
  const handlePickerChange = (event: DateTimePickerEvent, selected?: Date) => {
    if (Platform.OS === 'android') setPicker(null);
    if (event.type === 'dismissed' || !selected) return;
    if (picker === 'start') {
      setStart(selected);
      // Keep end after start when the user pushes start past it.
      if (end <= selected) setEnd(addMinutes(selected, 60));
    } else {
      setEnd(selected);
    }
  };

  /**
   * Sets `end` relative to `start` using a quick duration preset chip.
   *
   * @param minutes - Duration offset in minutes.
   */
  const applyDuration = (minutes: number) => {
    setEnd(addMinutes(start, minutes));
    setError('');
  };

  /**
   * Validates the chosen window and submits the reservation to `POST /bookings`.
   */
  const handleBook = async (e?: unknown) => {
    (e as { preventDefault?: () => void } | undefined)?.preventDefault?.();
    setError('');
    if (start.getTime() < Date.now()) {
      setError('Start time must be in the future.');
      return;
    }
    if (end <= start) {
      setError('End time must be after the start time.');
      return;
    }
    setLoading(true);
    try {
      await api.post('/bookings', {
        resource_id: resource.id,
        start_time: start.toISOString(),
        end_time: end.toISOString(),
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['bookings'] }),
        queryClient.invalidateQueries({ queryKey: ['activity'] }),
      ]);
      Alert.alert('Booked!', 'Your booking request has been submitted.', [
        { text: 'OK', onPress: () => router.navigate('/bookings') },
      ]);
    } catch (err: unknown) {
      setError((err as Error)?.message || 'Booking failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.container}
    >
      <TopBar onBack={goBack} title="Book resource" topInset={insets.top} />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.page}>
          <InteractiveCard index={0} variant="burgundy" style={styles.resourceCard}>
            <View style={styles.resourceHeader}>
              <View style={[styles.typeIcon, { backgroundColor: meta.soft }]}>
                <TypeIcon size={26} color={meta.color} strokeWidth={2} />
              </View>
              <View style={styles.resourceTitleWrap}>
                <Text style={styles.name}>{resource.name}</Text>
                <Text style={styles.typeLabel}>{meta.label}</Text>
              </View>
              <Badge variant={resource.is_active ? 'success' : 'default'} dot>
                {resource.is_active ? 'Available' : 'Inactive'}
              </Badge>
            </View>

            {resource.description ? <Text style={styles.desc}>{resource.description}</Text> : null}

            <View style={styles.metaGrid}>
              <View style={styles.metaCell}>
                <Users size={15} color={c.cardDarkSubtext} strokeWidth={2.2} />
                <Text style={styles.metaLabel}>Capacity</Text>
                <Text style={styles.metaValue}>{resource.capacity ?? '—'}</Text>
              </View>
              <View style={styles.metaDivider} />
              <View style={styles.metaCell}>
                <Building2 size={15} color={c.cardDarkSubtext} strokeWidth={2.2} />
                <Text style={styles.metaLabel}>Campus</Text>
                <Text style={styles.metaValue} numberOfLines={1}>
                  {activeTenant.name}
                </Text>
              </View>
            </View>
          </InteractiveCard>

          <GsapReveal index={1} y={14}>
            <Text style={styles.sectionLabel}>When do you need it?</Text>

            <TimeField
              label="Starts"
              icon={CalendarPlus}
              date={start}
              active={picker === 'start'}
              onPress={() => setPicker(picker === 'start' ? null : 'start')}
            />
            <TimeField
              label="Ends"
              icon={Clock}
              date={end}
              active={picker === 'end'}
              onPress={() => setPicker(picker === 'end' ? null : 'end')}
            />

            <View style={styles.durationRow}>
              <Text style={styles.durationHint}>Duration</Text>
              <View style={styles.durationChips}>
                {DURATIONS.map((minutes) => (
                  <Chip
                    key={minutes}
                    label={minutes >= 60 ? `${minutes / 60}h` : `${minutes}m`}
                    active={durationMinutes === minutes}
                    onPress={() => applyDuration(minutes)}
                  />
                ))}
              </View>
            </View>
          </GsapReveal>

          {picker && (
            <GsapReveal y={-6} scale={0.98} duration={0.24} style={styles.pickerWrap}>
              <DateTimePicker
                value={picker === 'start' ? start : end}
                mode="datetime"
                display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                minimumDate={picker === 'start' ? new Date() : start}
                onChange={handlePickerChange}
              />
              {Platform.OS === 'ios' && (
                <Pressable
                  style={styles.pickerDone}
                  onPress={() => setPicker(null)}
                  accessibilityRole="button"
                >
                  <Text style={styles.pickerDoneText}>Done</Text>
                </Pressable>
              )}
            </GsapReveal>
          )}

          <GsapReveal index={2} y={14}>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Total duration</Text>
              <View style={styles.summaryBadge}>
                <Text style={styles.summaryValue}>{durationLabel}</Text>
              </View>
            </View>

            {error ? (
              <GsapReveal y={6} scale={0.98} duration={0.22}>
                <View style={styles.errorRow}>
                  <TriangleAlert size={16} color={c.danger} strokeWidth={2.2} />
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              </GsapReveal>
            ) : null}

            <Button
              label="Request booking"
              icon={CalendarPlus}
              size="lg"
              onPress={handleBook}
              loading={loading}
              disabled={loading}
              fullWidth
            />

            <View style={styles.note}>
              <Info size={15} color={c.textMuted} strokeWidth={2.2} />
              <Text style={styles.noteText}>
                Members: your request stays pending until a lead or admin approves it. Leads and
                admins: bookings are approved instantly.
              </Text>
            </View>
          </GsapReveal>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/**
 * Custom back-navigation header bar for the booking detail route.
 */
function TopBar({
  onBack,
  title,
  topInset = 0,
}: {
  onBack: () => void;
  title: string;
  topInset?: number;
}) {
  const c = useAppColors();
  const styles = useStyles(makeStyles);
  return (
    <View style={[styles.topBar, { paddingTop: topInset + 8 }]}>
      <GsapPressable
        onPress={onBack}
        pressedScale={0.92}
        hoverScale={1.04}
        hitSlop={10}
        accessibilityRole="button"
        accessibilityLabel="Go back"
        style={styles.backButton}
      >
        <ArrowLeft size={20} color={c.text} strokeWidth={2.3} />
      </GsapPressable>
      <Text style={styles.topBarTitle}>{title}</Text>
      <View style={styles.backButtonPlaceholder} />
    </View>
  );
}

/**
 * Interactive timestamp selector button displaying the formatted date/time and rotating chevron.
 */
function TimeField({
  label,
  icon: Icon,
  date,
  active,
  onPress,
}: {
  label: string;
  icon: LucideIcon;
  date: Date;
  active: boolean;
  onPress: () => void;
}) {
  const c = useAppColors();
  const styles = useStyles(makeStyles);
  return (
    <GsapPressable
      onPress={onPress}
      pressedScale={0.985}
      hoverScale={1.008}
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${format(date, 'EEEE, MMMM d, h:mm a')}`}
      style={[styles.timeField, active && styles.timeFieldActive]}
    >
      <View style={[styles.timeIcon, active && styles.timeIconActive]}>
        <Icon size={17} color={active ? c.brand : c.textSecondary} strokeWidth={2.2} />
      </View>
      <View style={styles.timeTextWrap}>
        <Text style={styles.timeLabel}>{label}</Text>
        <Text style={styles.timeValue}>{format(date, 'EEE, MMM d · h:mm a')}</Text>
      </View>
      <GsapRotate active={active}>
        <ChevronDown size={18} color={active ? c.brand : c.textMuted} strokeWidth={2.2} />
      </GsapRotate>
    </GsapPressable>
  );
}

const makeStyles = (c: AppColors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: c.bg,
    },
    topBar: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
      paddingBottom: 10,
      backgroundColor: c.bg,
    },
    backButton: {
      width: 38,
      height: 38,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
      ...elevation(c, 'sm'),
    },
    backButtonPlaceholder: {
      width: 38,
      height: 38,
    },
    topBarTitle: {
      fontSize: 16,
      fontWeight: '800',
      color: c.text,
      letterSpacing: -0.3,
    },
    scrollContent: {
      paddingBottom: 40,
    },
    page: {
      width: '100%',
      maxWidth: MaxContentWidth,
      alignSelf: 'center',
      paddingHorizontal: 20,
    },
    resourceCard: {
      borderRadius: Radius.xl,
      marginBottom: 20,
    },
    resourceHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    typeIcon: {
      width: 52,
      height: 52,
      borderRadius: 16,
      alignItems: 'center',
      justifyContent: 'center',
    },
    resourceTitleWrap: {
      flex: 1,
    },
    name: {
      fontSize: 18,
      fontWeight: '800',
      color: c.cardDarkText,
      letterSpacing: -0.3,
    },
    typeLabel: {
      fontSize: 12,
      fontWeight: '700',
      color: c.cardDarkSubtext,
      marginTop: 2,
      textTransform: 'capitalize',
    },
    desc: {
      fontSize: 14,
      color: c.cardDarkSubtext,
      lineHeight: 20,
      marginTop: 14,
    },
    metaGrid: {
      flexDirection: 'row',
      alignItems: 'center',
      marginTop: 16,
      paddingTop: 14,
      borderTopWidth: 1,
      borderTopColor: c.borderLight,
    },
    metaCell: {
      flex: 1,
      gap: 3,
    },
    metaDivider: {
      width: 1,
      alignSelf: 'stretch',
      backgroundColor: c.borderLight,
      marginHorizontal: 14,
    },
    metaLabel: {
      fontSize: 10,
      fontWeight: '700',
      color: c.cardDarkSubtext,
      textTransform: 'uppercase',
      letterSpacing: 0.6,
      marginTop: 3,
    },
    metaValue: {
      fontSize: 14,
      fontWeight: '700',
      color: c.cardDarkText,
    },
    sectionLabel: {
      fontSize: 12,
      fontWeight: '800',
      color: c.textSecondary,
      marginBottom: 10,
      marginLeft: 2,
      textTransform: 'uppercase',
      letterSpacing: 0.8,
    },
    timeField: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      backgroundColor: c.surface,
      borderWidth: 1.5,
      borderColor: c.border,
      borderRadius: Radius.md,
      paddingHorizontal: 14,
      paddingVertical: 12,
      marginBottom: 10,
      ...elevation(c, 'sm'),
    },
    timeFieldActive: {
      borderColor: c.brand,
    },
    timeIcon: {
      width: 38,
      height: 38,
      borderRadius: 11,
      backgroundColor: c.surfaceAlt,
      alignItems: 'center',
      justifyContent: 'center',
    },
    timeIconActive: {
      backgroundColor: c.brandSoft,
    },
    timeTextWrap: {
      flex: 1,
    },
    timeLabel: {
      fontSize: 11,
      fontWeight: '700',
      color: c.textMuted,
      textTransform: 'uppercase',
      letterSpacing: 0.6,
    },
    timeValue: {
      fontSize: 15,
      fontWeight: '700',
      color: c.text,
      marginTop: 2,
    },
    durationRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      marginBottom: 16,
    },
    durationHint: {
      fontSize: 12,
      fontWeight: '700',
      color: c.textSecondary,
    },
    durationChips: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 6,
    },
    pickerWrap: {
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: Radius.md,
      marginBottom: 16,
      overflow: 'hidden',
    },
    pickerDone: {
      alignSelf: 'flex-end',
      paddingHorizontal: 16,
      paddingVertical: 10,
    },
    pickerDoneText: {
      fontSize: 14,
      fontWeight: '700',
      color: c.brand,
    },
    summaryRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: 12,
      paddingHorizontal: 14,
      borderRadius: Radius.md,
      backgroundColor: c.surfaceAlt,
      marginBottom: 14,
    },
    summaryLabel: {
      fontSize: 13,
      fontWeight: '700',
      color: c.textSecondary,
    },
    summaryBadge: {
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: Radius.pill,
      backgroundColor: c.brandSoft,
    },
    summaryValue: {
      fontSize: 14,
      fontWeight: '800',
      color: c.brandText,
    },
    errorRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      padding: 12,
      borderRadius: Radius.md,
      backgroundColor: c.dangerSoft,
      borderWidth: 1,
      borderColor: c.dangerBorder,
      marginBottom: 14,
    },
    errorText: {
      flex: 1,
      color: c.dangerText,
      fontSize: 13,
      fontWeight: '600',
    },
    note: {
      flexDirection: 'row',
      gap: 8,
      marginTop: 16,
      paddingHorizontal: 4,
    },
    noteText: {
      flex: 1,
      fontSize: 12,
      color: c.textMuted,
      lineHeight: 18,
    },
    skeletonPage: {
      paddingHorizontal: 20,
      gap: 14,
    },
  });
