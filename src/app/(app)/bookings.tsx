import { useMemo, useState } from 'react';
import {
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CalendarDays,
  CalendarX2,
  Check,
  Clock,
  UserRound,
  X,
} from 'lucide-react-native';
import { useAuth } from '@/contexts/AuthContext';
import { api } from '@/lib/api';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Chip } from '@/components/ui/chip';
import { Skeleton } from '@/components/ui/skeleton';
import { QueryError } from '@/components/ui/query-error';
import { EmptyState } from '@/components/ui/empty-state';
import { ScreenHeader } from '@/components/ui/screen-header';
import { formatShortDate, formatTimeRange } from '@/lib/meta';
import { useAppColors, useStyles } from '@/hooks/use-app-colors';
import { MaxContentWidth, Radius, type AppColors } from '@/constants/theme';
import type { Booking, BookingStatus } from '@/types';

const FILTERS: { value: 'all' | BookingStatus; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'cancelled', label: 'Cancelled' },
];

const STATUS_PRIORITY: Record<string, number> = {
  pending: 0,
  approved: 1,
  rejected: 2,
  cancelled: 3,
};

export default function BookingsScreen() {
  const { activeTenant, memberships } = useAuth();
  const queryClient = useQueryClient();
  const c = useAppColors();
  const styles = useStyles(makeStyles);
  const [statusFilter, setStatusFilter] = useState<'all' | BookingStatus>('all');
  const tenantId = activeTenant?.id;

  const membership = memberships.find((m) => m.tenant_id === tenantId);
  const canManage = Boolean(membership && (membership.role === 'admin' || membership.role === 'lead'));
  const isMember = Boolean(membership?.role === 'member');

  const {
    data: bookings = [],
    isLoading,
    isError,
    error,
    refetch,
    isRefetching,
  } = useQuery({
    queryKey: ['bookings', tenantId],
    queryFn: async () => {
      if (!tenantId) return [] as Booking[];
      const { bookings: list } = await api.get(`/bookings?tenant_id=${tenantId}`);
      return list as Booking[];
    },
    enabled: !!tenantId,
  });

  const counts = useMemo(() => {
    const base: Record<string, number> = { all: bookings.length };
    for (const booking of bookings) {
      base[booking.status] = (base[booking.status] ?? 0) + 1;
    }
    return base;
  }, [bookings]);

  const filtered = useMemo(() => {
    const list = statusFilter === 'all' ? bookings : bookings.filter((b) => b.status === statusFilter);
    return [...list].sort((a, b) => {
      const priority = (STATUS_PRIORITY[a.status] ?? 9) - (STATUS_PRIORITY[b.status] ?? 9);
      if (priority !== 0) return priority;
      return new Date(a.start_time).getTime() - new Date(b.start_time).getTime();
    });
  }, [bookings, statusFilter]);

  const invalidateAfterMutation = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['bookings'] }),
      queryClient.invalidateQueries({ queryKey: ['activity'] }),
    ]);
  };

  const handleCancel = (id: string) => {
    Alert.alert('Cancel booking', 'This will release the time slot. Continue?', [
      { text: 'Keep booking', style: 'cancel' },
      {
        text: 'Cancel booking',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.delete(`/bookings/${id}`);
            await invalidateAfterMutation();
          } catch (err: any) {
            Alert.alert('Error', err.message || 'Cancel failed');
          }
        },
      },
    ]);
  };

  const handleApproveReject = async (id: string, status: 'approved' | 'rejected') => {
    try {
      await api.patch(`/bookings/${id}`, { status });
      await invalidateAfterMutation();
    } catch (err: any) {
      Alert.alert('Error', err.message || `Failed to ${status} booking`);
    }
  };

  if (!tenantId) {
    return (
      <View style={styles.container}>
        <ScreenHeader title="Bookings" subtitle="Reservations for this campus" icon={CalendarDays} />
        <EmptyState
          icon={CalendarDays}
          title="Select a campus first"
          description="Go to the Dashboard and choose a campus or club to see its bookings."
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScreenHeader
        title="Bookings"
        subtitle={activeTenant?.name}
        icon={CalendarDays}
        right={
          canManage ? (
            <Badge variant="info" dot>
              {membership?.role}
            </Badge>
          ) : undefined
        }
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => void refetch()}
            tintColor={c.brand}
            colors={[c.brand]}
          />
        }
      >
        <View style={styles.page}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterRow}
          >
            {FILTERS.map((filter) => (
              <Chip
                key={filter.value}
                label={filter.label}
                count={counts[filter.value] ?? 0}
                active={statusFilter === filter.value}
                onPress={() => setStatusFilter(filter.value)}
              />
            ))}
          </ScrollView>

          {isLoading ? (
            <View style={styles.skeletonList}>
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} width="100%" height={128} />
              ))}
            </View>
          ) : isError ? (
            <QueryError message={(error as Error)?.message} onRetry={() => void refetch()} />
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={CalendarX2}
              title={
                statusFilter === 'all'
                  ? isMember
                    ? "You haven't booked anything yet"
                    : 'No bookings for this campus yet'
                  : `No ${statusFilter} bookings`
              }
              description={
                statusFilter === 'all'
                  ? 'Browse resources and make your first booking — it only takes a minute.'
                  : 'Try another status filter to see the rest of your reservations.'
              }
            />
          ) : (
            <View style={styles.listContent}>
              {filtered.map((item) => (
                <BookingCard
                  key={item.id}
                  booking={item}
                  onCancel={handleCancel}
                  onApproveReject={handleApproveReject}
                  canManage={canManage}
                />
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

function BookingCard({
  booking,
  onCancel,
  onApproveReject,
  canManage,
}: {
  booking: Booking;
  onCancel: (id: string) => void;
  onApproveReject: (id: string, status: 'approved' | 'rejected') => void;
  canManage: boolean;
}) {
  const c = useAppColors();
  const styles = useStyles(makeStyles);

  const statusStyles: Record<string, { bg: string; text: string; dot: string; variant: 'success' | 'warning' | 'danger' | 'default' }> = {
    pending: { bg: c.warningSoft, text: c.warningText, dot: c.warning, variant: 'warning' },
    approved: { bg: c.successSoft, text: c.successText, dot: c.success, variant: 'success' },
    rejected: { bg: c.dangerSoft, text: c.dangerText, dot: c.danger, variant: 'danger' },
    cancelled: { bg: c.surfaceAlt, text: c.textSecondary, dot: c.textMuted, variant: 'default' },
  };
  const tone = statusStyles[booking.status] ?? statusStyles.pending;
  const canCancel = booking.status === 'pending' || booking.status === 'approved';
  const showApprove = canManage && booking.status === 'pending';

  return (
    <Card style={styles.card}>
      <View style={styles.cardTop}>
        <View style={styles.cardTitleWrap}>
          <Text style={styles.resourceName} numberOfLines={1}>
            {booking.resource_name ?? 'Resource'}
          </Text>
          <View style={styles.timeRow}>
            <Clock size={13} color={c.textSecondary} strokeWidth={2.2} />
            <Text style={styles.timeText} numberOfLines={2}>
              {formatTimeRange(booking.start_time, booking.end_time)}
            </Text>
          </View>
        </View>
        <Badge variant={tone.variant} dot>
          {booking.status}
        </Badge>
      </View>

      <View style={styles.metaRow}>
        <View style={styles.metaItem}>
          <UserRound size={13} color={c.textMuted} strokeWidth={2.2} />
          <Text style={styles.metaText} numberOfLines={1}>
            {booking.user_name ?? 'You'}
          </Text>
        </View>
        <View style={styles.metaItem}>
          <CalendarDays size={13} color={c.textMuted} strokeWidth={2.2} />
          <Text style={styles.metaText}>Booked {formatShortDate(booking.created_at)}</Text>
        </View>
      </View>

      {showApprove ? (
        <View style={styles.actionRow}>
          <Button
            label="Approve"
            icon={Check}
            variant="success"
            size="sm"
            onPress={() => onApproveReject(booking.id, 'approved')}
            style={styles.actionButton}
          />
          <Button
            label="Reject"
            icon={X}
            variant="outline"
            size="sm"
            onPress={() => onApproveReject(booking.id, 'rejected')}
            style={styles.actionButton}
          />
        </View>
      ) : canCancel && !canManage ? (
        <Button
          label="Cancel booking"
          icon={CalendarX2}
          variant="ghost"
          size="sm"
          onPress={() => onCancel(booking.id)}
          style={styles.cancelButton}
        />
      ) : null}
    </Card>
  );
}

const makeStyles = (c: AppColors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: c.bg,
    },
    scrollContent: {
      paddingBottom: 24,
    },
    page: {
      width: '100%',
      maxWidth: MaxContentWidth,
      alignSelf: 'center',
    },
    filterRow: {
      flexDirection: 'row',
      gap: 8,
      paddingHorizontal: 20,
      paddingBottom: 16,
    },
    skeletonList: {
      gap: 12,
      paddingHorizontal: 20,
    },
    listContent: {
      paddingHorizontal: 20,
      gap: 12,
    },
    card: {
      borderRadius: Radius.lg,
    },
    cardTop: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 10,
    },
    cardTitleWrap: {
      flex: 1,
    },
    resourceName: {
      fontSize: 16,
      fontWeight: '700',
      color: c.text,
      letterSpacing: -0.2,
    },
    timeRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      marginTop: 5,
    },
    timeText: {
      flex: 1,
      fontSize: 13,
      color: c.textBody,
      fontWeight: '500',
    },
    metaRow: {
      flexDirection: 'row',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: 12,
      marginTop: 12,
      paddingTop: 10,
      borderTopWidth: 1,
      borderTopColor: c.borderLight,
    },
    metaItem: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
    },
    metaText: {
      fontSize: 12,
      color: c.textMuted,
      fontWeight: '600',
    },
    actionRow: {
      flexDirection: 'row',
      gap: 10,
      marginTop: 14,
    },
    actionButton: {
      flex: 1,
    },
    cancelButton: {
      marginTop: 12,
      alignSelf: 'flex-start',
      paddingHorizontal: 0,
    },
  });
