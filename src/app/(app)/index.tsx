import { useMemo, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Bell,
  Building2,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronRight,
  CircleCheckBig,
  Clock,
  Package,
  Sparkles,
  Timer,
  type LucideIcon,
} from 'lucide-react-native';
import { useAuth } from '@/contexts/AuthContext';
import { api } from '@/lib/api';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { SectionHeader } from '@/components/ui/screen-header';
import { EmptyState } from '@/components/ui/empty-state';
import { formatDateTile, formatTimeRange, resourceMeta } from '@/lib/meta';
import { useAppColors, useStyles } from '@/hooks/use-app-colors';
import { MaxContentWidth, Radius, elevation, type AppColors } from '@/constants/theme';
import type { Booking, Membership, Resource } from '@/types';

export default function DashboardScreen() {
  const { user, memberships, isLoading, activeTenant, setActiveTenant } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const c = useAppColors();
  const styles = useStyles(makeStyles);
  const [campusMenuOpen, setCampusMenuOpen] = useState(false);
  const [now] = useState(() => Date.now());

  const selectedTenantId = activeTenant?.id ?? null;

  const {
    data: resources = [],
    isLoading: loadingResources,
    isError: resourcesError,
    isFetching: fetchingResources,
    refetch: refetchResources,
  } = useQuery({
    queryKey: ['resources', selectedTenantId],
    queryFn: async () => {
      if (!selectedTenantId) return [] as Resource[];
      const { resources: list } = await api.get(`/resources?tenant_id=${selectedTenantId}`);
      return list as Resource[];
    },
    enabled: !!selectedTenantId,
  });

  const {
    data: bookings = [],
    isError: bookingsError,
    isFetching: fetchingBookings,
    refetch: refetchBookings,
  } = useQuery({
    queryKey: ['bookings', selectedTenantId],
    queryFn: async () => {
      if (!selectedTenantId) return [] as Booking[];
      const { bookings: list } = await api.get(`/bookings?tenant_id=${selectedTenantId}`);
      return list as Booking[];
    },
    enabled: !!selectedTenantId,
  });

  const pendingCount = bookings.filter((b) => b.status === 'pending').length;
  const approvedCount = bookings.filter((b) => b.status === 'approved').length;

  const membership = memberships.find((m) => m.tenant_id === selectedTenantId);
  const canManage = Boolean(membership && (membership.role === 'admin' || membership.role === 'lead'));

  const upcoming = useMemo(
    () =>
      bookings
        .filter(
          (b) =>
            (b.status === 'pending' || b.status === 'approved') &&
            new Date(b.end_time).getTime() >= now
        )
        .sort((a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime())
        .slice(0, 3),
    [bookings, now]
  );

  const handleTenantSelect = (item: Membership) => {
    setActiveTenant(item.tenant);
    setCampusMenuOpen(false);
  };

  const refreshAll = () => {
    void refetchBookings();
    void refetchResources();
  };

  if (isLoading) {
    return <DashboardSkeleton />;
  }

  if (!user) {
    return null;
  }

  const initial = user.name?.trim().charAt(0).toUpperCase() || '?';

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={fetchingBookings || fetchingResources}
            onRefresh={refreshAll}
            tintColor={c.brand}
            colors={[c.brand]}
          />
        }
      >
        <View style={styles.page}>
          {/* Hero */}
          <LinearGradient
            colors={c.gradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.hero, { paddingTop: insets.top + 18 }]}
          >
            <View style={styles.heroBubbleLarge} />
            <View style={styles.heroBubbleSmall} />

            <View style={styles.heroTop}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{initial}</Text>
              </View>
              <View style={styles.heroGreeting}>
                <Text style={styles.hello}>Welcome back</Text>
                <Text style={styles.name} numberOfLines={1}>
                  {user.name}
                </Text>
              </View>
              <View style={styles.rolePill}>
                <Sparkles size={11} color={c.onGradient} strokeWidth={2.4} />
                <Text style={styles.rolePillText}>{user.role}</Text>
              </View>
            </View>

            <Text style={styles.heroSub}>Campus resource &amp; booking portal</Text>

            <Pressable
              onPress={() => setCampusMenuOpen((open) => !open)}
              accessibilityRole="button"
              accessibilityLabel="Switch campus or club"
              style={({ pressed }) => [styles.campusPicker, pressed && styles.campusPickerPressed]}
            >
              <View style={styles.campusIcon}>
                <Building2 size={16} color={c.onGradient} strokeWidth={2.2} />
              </View>
              <View style={styles.campusText}>
                <Text style={styles.campusLabel}>Active campus</Text>
                <Text style={styles.campusValue} numberOfLines={1}>
                  {activeTenant?.name ?? (memberships.length ? 'Select a campus' : 'No memberships yet')}
                </Text>
              </View>
              <ChevronDown
                size={18}
                color={c.onGradient}
                strokeWidth={2.4}
                style={campusMenuOpen ? styles.chevronOpen : undefined}
              />
            </Pressable>

            {campusMenuOpen && memberships.length > 0 && (
              <View style={styles.campusMenu}>
                {memberships.map((item) => {
                  const active = item.tenant_id === selectedTenantId;
                  return (
                    <Pressable
                      key={item.id}
                      onPress={() => handleTenantSelect(item)}
                      style={({ pressed }) => [
                        styles.campusOption,
                        active && styles.campusOptionActive,
                        pressed && styles.campusOptionPressed,
                      ]}
                    >
                      <View style={styles.campusOptionText}>
                        <Text style={styles.campusOptionName}>{item.tenant.name}</Text>
                        <Text style={styles.campusOptionRole}>{item.role}</Text>
                      </View>
                      {active && <Check size={16} color={c.brandText} strokeWidth={3} />}
                    </Pressable>
                  );
                })}
              </View>
            )}
          </LinearGradient>

          {/* Stats */}
          {selectedTenantId ? (
            <View style={styles.statsRow}>
              <StatCard icon={CalendarDays} label="Bookings" value={bookings.length} tint={c.brand} soft={c.brandSoft} />
              <StatCard icon={Timer} label="Pending" value={pendingCount} tint={c.warning} soft={c.warningSoft} />
              <StatCard
                icon={CircleCheckBig}
                label="Approved"
                value={approvedCount}
                tint={c.success}
                soft={c.successSoft}
              />
            </View>
          ) : null}

          {bookingsError && (
            <Pressable onPress={() => void refetchBookings()} style={styles.inlineError}>
              <Text style={styles.inlineErrorText}>Couldn&apos;t load booking stats — tap to retry.</Text>
            </Pressable>
          )}

          {!selectedTenantId ? (
            <EmptyState
              icon={Building2}
              title={memberships.length ? 'Choose a campus to get started' : 'No campus memberships yet'}
              description={
                memberships.length
                  ? 'Pick a campus or club from the campus menu above to see resources and bookings.'
                  : 'Ask a campus admin to add you to a campus or club, then pull to refresh.'
              }
            />
          ) : (
            <>
              {canManage && pendingCount > 0 && (
                <Card onPress={() => router.navigate('/bookings')} style={styles.reviewCard}>
                  <View style={styles.reviewIcon}>
                    <Bell size={18} color={c.warningText} strokeWidth={2.2} />
                  </View>
                  <View style={styles.reviewText}>
                    <Text style={styles.reviewTitle}>
                      {pendingCount} request{pendingCount === 1 ? '' : 's'} awaiting review
                    </Text>
                    <Text style={styles.reviewSub}>Approve or reject them from the Bookings tab.</Text>
                  </View>
                  <ChevronRight size={18} color={c.textMuted} strokeWidth={2.2} />
                </Card>
              )}

              {/* Quick actions */}
              <View style={styles.actionsRow}>
                <QuickAction
                  icon={Package}
                  label="Browse"
                  caption="Resources"
                  onPress={() => router.navigate('/resources')}
                />
                <QuickAction
                  icon={CalendarDays}
                  label="Bookings"
                  caption="Manage"
                  onPress={() => router.navigate('/bookings')}
                />
                <QuickAction
                  icon={Clock}
                  label="Activity"
                  caption="History"
                  onPress={() => router.navigate('/activity')}
                />
              </View>

              {/* Upcoming */}
              <Card style={styles.section}>
                <SectionHeader title="Upcoming" actionLabel="View all" onAction={() => router.navigate('/bookings')} />
                {upcoming.length === 0 ? (
                  <View style={styles.mutedRow}>
                    <Clock size={16} color={c.textMuted} strokeWidth={2} />
                    <Text style={styles.mutedText}>Nothing booked yet — your next reservation shows up here.</Text>
                  </View>
                ) : (
                  <View style={styles.listColumn}>
                    {upcoming.map((booking) => {
                      const tile = formatDateTile(booking.start_time);
                      return (
                        <View key={booking.id} style={styles.upcomingRow}>
                          <View style={styles.dateTile}>
                            <Text style={styles.dateTileMonth}>{tile.month}</Text>
                            <Text style={styles.dateTileDay}>{tile.day}</Text>
                          </View>
                          <View style={styles.upcomingInfo}>
                            <Text style={styles.upcomingName} numberOfLines={1}>
                              {booking.resource_name ?? 'Resource'}
                            </Text>
                            <Text style={styles.upcomingTime} numberOfLines={1}>
                              {formatTimeRange(booking.start_time, booking.end_time)}
                            </Text>
                          </View>
                          <Badge variant={booking.status === 'approved' ? 'success' : 'warning'} dot>
                            {booking.status}
                          </Badge>
                        </View>
                      );
                    })}
                  </View>
                )}
              </Card>

              {/* Resources */}
              <Card style={styles.section}>
                <SectionHeader
                  title="Available resources"
                  actionLabel="Browse all"
                  onAction={() => router.navigate('/resources')}
                />
                {loadingResources ? (
                  <View style={styles.skeletonList}>
                    {[0, 1, 2].map((i) => (
                      <Skeleton key={i} width="100%" height={58} />
                    ))}
                  </View>
                ) : resourcesError ? (
                  <Pressable onPress={() => void refetchResources()} style={styles.mutedRow}>
                    <Text style={styles.errorInline}>Couldn&apos;t load resources — tap to retry.</Text>
                  </Pressable>
                ) : resources.length === 0 ? (
                  <Text style={styles.mutedText}>No resources available for this campus yet.</Text>
                ) : (
                  <View style={styles.listColumn}>
                    {resources.slice(0, 4).map((resource) => (
                      <ResourceRow key={resource.id} resource={resource} onPress={() => router.push(`/book/${resource.id}`)} />
                    ))}
                  </View>
                )}
              </Card>
            </>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  tint,
  soft,
}: {
  icon: LucideIcon;
  label: string;
  value: number;
  tint: string;
  soft: string;
}) {
  const styles = useStyles(makeStyles);
  return (
    <View style={[styles.statCard, { backgroundColor: soft }]}>
      <Icon size={16} color={tint} strokeWidth={2.3} />
      <Text style={styles.statValue}>{value}</Text>
      <Text style={[styles.statLabel, { color: tint }]}>{label}</Text>
    </View>
  );
}

