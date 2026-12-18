/**
 * @fileoverview Primary Dashboard screen styled in Burgundy Wine & Warm Pearl,
 * featuring GSAP hero orbs, animated KPI counters, interactive campus switcher,
 * quick actions, upcoming bookings, and Burgundy & Black InteractiveCard spaces.
 */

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
  ArrowRight,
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
  Users,
  type LucideIcon,
} from 'lucide-react-native';
import { useAuth } from '@/contexts/AuthContext';
import {
  GsapCounterText,
  GsapFloatingOrb,
  GsapPressable,
  GsapPulseDot,
  GsapReveal,
  GsapRotate,
} from '@/components/ui/animated';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { InteractiveCard } from '@/components/ui/interactive-card';
import { SectionHeader } from '@/components/ui/screen-header';
import { Skeleton } from '@/components/ui/skeleton';
import { api } from '@/lib/api';
import { formatDateTile, formatTimeRange, resourceMeta } from '@/lib/meta';
import { useAppColors, useStyles } from '@/hooks/use-app-colors';
import { MaxContentWidth, Radius, elevation, type AppColors } from '@/constants/theme';
import type { Booking, Membership, Resource } from '@/types';

/**
 * Authenticated home dashboard scoped to the user's active campus/club tenant.
 *
 * @returns The rendered dashboard view, skeleton placeholder, or `null` when unauthenticated.
 */
