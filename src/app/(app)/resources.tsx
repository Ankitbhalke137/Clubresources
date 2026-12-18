/**
 * @fileoverview Resource catalog screen styled in Burgundy Wine & Warm Pearl with
 * interactive Burgundy & Matte Black animated resource cards.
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
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Building2,
  Search,
  SearchX,
  Users,
  X,
} from 'lucide-react-native';
import { useAuth } from '@/contexts/AuthContext';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Chip } from '@/components/ui/chip';
import { EmptyState } from '@/components/ui/empty-state';
import { Input } from '@/components/ui/input';
import { InteractiveCard } from '@/components/ui/interactive-card';
import { QueryError } from '@/components/ui/query-error';
import { ScreenHeader } from '@/components/ui/screen-header';
import { Skeleton } from '@/components/ui/skeleton';
import { api } from '@/lib/api';
import { resourceMeta } from '@/lib/meta';
import { useAppColors, useStyles } from '@/hooks/use-app-colors';
import { MaxContentWidth, type AppColors } from '@/constants/theme';
import type { Resource } from '@/types';

/**
 * Available resource type filter options rendered as horizontal pills.
 */
const TYPE_FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'room', label: 'Rooms' },
  { value: 'kit', label: 'Kits' },
  { value: 'event_space', label: 'Spaces' },
] as const;

/**
 * Browseable directory of rooms, kits, and event spaces belonging to the active campus.
 *
 * @returns The rendered resources tab screen.
 */
