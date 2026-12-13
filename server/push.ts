const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';

export type PushMessage = {
  to: string;
  title: string;
  body: string;
  data?: Record<string, unknown>;
};

/**
 * Sends push notifications through Expo's Push Service in batches of 100.
 * Invalid tokens are ignored; delivery failures are best-effort.
 */
export async function sendPush(messages: PushMessage[]): Promise<number> {
  const valid = messages.filter(
    (m) => m.to?.startsWith('ExponentPushToken[') || m.to?.startsWith('ExpoPushToken[')
  );

  let sent = 0;
  for (let i = 0; i < valid.length; i += 100) {
    const chunk = valid.slice(i, i + 100);
    try {
      const res = await fetch(EXPO_PUSH_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(chunk),
      });
      if (res.ok) sent += chunk.length;
    } catch {
      // Best effort — never let a push failure break the request.
    }
  }
  return sent;
}
