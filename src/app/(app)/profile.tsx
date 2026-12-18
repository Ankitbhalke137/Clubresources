/**
 * @fileoverview User profile screen displaying identity summary, GSAP-counted
 * memberships, interactive tenant switching, and sign-out confirmation.
 */

import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Constants from 'expo-constants';
import {
  Building2,
  Check,
  LogOut,
  ShieldCheck,
  UserRound,
  Users,
} from 'lucide-react-native';
import { useAuth } from '@/contexts/AuthContext';
import {
  GsapCounterText,
  GsapFloatingOrb,
  GsapPressable,
  GsapReveal,
} from '@/components/ui/animated';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ScreenHeader } from '@/components/ui/screen-header';
import { useAppColors, useStyles } from '@/hooks/use-app-colors';
import { MaxContentWidth, Radius, elevation, type AppColors } from '@/constants/theme';

/**
 * Profile tab screen allowing users to inspect their account role, switch active
 * campuses/clubs, and sign out safely.
 *
 * @returns The rendered profile screen.
 */
export default function ProfileScreen() {
  const { user, activeTenant, memberships, setActiveTenant, logout } = useAuth();
  const c = useAppColors();
  const styles = useStyles(makeStyles);

  const isAdmin = user?.role === 'admin';
  const isLead = user?.role === 'lead';
  const roleVariant = isAdmin ? 'danger' : isLead ? 'success' : 'campus';
  const initial = user?.name?.trim().charAt(0).toUpperCase() ?? '?';
  const version = Constants.expoConfig?.version ?? '1.0.0';

  /**
   * Prompts the user before clearing the local auth token and Zustand session.
   */
  const confirmLogout = () => {
    Alert.alert('Sign out', 'You will need to sign in again to book resources.', [
      { text: 'Stay signed in', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: () => void logout() },
    ]);
  };

  return (
    <View style={styles.container}>
      <ScreenHeader title="Profile" subtitle="Account & memberships" icon={UserRound} />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.page}>
          <GsapReveal index={0} y={16}>
            <LinearGradient
              colors={c.gradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.heroCard}
            >
              <GsapFloatingOrb distanceY={10} distanceX={-8} duration={3.8} style={styles.heroBubble} />
              <GsapFloatingOrb
                distanceY={-8}
                distanceX={8}
                duration={4.6}
                delay={0.5}
                style={styles.heroBubbleBottom}
              />
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{initial}</Text>
              </View>
              <Text style={styles.name}>{user?.name ?? 'Campus member'}</Text>
              <Text style={styles.email}>{user?.email ?? 'Not signed in'}</Text>
              <View style={styles.heroMeta}>
                <View style={styles.roleChip}>
                  <ShieldCheck size={12} color={c.onGradient} strokeWidth={2.4} />
                  <Text style={styles.roleChipText}>{user?.role ?? 'member'}</Text>
                </View>
                {activeTenant ? (
                  <View style={styles.roleChip}>
                    <Building2 size={12} color={c.onGradient} strokeWidth={2.4} />
                    <Text style={styles.roleChipText} numberOfLines={1}>
                      {activeTenant.name}
                    </Text>
                  </View>
                ) : null}
              </View>
            </LinearGradient>
          </GsapReveal>

          <View style={styles.statsRow}>
            <GsapReveal index={1} y={14} style={styles.statWrap}>
              <View style={styles.statCard}>
                <Users size={16} color={c.brand} strokeWidth={2.3} />
                <GsapCounterText value={memberships.length} style={styles.statValue} />
                <Text style={styles.statLabel}>Campus memberships</Text>
              </View>
            </GsapReveal>
            <GsapReveal index={2} y={14} style={styles.statWrap}>
              <View style={styles.statCard}>
                <ShieldCheck size={16} color={c.success} strokeWidth={2.3} />
                <Text style={styles.statValue}>{user?.role ?? '—'}</Text>
                <Text style={styles.statLabel}>Account role</Text>
              </View>
            </GsapReveal>
          </View>

          <Card animated index={3} style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Your memberships</Text>
              <Badge variant={roleVariant} dot>
                {user?.role ?? 'member'}
              </Badge>
            </View>

            {memberships.length === 0 ? (
              <Text style={styles.emptyText}>No memberships yet.</Text>
            ) : (
              <View style={styles.membershipList}>
                {memberships.map((membership, idx) => {
                  const active = membership.tenant_id === activeTenant?.id;
                  return (
                    <GsapReveal key={membership.id} index={idx} y={10} delay={0.1}>
                      <GsapPressable
                        onPress={() => setActiveTenant(membership.tenant)}
                        pressedScale={0.985}
                        hoverScale={1.01}
                        accessibilityRole="button"
                        accessibilityLabel={`Switch to ${membership.tenant.name}`}
                        style={[
                          styles.membershipRow,
                          active && styles.membershipRowActive,
                        ]}
                      >
                        <View style={[styles.membershipIcon, active && styles.membershipIconActive]}>
                          <Building2 size={17} color={active ? c.brand : c.textSecondary} strokeWidth={2.1} />
                        </View>
                        <View style={styles.membershipInfo}>
                          <Text style={styles.membershipName} numberOfLines={1}>
                            {membership.tenant.name}
                          </Text>
                          <Text style={styles.membershipSlug}>@{membership.tenant.slug}</Text>
                        </View>
                        {active ? (
                          <View style={styles.activeTag}>
                            <Check size={12} color={c.brandText} strokeWidth={3} />
                            <Text style={styles.activeTagText}>Active</Text>
                          </View>
                        ) : (
                          <Badge variant="default">{membership.role}</Badge>
                        )}
                      </GsapPressable>
                    </GsapReveal>
                  );
                })}
              </View>
            )}
            <Text style={styles.hint}>Tap a campus to make it active across the app.</Text>
          </Card>

          <GsapReveal index={4} y={14} style={styles.footer}>
            <Button label="Sign out" icon={LogOut} variant="danger" onPress={confirmLogout} fullWidth />
            <Text style={styles.version}>Manegment v{version}</Text>
          </GsapReveal>
        </View>
      </ScrollView>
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
      paddingBottom: 36,
    },
    page: {
      width: '100%',
      maxWidth: MaxContentWidth,
      alignSelf: 'center',
      paddingHorizontal: 20,
    },
    heroCard: {
      borderRadius: Radius.xl,
      paddingVertical: 26,
      paddingHorizontal: 20,
      alignItems: 'center',
      overflow: 'hidden',
      ...elevation(c, 'md'),
    },
    heroBubble: {
      position: 'absolute',
      top: -60,
      right: -40,
      width: 165,
      height: 165,
      borderRadius: 83,
      backgroundColor: 'rgba(255,255,255,0.09)',
    },
    heroBubbleBottom: {
      position: 'absolute',
      bottom: -55,
      left: -35,
      width: 120,
      height: 120,
      borderRadius: 60,
      backgroundColor: 'rgba(255,255,255,0.06)',
    },
    avatar: {
      width: 78,
      height: 78,
      borderRadius: 39,
      backgroundColor: c.heroGlass,
      borderWidth: 2,
      borderColor: c.heroGlassBorder,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarText: {
      fontSize: 30,
      fontWeight: '800',
      color: c.onGradient,
    },
    name: {
      fontSize: 21,
      fontWeight: '800',
      color: c.onGradient,
      marginTop: 12,
      letterSpacing: -0.4,
    },
    email: {
      fontSize: 13,
      color: c.gradientSubtext,
      marginTop: 3,
    },
    heroMeta: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'center',
      gap: 8,
      marginTop: 14,
    },
    roleChip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: Radius.pill,
      backgroundColor: c.heroGlass,
      borderWidth: 1,
      borderColor: c.heroGlassBorder,
      maxWidth: '100%',
    },
    roleChipText: {
      fontSize: 11,
      fontWeight: '800',
      color: c.onGradient,
      textTransform: 'capitalize',
      flexShrink: 1,
    },
    statsRow: {
      flexDirection: 'row',
      gap: 10,
      marginTop: 14,
    },
    statWrap: {
      flex: 1,
    },
    statCard: {
      gap: 3,
      padding: 14,
      borderRadius: Radius.lg,
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
      ...elevation(c, 'sm'),
    },
    statValue: {
      fontSize: 20,
      fontWeight: '800',
      color: c.text,
      marginTop: 4,
      letterSpacing: -0.4,
      textTransform: 'capitalize',
    },
    statLabel: {
      fontSize: 11,
      fontWeight: '600',
      color: c.textSecondary,
    },
    section: {
      marginTop: 14,
      borderRadius: Radius.lg,
    },
    sectionHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 12,
    },
    sectionTitle: {
      fontSize: 16,
      fontWeight: '700',
      color: c.text,
      letterSpacing: -0.2,
    },
    membershipList: {
      gap: 8,
    },
    membershipRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingVertical: 10,
      paddingHorizontal: 10,
      borderRadius: Radius.md,
      borderWidth: 1,
      borderColor: 'transparent',
    },
    membershipRowActive: {
      backgroundColor: c.brandSoft,
      borderColor: c.brand,
    },
    membershipRowPressed: {
      opacity: 0.85,
    },
    membershipIcon: {
      width: 36,
      height: 36,
      borderRadius: 11,
      backgroundColor: c.surfaceAlt,
      alignItems: 'center',
      justifyContent: 'center',
    },
    membershipIconActive: {
      backgroundColor: c.surface,
    },
    membershipInfo: {
      flex: 1,
    },
    membershipName: {
      fontSize: 14,
      fontWeight: '700',
      color: c.text,
    },
    membershipSlug: {
      fontSize: 12,
      color: c.textSecondary,
      marginTop: 1,
    },
    activeTag: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 3,
    },
    activeTagText: {
      fontSize: 11,
      fontWeight: '800',
      color: c.brandText,
      textTransform: 'uppercase',
      letterSpacing: 0.4,
    },
    hint: {
      fontSize: 12,
      color: c.textMuted,
      marginTop: 12,
      textAlign: 'center',
    },
    emptyText: {
      fontSize: 13,
      color: c.textMuted,
      textAlign: 'center',
      paddingVertical: 12,
    },
    footer: {
      marginTop: 20,
      gap: 12,
      alignItems: 'center',
    },
    version: {
      fontSize: 11,
      color: c.textMuted,
      fontWeight: '600',
    },
  });