export default function ResourcesScreen() {
  const { activeTenant } = useAuth();
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const c = useAppColors();
  const styles = useStyles(makeStyles);

  const tenantId = activeTenant?.id;

  const {
    data: resources = [],
    isLoading,
    isError,
    error,
    refetch,
    isRefetching,
  } = useQuery({
    queryKey: ['resources', tenantId],
    queryFn: async () => {
      if (!tenantId) return [] as Resource[];
      const { resources: res } = await api.get(`/resources?tenant_id=${tenantId}`);
      return res as Resource[];
    },
    enabled: !!tenantId,
  });

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return resources.filter((r) => {
      const matchesType = typeFilter === 'all' || r.type === typeFilter;
      const matchesQuery =
        !needle ||
        r.name.toLowerCase().includes(needle) ||
        (r.description ?? '').toLowerCase().includes(needle);
      return matchesType && matchesQuery;
    });
  }, [resources, query, typeFilter]);

  if (!tenantId) {
    return (
      <View style={styles.container}>
        <ScreenHeader title="Resources" subtitle="Browse bookable campus resources" icon={Building2} />
        <EmptyState
          icon={Building2}
          title="No campus selected"
          description="Pick a campus or club from the Dashboard to start browsing resources."
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScreenHeader
        title="Resources"
        subtitle={activeTenant?.name}
        icon={Building2}
        right={<Badge variant="campus">{filtered.length} shown</Badge>}
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} tintColor={c.brand} colors={[c.brand]} />
        }
      >
        <View style={styles.page}>
          <Input
            placeholder="Search rooms, kits, spaces…"
            value={query}
            onChangeText={setQuery}
            icon={Search}
            returnKeyType="search"
            autoCorrect={false}
            containerStyle={styles.search}
            right={
              query ? (
                <Pressable onPress={() => setQuery('')} hitSlop={10} accessibilityLabel="Clear search">
                  <X size={16} color={c.textMuted} strokeWidth={2.4} />
                </Pressable>
              ) : undefined
            }
          />

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipRow}
          >
            {TYPE_FILTERS.map((filter) => (
              <Chip
                key={filter.value}
                label={filter.label}
                active={typeFilter === filter.value}
                onPress={() => setTypeFilter(filter.value)}
              />
            ))}
          </ScrollView>

          {isLoading ? (
            <View style={styles.skeletonList}>
              {[0, 1, 2, 3].map((i) => (
                <Skeleton key={i} width="100%" height={140} />
              ))}
            </View>
          ) : isError ? (
            <QueryError message={(error as Error)?.message} onRetry={() => void refetch()} />
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={SearchX}
              title={query ? 'No matching resources' : 'Nothing here yet'}
              description={
                query
                  ? 'Try a different name or clear the filters to see everything.'
                  : 'This campus has no resources of this type yet.'
              }
            />
          ) : (
            <View style={styles.listContent}>
              {filtered.map((item, idx) => (
                <ResourceCard key={item.id} index={idx} resource={item} />
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

/**
 * Interactive Burgundy Wine & Matte Black card for a bookable resource, complete with
 * expandable details drawer and direct reservation CTA.
 */
function ResourceCard({ resource, index }: { resource: Resource; index: number }) {
  const router = useRouter();
  const c = useAppColors();
  const styles = useStyles(makeStyles);
  const meta = resourceMeta(resource.type, c);
  const Icon = meta.icon;
  const openBooking = () => router.push(`/book/${resource.id}`);

  return (
    <InteractiveCard
      index={index}
      variant="burgundy"
      expandLabel="Amenities & booking"
      accessibilityLabel={`Book ${resource.name}`}
      expandedContent={
        <View style={styles.drawerContent}>
          {resource.description ? (
            <Text style={styles.drawerDesc}>{resource.description}</Text>
          ) : (
            <Text style={styles.drawerDesc}>Standard campus reservation guidelines apply.</Text>
          )}
          <Button
            label="Book now"
            trailingIcon={ArrowRight}
            size="sm"
            onPress={openBooking}
            fullWidth
          />
        </View>
      }
    >
      <View style={styles.cardTop}>
        <View style={[styles.typeIcon, { backgroundColor: meta.soft }]}>
          <Icon size={22} color={meta.color} strokeWidth={2.1} />
        </View>
        <View style={styles.cardTitleWrap}>
          <Text style={styles.name} numberOfLines={1}>
            {resource.name}
          </Text>
          <Text style={styles.typeLabel}>{meta.label}</Text>
        </View>
        <Badge variant={resource.is_active ? 'success' : 'default'} dot>
          {resource.is_active ? 'Available' : 'Inactive'}
        </Badge>
      </View>

      {resource.description ? (
        <Text style={styles.desc} numberOfLines={2}>
          {resource.description}
        </Text>
      ) : null}

      <View style={styles.cardFooter}>
        <View style={styles.capacity}>
          <Users size={14} color={c.cardDarkSubtext} strokeWidth={2.2} />
          <Text style={styles.capacityText}>
            {resource.capacity ? `Capacity ${resource.capacity}` : 'Capacity —'}
          </Text>
        </View>
        <Button label="Book" trailingIcon={ArrowRight} size="sm" onPress={openBooking} />
      </View>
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
    search: {
      paddingHorizontal: 20,
      marginBottom: 12,
    },
    chipRow: {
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
      alignItems: 'center',
      gap: 12,
    },
    typeIcon: {
      width: 44,
      height: 44,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
    },
    cardTitleWrap: {
      flex: 1,
    },
    name: {
      fontSize: 16,
      fontWeight: '800',
      color: c.cardDarkText,
      letterSpacing: -0.2,
    },
    typeLabel: {
      fontSize: 12,
      fontWeight: '700',
      color: c.cardDarkSubtext,
      marginTop: 2,
      textTransform: 'capitalize',
    },
    desc: {
      fontSize: 13,
      color: c.cardDarkSubtext,
      lineHeight: 19,
      marginTop: 10,
    },
    cardFooter: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginTop: 14,
      paddingTop: 12,
      borderTopWidth: 1,
      borderTopColor: c.borderLight,
    },
    capacity: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    capacityText: {
      fontSize: 12,
      fontWeight: '600',
      color: c.cardDarkSubtext,
    },
    drawerContent: {
      gap: 10,
    },
    drawerDesc: {
      fontSize: 13,
      lineHeight: 19,
      color: c.cardDarkSubtext,
    },
  });
