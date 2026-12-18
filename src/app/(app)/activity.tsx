/**
 * @fileoverview Chronological audit timeline screen displaying campus booking activity.
 */

import { useMemo } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { isToday, isYesterday, parseISO } from 'date-fns';
import { Activity, Clock, Inbox } from 'lucide-react-native';
import { useAuth } from '@/contexts/AuthContext';
import { GsapReveal } from '@/components/ui/animated';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { QueryError } from '@/components/ui/query-error';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Skeleton } from '@/components/ui/skeleton';
import { api } from '@/lib/api';
import { activityMeta, formatRelative } from '@/lib/meta';
import { useAppColors, useStyles } from '@/hooks/use-app-colors';
import { MaxContentWidth, Radius, elevation, type AppColors } from '@/constants/theme';
import type { ActivityLog } from '@/types';

/**
 * Activity feed tab screen grouping recent booking requests, approvals, rejections,
 * and cancellations under human-friendly day buckets (`Today`, `Yesterday`, or date).
 *
 * @returns The rendered activity timeline screen.
 */
export default function ActivityScreen() {
  const { activeTenant } = useAuth();
  const tenantId = activeTenant?.id;
  const c = useAppColors();
  const styles = useStyles(makeStyles);

  const {
    data: activity = [],
    isLoading,
    isError,
    error,
    refetch,
    isRefetching,
  } = useQuery({
    queryKey: ['activity', tenantId],
    queryFn: async () => {
      if (!tenantId) return [] as ActivityLog[];
      const { activity: acts } = await api.get(`/activity?tenant_id=${tenantId}`);
      return acts as ActivityLog[];
    },
    enabled: !!tenantId,
  });

  // Group chronologically ordered log entries by calendar day bucket.
  const groups = useMemo(() => {
    const buckets: { title: string; items: ActivityLog[] }[] = [];
    for (const item of activity) {
      const date = parseISO(item.created_at);
      const title = isToday(date)
        ? 'Today'
        : isYesterday(date)
          ? 'Yesterday'
          : date.toLocaleDateString(undefined, { month: 'long', day: 'numeric' });
      const bucket = buckets.find((b) => b.title === title);
      if (bucket) bucket.items.push(item);
      else buckets.push({ title, items: [item] });
    }
    return buckets;
  }, [activity]);

  if (!tenantId) {
    return (
      <View style={styles.container}>
        <ScreenHeader title="Activity" subtitle="Bookings and approvals" icon={Activity} />
        <EmptyState
          icon={Activity}
          title="Select a campus first"
          description="Go to the Dashboard and choose a campus or club to see its activity."
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScreenHeader
        title="Activity"
        subtitle={activeTenant?.name}
        icon={Activity}
        right={<Badge variant="campus">{activity.length} events</Badge>}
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
          {isLoading ? (
            <View style={styles.skeletonList}>
              {[0, 1, 2, 3].map((i) => (
                <Skeleton key={i} width="100%" height={64} />
              ))}
            </View>
          ) : isError ? (
            <QueryError message={(error as Error)?.message} onRetry={() => void refetch()} />
          ) : activity.length === 0 ? (
            <EmptyState
              icon={Inbox}
              title="No recent activity"
              description="New bookings, approvals and cancellations will show up here."
            />
          ) : (
            groups.map((group, groupIdx) => (
              <View key={group.title} style={styles.group}>
                <GsapReveal index={groupIdx} y={10}>
                  <Text style={styles.groupTitle}>{group.title}</Text>
                </GsapReveal>
                <View style={styles.timeline}>
                  {group.items.map((item, index) => (
                    <TimelineItem
                      key={item.id}
                      item={item}
                      index={index}
                      isLast={index === group.items.length - 1}
                    />
                  ))}
                </View>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </View>
  );
}

/**
 * Single timeline node with semantic status icon, vertical rail connector, and GSAP slide-in.
 */
function TimelineItem({
  item,
  index,
  isLast,
}: {
  item: ActivityLog;
  index: number;
  isLast: boolean;
}) {
  const c = useAppColors();
  const styles = useStyles(makeStyles);
  const meta = activityMeta(item.action, c);
  const Icon = meta.icon;

  return (
    <GsapReveal index={index} x={-12} y={8} scale={0.98}>
      <View style={styles.item}>
        <View style={styles.rail}>
          <View style={[styles.dot, { backgroundColor: meta.soft }]}>
            <Icon size={15} color={meta.color} strokeWidth={2.2} />
          </View>
          {!isLast && <View style={styles.connector} />}
        </View>
        <View style={styles.itemCard}>
          <Text style={styles.itemTitle}>{meta.label}</Text>
          <View style={styles.itemMetaRow}>
            <Text style={styles.itemMeta} numberOfLines={1}>
              {item.user_name ?? 'Someone'}
            </Text>
            <View style={styles.metaDivider} />
            <Clock size={11} color={c.textMuted} strokeWidth={2.4} />
            <Text style={styles.itemMeta}>{formatRelative(item.created_at)}</Text>
          </View>
        </View>
      </View>
    </GsapReveal>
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
      paddingHorizontal: 20,
    },
    skeletonList: {
      gap: 10,
    },
    group: {
      marginBottom: 20,
    },
    groupTitle: {
      fontSize: 12,
      fontWeight: '800',
      color: c.textSecondary,
      textTransform: 'uppercase',
      letterSpacing: 0.8,
      marginBottom: 10,
      marginLeft: 2,
    },
    timeline: {
      gap: 0,
    },
    item: {
      flexDirection: 'row',
      gap: 12,
    },
    rail: {
      alignItems: 'center',
      width: 34,
    },
    dot: {
      width: 34,
      height: 34,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
    },
    connector: {
      flex: 1,
      width: 2,
      backgroundColor: c.border,
      marginVertical: 4,
      borderRadius: 1,
    },
    itemCard: {
      flex: 1,
      marginBottom: 12,
      paddingVertical: 11,
      paddingHorizontal: 14,
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: Radius.md,
      ...elevation(c, 'sm'),
    },
    itemTitle: {
      fontSize: 14,
      fontWeight: '700',
      color: c.text,
    },
    itemMetaRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      marginTop: 4,
    },
    itemMeta: {
      fontSize: 12,
      color: c.textMuted,
      fontWeight: '600',
      flexShrink: 1,
    },
    metaDivider: {
      width: 3,
      height: 3,
      borderRadius: 1.5,
      backgroundColor: c.textMuted,
      marginHorizontal: 2,
    },
  });
