import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { useAuth } from '@/contexts/AuthContext';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

export default function ProfileScreen() {
  const { user, activeTenant, memberships, logout } = useAuth();

  const roleColors: Record<string, string> = {
    admin: '#dc2626',
    lead: '#059669',
    member: '#0284c7',
  };

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.title}>Profile</Text>
          <Text style={styles.sub}>Your account &amp; memberships</Text>
        </View>

        <Card padded style={styles.card}>
          <View style={styles.avatarWrap}>
            <View style={[styles.avatar, { backgroundColor: roleColors[user?.role ?? 'member'] ?? '#0284c7' }]}>
              <Text style={styles.avatarText}>{user?.name?.charAt(0) ?? '?'}</Text>
            </View>
          </View>
          <Text style={styles.name}>{user?.name}</Text>
          <Text style={styles.email}>{user?.email}</Text>
          <Badge variant="campus" style={styles.roleBadge}>
            <Text style={styles.roleText}>{user?.role}</Text>
          </Badge>
          {activeTenant && (
            <View style={styles.tenantRow}>
              <Text style={styles.tenantLabel}>Active campus</Text>
              <Text style={styles.tenantValue}>{activeTenant.name}</Text>
            </View>
          )}
        </Card>

        <Card padded style={styles.card}>
          <Text style={styles.sectionTitle}>Your memberships</Text>
          {memberships.length === 0 ? (
            <Text style={styles.emptyText}>No memberships yet.</Text>
          ) : (
            memberships.map((m) => (
              <TouchableOpacity key={m.id} style={styles.membershipRow}>
                <View style={styles.membershipInfo}>
                  <Text style={styles.membershipName}>{m.tenant.name}</Text>
                  <Text style={styles.membershipSlug}>{m.tenant.slug}</Text>
                </View>
                <Badge variant="default" style={styles.membershipBadge}>
                  <Text style={styles.membershipRole}>{m.role}</Text>
                </Badge>
              </TouchableOpacity>
            ))
          )}
        </Card>

        <View style={styles.logoutWrap}>
          <Button onPress={logout} variant="danger" className="w-full">
            Sign out
          </Button>
        </View>
      </ScrollView>
    </View>
  );
}

const styles: { [key: string]: any } = {
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  scrollContent: {
    paddingBottom: 40,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 10,
    marginBottom: 16,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: '#0f172a',
    letterSpacing: -0.5,
  },
  sub: {
    fontSize: 15,
    color: '#64748b',
    marginTop: 4,
  },
  card: {
    marginHorizontal: 20,
    marginTop: 16,
    backgroundColor: '#ffffff',
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  avatarWrap: {
    alignItems: 'center',
    marginBottom: 10,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 26,
    fontWeight: '800',
    color: '#ffffff',
  },
  name: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0f172a',
    textAlign: 'center',
  },
  email: {
    fontSize: 14,
    color: '#64748b',
    textAlign: 'center',
    marginBottom: 12,
  },
  roleBadge: {
    alignSelf: 'center',
    marginTop: 4,
  },
  roleText: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  tenantRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
    paddingHorizontal: 4,
  },
  tenantLabel: {
    fontSize: 13,
    color: '#64748b',
    fontWeight: '600',
  },
  tenantValue: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0284c7',
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 10,
  },
  membershipRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  membershipInfo: {
    flex: 1,
  },
  membershipName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0f172a',
  },
  membershipSlug: {
    fontSize: 13,
    color: '#64748b',
    marginTop: 2,
  },
  membershipBadge: {
    marginLeft: 8,
  },
  membershipRole: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  emptyText: {
    fontSize: 14,
    color: '#94a3b8',
    textAlign: 'center',
    marginTop: 12,
  },
  logoutWrap: {
    marginHorizontal: 20,
    marginTop: 24,
  },
};