function QuickAction({
  icon: Icon,
  label,
  caption,
  onPress,
}: {
  icon: LucideIcon;
  label: string;
  caption: string;
  onPress: () => void;
}) {
  const c = useAppColors();
  const styles = useStyles(makeStyles);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${label} ${caption}`}
      style={({ pressed }) => [styles.quickAction, pressed && styles.quickActionPressed]}
    >
      <View style={styles.quickIcon}>
        <Icon size={20} color={c.brand} strokeWidth={2.1} />
      </View>
      <Text style={styles.quickLabel}>{label}</Text>
      <Text style={styles.quickCaption}>{caption}</Text>
    </Pressable>
  );
}

function ResourceRow({ resource, onPress }: { resource: Resource; onPress: () => void }) {
  const c = useAppColors();
  const styles = useStyles(makeStyles);
  const meta = resourceMeta(resource.type, c);
  const Icon = meta.icon;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Book ${resource.name}`}
      style={({ pressed }) => [styles.resourceRow, pressed && styles.resourceRowPressed]}
    >
      <View style={[styles.resourceIcon, { backgroundColor: meta.soft }]}>
        <Icon size={18} color={meta.color} strokeWidth={2.1} />
      </View>
      <View style={styles.resourceInfo}>
        <Text style={styles.resourceName} numberOfLines={1}>
          {resource.name}
        </Text>
        <Text style={styles.resourceMeta} numberOfLines={1}>
          {meta.label}
          {resource.capacity ? ` · seats ${resource.capacity}` : ''}
        </Text>
      </View>
      <ChevronRight size={18} color={c.textMuted} strokeWidth={2.2} />
    </Pressable>
  );
}

