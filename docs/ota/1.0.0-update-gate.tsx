import { useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import Constants from 'expo-constants';

/**
 * Snapshot of the update gate published as an EAS Update pinned to **runtime
 * version 1.0.0** (update group `37b7e4da-2366-48c9-b452-90b9629340c7`).
 *
 * It is kept here for reference: it was added to the `v1.0.0` sources inside a
 * throwaway worktree and published, not to the current app. See ./README.md.
 */
const LATEST_VERSION = '1.1.0';
const DOWNLOAD_URL =
  'https://github.com/Ankitbhalke137/Clubresources/releases/download/v1.1.0/Manegment-1.1.0.apk';
const RELEASE_URL = 'https://github.com/Ankitbhalke137/Clubresources/releases/tag/v1.1.0';

export function UpdateGate() {
  const currentVersion = Constants.expoConfig?.version ?? '1.0.0';
  const [dismissed, setDismissed] = useState(false);

  if (currentVersion === LATEST_VERSION || dismissed) return null;

  return (
    <View style={styles.backdrop}>
      <View style={styles.card}>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>UPDATE AVAILABLE</Text>
        </View>

        <Text style={styles.title}>Version {LATEST_VERSION} is ready</Text>
        <Text style={styles.body}>
          A redesigned dashboard, faster resource search and cleaner booking approvals are
          waiting. Install the new version to keep everything in sync with your campus.
        </Text>

        <Pressable
          onPress={() => void Linking.openURL(DOWNLOAD_URL)}
          style={({ pressed }) => [styles.primary, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel={`Download version ${LATEST_VERSION}`}
        >
          <Text style={styles.primaryText}>Download update</Text>
        </Pressable>

        <Pressable
          onPress={() => void Linking.openURL(RELEASE_URL)}
          style={({ pressed }) => [styles.secondary, pressed && styles.pressed]}
          accessibilityRole="button"
        >
          <Text style={styles.secondaryText}>What&apos;s new</Text>
        </Pressable>

        <Pressable
          onPress={() => setDismissed(true)}
          style={styles.later}
          accessibilityRole="button"
        >
          <Text style={styles.laterText}>Continue on {currentVersion}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(9, 18, 32, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    paddingHorizontal: 22,
    paddingVertical: 24,
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: '#E8F1FE',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
    color: '#1A6FD4',
  },
  title: {
    fontSize: 21,
    fontWeight: '800',
    color: '#0B1F33',
    marginTop: 12,
    letterSpacing: -0.4,
  },
  body: {
    fontSize: 14,
    lineHeight: 21,
    color: '#4A5B6D',
    marginTop: 8,
    marginBottom: 20,
  },
  primary: {
    backgroundColor: '#208AEF',
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
  },
  primaryText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  secondary: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#D5E1EE',
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 10,
  },
  secondaryText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1A6FD4',
  },
  later: {
    alignItems: 'center',
    paddingVertical: 12,
    marginTop: 2,
  },
  laterText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#7A8899',
  },
  pressed: {
    opacity: 0.8,
  },
});
