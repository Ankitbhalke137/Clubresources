/**
 * @fileoverview Bookings management screen styled in Burgundy Wine & Warm Pearl with
 * interactive Burgundy & Matte Black cards, status filters, and role-based actions.
 */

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
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { EmptyState } from '@/components/ui/empty-state';
import { InteractiveCard } from '@/components/ui/interactive-card';
import { QueryError } from '@/components/ui/query-error';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Skeleton } from '@/components/ui/skeleton';
import { api } from '@/lib/api';
import { bookingStatusMeta, formatShortDate, formatTimeRange } from '@/lib/meta';
import { useAppColors, useStyles } from '@/hooks/use-app-colors';
import { MaxContentWidth, type AppColors } from '@/constants/theme';
import type { Booking, BookingStatus } from '@/types';

/**
 * Filter chips displayed above the bookings list.
 */
const FILTERS: { value: 'all' | BookingStatus; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'cancelled', label: 'Cancelled' },
];

/**
 * Sort order keeping actionable `pending` items at the top, followed by `approved`,
 * `rejected`, and `cancelled`.
 */
const STATUS_PRIORITY: Record<string, number> = {
  pending: 0,
  approved: 1,
  rejected: 2,
  cancelled: 3,
};

/**
 * Bookings tab screen showing member reservations or lead/admin approval queues.
 *
 * @returns The rendered bookings screen.
 */
export default function BookingsScreen() {
  const { activeTenant, memberships } = useAuth();
  const queryClient = useQueryClient();
  const c = useAppColors();
  const styles = useStyles(makeStyles);
  const [statusFilter, setStatusFilter] = useState<'all' | BookingStatus>('all');
  const [mutatingId, setMutatingId] = useState<string | null>(null);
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

  /**
   * Invalidates bookings and activity caches so updates reflect across all tabs.
   */
  const invalidateAfterMutation = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['bookings'] }),
      queryClient.invalidateQueries({ queryKey: ['activity'] }),
    ]);
  };

  /**
   * Prompts for confirmation before cancelling a reservation.
   *
   * @param id - Booking identifier to cancel.
   */
  const handleCancel = (id: string) => {
    Alert.alert('Cancel booking', 'This will release the time slot. Continue?', [
      { text: 'Keep booking', style: 'cancel' },
      {
        text: 'Cancel booking',
        style: 'destructive',
        onPress: async () => {
          setMutatingId(id);
          try {
            await api.delete(`/bookings/${id}`);
            await invalidateAfterMutation();
          } catch (err: unknown) {
            Alert.alert('Error', (err as Error)?.message || 'Cancel failed');
          } finally {
            setMutatingId(null);
          }
        },
      },
    ]);
  };

  /**
   * Approves or rejects a pending booking request (available to campus leads and admins).
   *
   * @param id - Booking identifier.
   * @param status - Target review status (`'approved'` or `'rejected'`).
   */
  const handleApproveReject = async (id: string, status: 'approved' | 'rejected') => {
    setMutatingId(id);
    try {
      await api.patch(`/bookings/${id}`, { status });
      await invalidateAfterMutation();
    } catch (err: unknown) {
      Alert.alert('Error', (err as Error)?.message || `Failed to ${status} booking`);
    } finally {
      setMutatingId(null);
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
            <Badge variant="info" dot pulse={false}>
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
                <Skeleton key={i} width="100%" height={134} />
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
              {filtered.map((item, idx) => (
                <BookingCard
                  key={item.id}
                  index={idx}
                  booking={item}
                  onCancel={handleCancel}
                  onApproveReject={handleApproveReject}
                  canManage={canManage}
                  busy={mutatingId === item.id}
                />
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

/**
 * Interactive Burgundy Wine & Matte Black reservation card displaying time window,
 * requester details, expandable audit drawer, and contextual approve/reject or cancel controls.
 */
function BookingCard({
  booking,
  index,
  onCancel,
  onApproveReject,
  canManage,
  busy,
}: {
  booking: Booking;
  index: number;
  onCancel: (id: string) => void;
  onApproveReject: (id: string, status: 'approved' | 'rejected') => void;
  canManage: boolean;
  busy: boolean;
}) {
  const c = useAppColors();
  const styles = useStyles(makeStyles);
  const meta = bookingStatusMeta(booking.status, c);
  const canCancel = booking.status === 'pending' || booking.status === 'approved';
  const showApprove = canManage && booking.status === 'pending';
  const isActiveState = booking.status === 'pending' || booking.status === 'approved';

  return (
    <InteractiveCard
      index={index}
      variant={isActiveState ? 'burgundy' : 'obsidian'}
      expandLabel="Reservation info"
      expandedContent={
        <View style={styles.drawerInfo}>
          <Text style={styles.drawerLine}>
            Status: <Text style={styles.drawerStrong}>{meta.label}</Text>
          </Text>
          <Text style={styles.drawerLine}>
            Requested by: <Text style={styles.drawerStrong}>{booking.user_name ?? 'You'}</Text>
          </Text>
          <Text style={styles.drawerLine}>
            Submitted: <Text style={styles.drawerStrong}>{formatShortDate(booking.created_at)}</Text>
          </Text>
        </View>
      }
    >
      <View style={styles.cardTop}>
        <View style={styles.cardTitleWrap}>
          <Text style={styles.resourceName} numberOfLines={1}>
            {booking.resource_name ?? 'Resource'}
          </Text>
          <View style={styles.timeRow}>
            <Clock size={13} color={c.cardDarkSubtext} strokeWidth={2.2} />
            <Text style={styles.timeText} numberOfLines={2}>
              {formatTimeRange(booking.start_time, booking.end_time)}
            </Text>
          </View>
        </View>
        <Badge variant={meta.variant} dot>
          {booking.status}
        </Badge>
      </View>

      <View style={styles.metaRow}>
        <View style={styles.metaItem}>
          <UserRound size={13} color={c.cardDarkSubtext} strokeWidth={2.2} />
          <Text style={styles.metaText} numberOfLines={1}>
            {booking.user_name ?? 'You'}
          </Text>
        </View>
        <View style={styles.metaItem}>
          <CalendarDays size={13} color={c.cardDarkSubtext} strokeWidth={2.2} />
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
            loading={busy}
            disabled={busy}
            onPress={() => onApproveReject(booking.id, 'approved')}
            style={styles.actionButton}
          />
          <Button
            label="Reject"
            icon={X}
            variant="outline"
            size="sm"
            disabled={busy}
            onPress={() => onApproveReject(booking.id, 'rejected')}
            style={styles.actionButton}
          />
        </View>
      ) : canCancel && !canManage ? (
        <View style={styles.cancelRow}>
          <Button
            label="Cancel booking"
            icon={CalendarX2}
            variant="danger"
            size="sm"
            loading={busy}
            disabled={busy}
            onPress={() => onCancel(booking.id)}
          />
        </View>
      ) : null}
    </InteractiveCard>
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
      gap: 14,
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
      fontWeight: '800',
      color: c.cardDarkText,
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
      color: c.cardDarkSubtext,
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
      color: c.cardDarkSubtext,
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
    cancelRow: {
      marginTop: 14,
      alignSelf: 'flex-start',
    },
    drawerInfo: {
      gap: 4,
    },
    drawerLine: {
      fontSize: 12,
      color: c.cardDarkSubtext,
    },
    drawerStrong: {
      fontWeight: '700',
      color: c.cardDarkText,
    },
  });