function DashboardSkeleton() {
  const styles = useStyles(makeStyles);
  return (
    <View style={styles.container}>
      <View style={styles.skeletonPage}>
        <Skeleton width="100%" height={220} style={styles.skeletonHero} />
        <View style={styles.skeletonStatsRow}>
          <Skeleton width="31%" height={92} />
          <Skeleton width="31%" height={92} />
          <Skeleton width="31%" height={92} />
        </View>
        <Skeleton width="100%" height={110} />
        <Skeleton width="100%" height={160} />
        <Skeleton width="100%" height={160} />
      </View>
    </View>
  );
}

const makeStyles = (c: AppColors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: c.bg,
    },
    scrollContent: {
      paddingBottom: 28,
    },
    page: {
      width: '100%',
      maxWidth: MaxContentWidth,
      alignSelf: 'center',
    },
    hero: {
      paddingHorizontal: 20,
      paddingBottom: 22,
      borderBottomLeftRadius: Radius.xl,
      borderBottomRightRadius: Radius.xl,
      overflow: 'hidden',
    },
    heroBubbleLarge: {
      position: 'absolute',
      top: -70,
      right: -50,
      width: 190,
      height: 190,
      borderRadius: 95,
      backgroundColor: 'rgba(255,255,255,0.08)',
    },
    heroBubbleSmall: {
      position: 'absolute',
      bottom: -60,
      left: -30,
      width: 140,
      height: 140,
      borderRadius: 70,
      backgroundColor: 'rgba(255,255,255,0.06)',
    },
    heroTop: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    avatar: {
      width: 46,
      height: 46,
      borderRadius: 23,
      backgroundColor: 'rgba(255,255,255,0.18)',
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.32)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarText: {
      fontSize: 20,
      fontWeight: '800',
      color: c.onGradient,
    },
    heroGreeting: {
      flex: 1,
    },
    hello: {
      fontSize: 13,
      fontWeight: '600',
      color: c.gradientSubtext,
      letterSpacing: 0.2,
    },
    name: {
      fontSize: 22,
      fontWeight: '800',
      color: c.onGradient,
      letterSpacing: -0.5,
      marginTop: 1,
    },
    rolePill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: Radius.pill,
      backgroundColor: 'rgba(255,255,255,0.16)',
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.25)',
    },
    rolePillText: {
      fontSize: 10,
      fontWeight: '800',
      color: c.onGradient,
      textTransform: 'uppercase',
      letterSpacing: 0.6,
    },
    heroSub: {
      fontSize: 14,
      color: c.gradientSubtext,
      marginTop: 10,
    },
    campusPicker: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      marginTop: 16,
      paddingVertical: 10,
      paddingHorizontal: 12,
      borderRadius: Radius.md,
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.22)',
      backgroundColor: 'rgba(255,255,255,0.12)',
    },
    campusPickerPressed: {
      backgroundColor: 'rgba(255,255,255,0.2)',
    },
    campusIcon: {
      width: 30,
      height: 30,
      borderRadius: 9,
      backgroundColor: 'rgba(255,255,255,0.18)',
      alignItems: 'center',
      justifyContent: 'center',
    },
    campusText: {
      flex: 1,
    },
    campusLabel: {
      fontSize: 10,
      fontWeight: '700',
      color: c.gradientSubtext,
      textTransform: 'uppercase',
      letterSpacing: 0.7,
    },
    campusValue: {
      fontSize: 15,
      fontWeight: '700',
      color: c.onGradient,
      marginTop: 2,
    },
    chevronOpen: {
      transform: [{ rotate: '180deg' }],
    },
    campusMenu: {
      marginTop: 8,
      borderRadius: Radius.md,
      backgroundColor: 'rgba(255,255,255,0.14)',
      borderWidth: 1,
      borderColor: 'rgba(255,255,255,0.22)',
      overflow: 'hidden',
    },
    campusOption: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingVertical: 10,
      paddingHorizontal: 12,
    },
    campusOptionActive: {
      backgroundColor: 'rgba(255,255,255,0.16)',
    },
    campusOptionPressed: {
      backgroundColor: 'rgba(255,255,255,0.24)',
    },
    campusOptionText: {
      flex: 1,
    },
    campusOptionName: {
      fontSize: 14,
      fontWeight: '700',
      color: c.onGradient,
    },
    campusOptionRole: {
      fontSize: 11,
      color: c.gradientSubtext,
      marginTop: 1,
      textTransform: 'capitalize',
    },
    statsRow: {
      flexDirection: 'row',
      gap: 10,
      paddingHorizontal: 20,
      marginTop: 18,
    },
    statCard: {
      flex: 1,
      padding: 13,
      borderRadius: Radius.md,
      gap: 3,
    },
    statValue: {
      fontSize: 24,
      fontWeight: '800',
      color: c.text,
      letterSpacing: -0.6,
      marginTop: 4,
    },
    statLabel: {
      fontSize: 11,
      fontWeight: '700',
      textTransform: 'uppercase',
      letterSpacing: 0.4,
    },
    inlineError: {
      marginHorizontal: 20,
      marginTop: 10,
    },
    inlineErrorText: {
      fontSize: 13,
      fontWeight: '600',
      color: c.danger,
    },
    reviewCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      marginHorizontal: 20,
      marginTop: 10,
      borderColor: c.warningBorder,
      backgroundColor: c.warningSoft,
    },
    reviewIcon: {
      width: 38,
      height: 38,
      borderRadius: 12,
      backgroundColor: c.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    reviewText: {
      flex: 1,
    },
    reviewTitle: {
      fontSize: 14,
      fontWeight: '800',
      color: c.warningText,
    },
    reviewSub: {
      fontSize: 12,
      color: c.warningText,
      opacity: 0.85,
      marginTop: 2,
    },
    actionsRow: {
      flexDirection: 'row',
      gap: 10,
      paddingHorizontal: 20,
      marginTop: 16,
    },
    quickAction: {
      flex: 1,
      alignItems: 'flex-start',
      gap: 2,
      paddingVertical: 14,
      paddingHorizontal: 14,
      borderRadius: Radius.lg,
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
      ...elevation(c, 'sm'),
    },
    quickActionPressed: {
      opacity: 0.85,
      transform: [{ scale: 0.98 }],
    },
    quickIcon: {
      width: 38,
      height: 38,
      borderRadius: 12,
      backgroundColor: c.brandSoft,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 8,
    },
    quickLabel: {
      fontSize: 14,
      fontWeight: '800',
      color: c.text,
    },
    quickCaption: {
      fontSize: 11,
      color: c.textMuted,
      fontWeight: '600',
    },
    section: {
      marginHorizontal: 20,
      marginTop: 18,
    },
    skeletonList: {
      gap: 10,
    },
    listColumn: {
      gap: 10,
    },
    mutedRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingVertical: 6,
    },
    mutedText: {
      flex: 1,
      fontSize: 13,
      color: c.textMuted,
      lineHeight: 19,
    },
    errorInline: {
      fontSize: 13,
      color: c.danger,
      fontWeight: '600',
    },
    upcomingRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      padding: 10,
      borderRadius: Radius.md,
      backgroundColor: c.bg,
      borderWidth: 1,
      borderColor: c.borderLight,
    },
    dateTile: {
      width: 44,
      height: 48,
      borderRadius: 12,
      backgroundColor: c.brandSoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    dateTileMonth: {
      fontSize: 9,
      fontWeight: '800',
      color: c.brandText,
      letterSpacing: 0.8,
    },
    dateTileDay: {
      fontSize: 18,
      fontWeight: '800',
      color: c.brandText,
      marginTop: 1,
    },
    upcomingInfo: {
      flex: 1,
    },
    upcomingName: {
      fontSize: 14,
      fontWeight: '700',
      color: c.text,
    },
    upcomingTime: {
      fontSize: 12,
      color: c.textSecondary,
      marginTop: 2,
    },
    resourceRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingVertical: 8,
      paddingHorizontal: 10,
      borderRadius: Radius.md,
    },
    resourceRowPressed: {
      backgroundColor: c.surfaceAlt,
    },
    resourceIcon: {
      width: 38,
      height: 38,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
    },
    resourceInfo: {
      flex: 1,
    },
    resourceName: {
      fontSize: 14,
      fontWeight: '700',
      color: c.text,
    },
    resourceMeta: {
      fontSize: 12,
      color: c.textSecondary,
      marginTop: 2,
      textTransform: 'capitalize',
    },
    skeletonPage: {
      paddingTop: 70,
      paddingHorizontal: 20,
      gap: 16,
    },
    skeletonStatsRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
    },
    skeletonHero: {
      borderRadius: Radius.xl,
    },
  });