export default function DashboardScreen() {
  const { user, memberships, isLoading, activeTenant, setActiveTenant } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const c = useAppColors();
  const styles = useStyles(makeStyles);
  const [campusMenuOpen, setCampusMenuOpen] = useState(false);
  // Capture mount timestamp once so `upcoming` stays memoized without impure Date.now() calls.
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

  /**
   * Switches the active tenant across the app and collapses the campus selector menu.
   *
   * @param item - Selected campus/club membership entry.
   */
  const handleTenantSelect = (item: Membership) => {
    setActiveTenant(item.tenant);
    setCampusMenuOpen(false);
  };

  /**
   * Triggers parallel refresh for both bookings and resources queries.
   */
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
          {/* Burgundy Wine hero banner with GSAP floating orbs and campus switcher */}
          <LinearGradient
            colors={c.gradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.hero, { paddingTop: insets.top + 18 }]}
          >
            <GsapFloatingOrb distanceY={12} distanceX={-8} duration={3.9} style={styles.heroBubbleLarge} />
            <GsapFloatingOrb
              distanceY={-10}
              distanceX={9}
              duration={4.5}
              delay={0.7}
              style={styles.heroBubbleSmall}
            />

            <GsapReveal y={10} scale={0.98} duration={0.42}>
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

              <GsapPressable
                onPress={() => setCampusMenuOpen((open) => !open)}
                pressedScale={0.985}
                hoverScale={1.008}
                accessibilityRole="button"
                accessibilityLabel="Switch campus or club"
                style={styles.campusPicker}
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
                <GsapRotate active={campusMenuOpen}>
                  <ChevronDown size={18} color={c.onGradient} strokeWidth={2.4} />
                </GsapRotate>
              </GsapPressable>
            </GsapReveal>

            {campusMenuOpen && memberships.length > 0 && (
              <GsapReveal y={-6} scale={0.98} duration={0.22} style={styles.campusMenu}>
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
                      {active && <Check size={16} color={c.onGradient} strokeWidth={3} />}
                    </Pressable>
                  );
                })}
              </GsapReveal>
            )}
          </LinearGradient>

          {/* Animated KPI stat cards */}
          {selectedTenantId ? (
            <View style={styles.statsRow}>
              <StatCard
                index={0}
                icon={CalendarDays}
                label="Bookings"
                value={bookings.length}
                tint={c.statCampusText}
                soft={c.statCampusBg}
                dotColor={c.statCampusDot}
                onPress={() => router.navigate('/bookings')}
              />
              <StatCard
                index={1}
                icon={Timer}
                label="Pending"
                value={pendingCount}
                tint={c.statWarningText}
                soft={c.statWarningBg}
                dotColor={c.statWarningDot}
                onPress={() => router.navigate('/bookings')}
              />
              <StatCard
                index={2}
                icon={CircleCheckBig}
                label="Approved"
                value={approvedCount}
                tint={c.statSuccessText}
                soft={c.statSuccessBg}
                dotColor={c.statSuccessDot}
                onPress={() => router.navigate('/bookings')}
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
                <View style={styles.reviewWrap}>
                  <InteractiveCard
                    variant="obsidian"
                    index={2}
                    onPress={() => router.navigate('/bookings')}
                    accessibilityLabel={`${pendingCount} requests awaiting review`}
                  >
                    <View style={styles.reviewRow}>
                      <View style={styles.reviewIcon}>
                        <Bell size={18} color={c.warning} strokeWidth={2.2} />
                      </View>
                      <View style={styles.reviewText}>
                        <View style={styles.reviewTitleRow}>
                          <GsapPulseDot color={c.warning} size={7} />
                          <Text style={styles.reviewTitle}>
                            {pendingCount} request{pendingCount === 1 ? '' : 's'} awaiting review
                          </Text>
                        </View>
                        <Text style={styles.reviewSub}>Tap to approve or reject in Bookings.</Text>
                      </View>
                      <ChevronRight size={18} color={c.cardDarkSubtext} strokeWidth={2.2} />
                    </View>
                  </InteractiveCard>
                </View>
              )}

              {/* Quick actions */}
              <View style={styles.actionsRow}>
                <QuickAction
                  index={1}
                  icon={Package}
                  label="Browse"
                  caption="Resources"
                  tint={c.brand}
                  soft={c.brandSoft}
                  onPress={() => router.navigate('/resources')}
                />
                <QuickAction
                  index={2}
                  icon={CalendarDays}
                  label="Bookings"
                  caption="Manage"
                  tint={c.accentPurple}
                  soft={c.accentPurpleSoft}
                  onPress={() => router.navigate('/bookings')}
                />
                <QuickAction
                  index={3}
                  icon={Clock}
                  label="Activity"
                  caption="History"
                  tint={c.success}
                  soft={c.successSoft}
                  onPress={() => router.navigate('/activity')}
                />
              </View>

              {/* Upcoming bookings */}
              <Card animated index={3} style={styles.section}>
                <SectionHeader title="Upcoming" actionLabel="View all" onAction={() => router.navigate('/bookings')} />
                {upcoming.length === 0 ? (
                  <View style={styles.mutedRow}>
                    <Clock size={16} color={c.textMuted} strokeWidth={2} />
                    <Text style={styles.mutedText}>Nothing booked yet — your next reservation shows up here.</Text>
                  </View>
                ) : (
                  <View style={styles.listColumn}>
                    {upcoming.map((booking, idx) => {
                      const tile = formatDateTile(booking.start_time);
                      return (
                        <GsapReveal key={booking.id} index={idx} y={10} delay={0.12}>
                          <View style={styles.upcomingRow}>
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
                        </GsapReveal>
                      );
                    })}
                  </View>
                )}
              </Card>

              {/* Featured Spaces rendered with Burgundy Wine & Matte Black InteractiveCard */}
              <View style={styles.featuredSection}>
                <SectionHeader
                  title="Featured spaces"
                  actionLabel="Browse all"
                  onAction={() => router.navigate('/resources')}
                />
                {loadingResources ? (
                  <View style={styles.skeletonList}>
                    {[0, 1, 2].map((i) => (
                      <Skeleton key={i} width="100%" height={116} />
                    ))}
                  </View>
                ) : resourcesError ? (
                  <Pressable onPress={() => void refetchResources()} style={styles.mutedRow}>
                    <Text style={styles.errorInline}>Couldn&apos;t load resources — tap to retry.</Text>
                  </Pressable>
                ) : resources.length === 0 ? (
                  <Card>
                    <Text style={styles.mutedText}>No resources available for this campus yet.</Text>
                  </Card>
                ) : (
                  <View style={styles.featuredList}>
                    {resources.slice(0, 4).map((resource, idx) => (
                      <FeaturedResourceCard
                        key={resource.id}
                        index={idx}
                        resource={resource}
                        onBook={() => router.push(`/book/${resource.id}`)}
                      />
                    ))}
                  </View>
                )}
              </View>
            </>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

/**
 * Animated dashboard metric card displaying a GSAP-counted KPI value.
 */
function StatCard({
  index,
  icon: Icon,
  label,
  value,
  tint,
  soft,
  dotColor,
  onPress,
}: {
  index: number;
  icon: LucideIcon;
  label: string;
  value: number;
  tint: string;
  soft: string;
  dotColor: string;
  onPress: () => void;
}) {
  const styles = useStyles(makeStyles);
  return (
    <GsapReveal index={index} y={14} style={styles.statWrap}>
      <GsapPressable
        onPress={onPress}
        pressedScale={0.96}
        hoverScale={1.02}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value}`}
        style={[styles.statCard, { backgroundColor: soft }]}
      >
        <View style={styles.statTop}>
          <Icon size={16} color={tint} strokeWidth={2.3} />
          <View style={[styles.statDot, { backgroundColor: dotColor }]} />
        </View>
        <GsapCounterText value={value} delay={index * 0.08} style={[styles.statValue, { color: tint }]} />
        <Text style={[styles.statLabel, { color: tint }]}>{label}</Text>
      </GsapPressable>
    </GsapReveal>
  );
}

/**
 * Quick navigation tile on the dashboard linking directly to a primary tab.
 */
function QuickAction({
  index,
  icon: Icon,
  label,
  caption,
  tint,
  soft,
  onPress,
}: {
  index: number;
  icon: LucideIcon;
  label: string;
  caption: string;
  tint: string;
  soft: string;
  onPress: () => void;
}) {
  const styles = useStyles(makeStyles);
  return (
    <GsapReveal index={index} y={14} style={styles.quickActionWrap}>
      <GsapPressable
        onPress={onPress}
        pressedScale={0.96}
        hoverScale={1.02}
        accessibilityRole="button"
        accessibilityLabel={`${label} ${caption}`}
        style={styles.quickAction}
      >
        <View style={[styles.quickIcon, { backgroundColor: soft }]}>
          <Icon size={20} color={tint} strokeWidth={2.1} />
        </View>
        <Text style={styles.quickLabel}>{label}</Text>
        <Text style={styles.quickCaption}>{caption}</Text>
      </GsapPressable>
    </GsapReveal>
  );
}

/**
 * Interactive Burgundy Wine & Matte Black card previewing a featured resource with an
 * expandable details drawer and direct booking CTA.
 */
function FeaturedResourceCard({
  index,
  resource,
  onBook,
}: {
  index: number;
  resource: Resource;
  onBook: () => void;
}) {
  const c = useAppColors();
  const styles = useStyles(makeStyles);
  const meta = resourceMeta(resource.type, c);
  const Icon = meta.icon;

  return (
    <InteractiveCard
      index={index}
      variant="burgundy"
      expandLabel="Space details"
      accessibilityLabel={`Inspect or book ${resource.name}`}
      expandedContent={
        <View style={styles.drawerContent}>
          <Text style={styles.drawerText}>
            {resource.description || 'Ready for instant member requests or lead approval.'}
          </Text>
          <Button
            label="Book now"
            trailingIcon={ArrowRight}
            size="sm"
            onPress={onBook}
            fullWidth
          />
        </View>
      }
    >
      <View style={styles.featuredTop}>
        <View style={[styles.featuredIconWrap, { backgroundColor: meta.soft }]}>
          <Icon size={20} color={meta.color} strokeWidth={2.1} />
        </View>
        <View style={styles.featuredInfo}>
          <Text style={styles.featuredName} numberOfLines={1}>
            {resource.name}
          </Text>
          <View style={styles.featuredMetaRow}>
            <Text style={styles.featuredMetaText}>{meta.label}</Text>
            {resource.capacity ? (
              <>
                <Text style={styles.featuredMetaDot}>·</Text>
                <Users size={12} color={c.cardDarkSubtext} strokeWidth={2.2} />
                <Text style={styles.featuredMetaText}>Capacity {resource.capacity}</Text>
              </>
            ) : null}
          </View>
        </View>
        <Badge variant={resource.is_active ? 'success' : 'default'} dot>
          {resource.is_active ? 'Available' : 'Inactive'}
        </Badge>
      </View>
    </InteractiveCard>
  );
}

/**
 * Loading skeleton matching the layout geometry of {@link DashboardScreen}.
 */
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
      width: 195,
      height: 195,
      borderRadius: 98,
      backgroundColor: 'rgba(255,255,255,0.08)',
    },
    heroBubbleSmall: {
      position: 'absolute',
      bottom: -60,
      left: -30,
      width: 140,
      height: 140,
      borderRadius: 70,
      backgroundColor: 'rgba(255,255,255,0.05)',
    },
    heroTop: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    avatar: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: c.heroGlass,
      borderWidth: 1.5,
      borderColor: c.heroGlassBorder,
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
      backgroundColor: c.heroGlass,
      borderWidth: 1,
      borderColor: c.heroGlassBorder,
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
      borderColor: c.heroGlassBorder,
      backgroundColor: c.heroGlass,
    },
    campusIcon: {
      width: 32,
      height: 32,
      borderRadius: 10,
      backgroundColor: 'rgba(255,255,255,0.16)',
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
    campusMenu: {
      marginTop: 8,
      borderRadius: Radius.md,
      backgroundColor: 'rgba(0,0,0,0.22)',
      borderWidth: 1,
      borderColor: c.heroGlassBorder,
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
      backgroundColor: 'rgba(255,255,255,0.14)',
    },
    campusOptionPressed: {
      backgroundColor: 'rgba(255,255,255,0.22)',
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
    statWrap: {
      flex: 1,
    },
    statCard: {
      padding: 13,
      borderRadius: Radius.md,
      gap: 3,
      borderWidth: 1,
      borderColor: c.borderLight,
      ...elevation(c, 'sm'),
    },
    statTop: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    statDot: {
      width: 6,
      height: 6,
      borderRadius: 3,
    },
    statValue: {
      fontSize: 24,
      fontWeight: '800',
      letterSpacing: -0.6,
      marginTop: 5,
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
    reviewWrap: {
      marginHorizontal: 20,
      marginTop: 14,
    },
    reviewRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    reviewIcon: {
      width: 38,
      height: 38,
      borderRadius: 12,
      backgroundColor: c.cardDarkPill,
      alignItems: 'center',
      justifyContent: 'center',
    },
    reviewText: {
      flex: 1,
    },
    reviewTitleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    reviewTitle: {
      fontSize: 14,
      fontWeight: '800',
      color: c.cardDarkText,
    },
    reviewSub: {
      fontSize: 12,
      color: c.cardDarkSubtext,
      marginTop: 2,
    },
    actionsRow: {
      flexDirection: 'row',
      gap: 10,
      paddingHorizontal: 20,
      marginTop: 16,
    },
    quickActionWrap: {
      flex: 1,
    },
    quickAction: {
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
    quickIcon: {
      width: 38,
      height: 38,
      borderRadius: 12,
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
    featuredSection: {
      marginHorizontal: 20,
      marginTop: 20,
    },
    featuredList: {
      gap: 12,
    },
    featuredTop: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    featuredIconWrap: {
      width: 42,
      height: 42,
      borderRadius: 13,
      alignItems: 'center',
      justifyContent: 'center',
    },
    featuredInfo: {
      flex: 1,
    },
    featuredName: {
      fontSize: 16,
      fontWeight: '800',
      color: c.cardDarkText,
      letterSpacing: -0.2,
    },
    featuredMetaRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      marginTop: 3,
    },
    featuredMetaText: {
      fontSize: 12,
      fontWeight: '600',
      color: c.cardDarkSubtext,
      textTransform: 'capitalize',
    },
    featuredMetaDot: {
      fontSize: 12,
      color: c.cardDarkSubtext,
    },
    drawerContent: {
      gap: 10,
    },
    drawerText: {
      fontSize: 13,
      lineHeight: 19,
      color: c.cardDarkSubtext,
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
