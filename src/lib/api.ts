/**
 * @fileoverview HTTP API client, secure token persistence, 401 session expiration hook,
 * and offline-capable demo-mode mock router.
 */

import * as SecureStore from 'expo-secure-store';

const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3001';
const TOKEN_KEY = 'campus_token';
const DEMO_MODE_KEY = 'campus_demo_mode';

/**
 * Demo mode lets the app run end-to-end without a live backend server.
 * Enable via `EXPO_PUBLIC_DEMO_MODE=true` or imperatively with {@link setDemoMode}.
 */
const envDemoMode = process.env.EXPO_PUBLIC_DEMO_MODE === 'true';
let demoMode = envDemoMode;

/**
 * Returns whether the API transport is currently serving in-memory demo mock responses.
 *
 * @returns `true` if demo mode is active.
 */
export function isDemoMode(): boolean {
  return demoMode;
}

/**
 * Toggles demo mode at runtime and persists the preference in `expo-secure-store`.
 *
 * @param value - `true` to enable mock responses, `false` to target `API_URL`.
 */
export async function setDemoMode(value: boolean): Promise<void> {
  demoMode = value;
  try {
    await SecureStore.setItemAsync(DEMO_MODE_KEY, value ? '1' : '0');
  } catch {
    // Ignore SecureStore write errors on unsupported environments.
  }
}

/**
 * Restores the persisted demo-mode preference from `expo-secure-store`,
 * falling back to `EXPO_PUBLIC_DEMO_MODE` if unset.
 */
export async function loadDemoMode(): Promise<void> {
  try {
    const v = await SecureStore.getItemAsync(DEMO_MODE_KEY);
    // An explicit stored preference wins; otherwise fall back to the env default.
    if (v === '1') demoMode = true;
    else if (v === '0') demoMode = false;
    else demoMode = envDemoMode;
  } catch {
    demoMode = envDemoMode;
  }
}

// ---------------------------------------------------------------------------
// Mock data (demo mode)
// ---------------------------------------------------------------------------

const now = new Date().toISOString();

const MOCK_USER = {
  id: 'u_101',
  email: 'member@campus.edu',
  name: 'Alex Rivera',
  role: 'member' as const,
};

const MOCK_TENANTS = [
  { id: 't_1', name: 'Main Campus', slug: 'main-campus', created_at: now },
  { id: 't_2', name: 'Robotics Club', slug: 'robotics-club', created_at: now },
  { id: 't_3', name: 'Debate Society', slug: 'debate-society', created_at: now },
];

const MOCK_MEMBERSHIPS = [
  {
    id: 'm_1',
    user_id: 'u_101',
    tenant_id: 't_1',
    role: 'member' as const,
    tenant: MOCK_TENANTS[0],
  },
  {
    id: 'm_2',
    user_id: 'u_101',
    tenant_id: 't_2',
    role: 'lead' as const,
    tenant: MOCK_TENANTS[1],
  },
];

const MOCK_RESOURCES: Record<string, any[]> = {
  t_1: [
    {
      id: 'r_1',
      tenant_id: 't_1',
      name: 'Conference Room A',
      type: 'room',
      description: 'Seats 12, projector + whiteboard',
      image_url: null,
      capacity: 12,
      is_active: true,
      created_at: now,
    },
    {
      id: 'r_2',
      tenant_id: 't_1',
      name: 'Mac Lab',
      type: 'kit',
      description: '10 MacBook Air + dongles',
      image_url: null,
      capacity: 10,
      is_active: true,
      created_at: now,
    },
    {
      id: 'r_3',
      tenant_id: 't_1',
      name: 'Event Hall',
      type: 'event_space',
      description: 'Stage, mic, seats 80',
      image_url: null,
      capacity: 80,
      is_active: true,
      created_at: now,
    },
  ],
  t_2: [
    {
      id: 'r_4',
      tenant_id: 't_2',
      name: 'Arduino Starter Kit',
      type: 'kit',
      description: 'Microcontrollers, sensors, breadboard',
      image_url: null,
      capacity: 1,
      is_active: true,
      created_at: now,
    },
    {
      id: 'r_5',
      tenant_id: 't_2',
      name: '3D Printer Bay',
      type: 'kit',
      description: 'Prusa MK4 + filament',
      image_url: null,
      capacity: 2,
      is_active: true,
      created_at: now,
    },
  ],
  t_3: [],
};

const MOCK_BOOKINGS: any[] = [
  {
    id: 'b_1',
    resource_id: 'r_1',
    user_id: 'u_101',
    tenant_id: 't_1',
    start_time: new Date(Date.now() + 86400000).toISOString(),
    end_time: new Date(Date.now() + 86400000 + 7200000).toISOString(),
    status: 'pending',
    created_at: now,
    approved_by: null,
    approved_at: null,
    resource: MOCK_RESOURCES.t_1[0],
    user: MOCK_USER,
  },
];

const MOCK_ACTIVITY: any[] = [
  {
    id: 'a_1',
    tenant_id: 't_1',
    user_id: 'u_101',
    action: 'booking_created',
    target_type: 'booking',
    target_id: 'b_1',
    metadata: { status: 'pending', resource_id: 'r_1' },
    created_at: now,
    user: MOCK_USER,
  },
];

// ---------------------------------------------------------------------------
// Secure token storage
// ---------------------------------------------------------------------------

/**
 * Reads the persisted JWT bearer token from secure storage.
 *
 * @returns The stored JWT string, or `null` if unauthenticated.
 */
export async function getToken(): Promise<string | null> {
  return await SecureStore.getItemAsync(TOKEN_KEY);
}

/**
 * Writes the JWT bearer token to secure storage.
 *
 * @param token - JWT string returned by login or registration.
 */
export async function setToken(token: string): Promise<void> {
  await SecureStore.setItemAsync(TOKEN_KEY, token);
}

/**
 * Removes the stored JWT bearer token during sign-out or 401 invalidation.
 */
export async function removeToken(): Promise<void> {
  await SecureStore.deleteItemAsync(TOKEN_KEY);
}

// ---------------------------------------------------------------------------
// 401 handling — notify the app when a session expires so it can log out.
// ---------------------------------------------------------------------------

let unauthorizedHandler: (() => void) | null = null;

/**
 * Registers a callback invoked whenever a non-auth API call returns HTTP 401.
 *
 * @remarks
 * Paths starting with `/auth/` never trigger this callback so invalid login
 * credentials surface as form errors instead of triggering a logout loop.
 *
 * @param handler - Callback to invoke on session expiration, or `null` to unregister.
 */
export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

/**
 * Invokes the registered 401 handler unless the failing request targeted `/auth/*`.
 *
 * @param path - Request path relative to `API_URL`.
 */
function notifyUnauthorized(path: string): void {
  if (path.startsWith('/auth/')) return;
  unauthorizedHandler?.();
}

/**
 * Core HTTP transport handling auth headers, 15s timeouts, JSON error extraction,
 * and demo-mode interception.
 *
 * @param input - Endpoint path starting with `/` (e.g. `'/bookings?tenant_id=...'`).
 * @param init - Standard `fetch` request options.
 * @returns Parsed JSON response body, or `null` for `204 No Content`.
 */
async function request(input: string, init?: RequestInit) {
  if (demoMode) {
    try {
      return await handleMock(input, init);
    } catch (err) {
      if ((err as { status?: number })?.status === 401) notifyUnauthorized(input);
      throw err;
    }
  }

  const token = await getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
  if (init?.headers) Object.assign(headers, init.headers as Record<string, string>);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  let res: Response;
  try {
    res = await fetch(`${API_URL}${input}`, { ...init, headers, signal: controller.signal });
  } catch (err) {
    if ((err as Error)?.name === 'AbortError') {
      throw Object.assign(new Error('Request timed out — is the server running?'), { status: 408 });
    }
    // Surface the target URL so unreachable-backend failures are diagnosable.
    throw Object.assign(
      new Error(`Cannot reach ${API_URL}${input} — ${(err as Error)?.message ?? 'network error'}`),
      { status: 0 }
    );
  } finally {
    clearTimeout(timeout);
  }

  if (res.status === 401) {
    notifyUnauthorized(input);
    // Prefer the server's message (e.g. "Invalid credentials") over a generic
    // "Session expired", which is misleading on the login form.
    let message = 'Session expired';
    try {
      const body = await res.json();
      if (body?.error) message = body.error;
    } catch {
      // Ignore parse failure — keep the generic message.
    }
    const err = new Error(message) as Error & { status: 401 };
    err.status = 401;
    throw err;
  }
  if (!res.ok) {
    let message = 'Request failed';
    try {
      const body = await res.json();
      message = body.error || message;
    } catch {
      // Ignore non-JSON error payloads.
    }
    const err = new Error(message) as Error & { status: number };
    err.status = res.status;
    throw err;
  }
  if (res.status === 204) return null;
  return res.json();
}

// ---------------------------------------------------------------------------
// Mock handlers
// ---------------------------------------------------------------------------

/**
 * In-memory REST router backing demo mode with simulated 400ms latency.
 *
 * @param path - Endpoint path and optional query string.
 * @param init - Request method and JSON body.
 * @returns Simulated JSON payload matching the production API contract.
 */
async function handleMock(path: string, init?: RequestInit) {
  // Simulate realistic network latency so loading skeletons remain testable in demo mode.
  await new Promise((r) => setTimeout(r, 400));

  const method = (init?.method || 'GET').toUpperCase();
  const body = init?.body ? JSON.parse(init.body as string) : {};
  const url = new URL(path, 'http://localhost');
  const pathname = url.pathname;

  // Auth
  if (pathname === '/auth/login' && method === 'POST') {
    const { email, password } = body;
    const ok =
      (email === 'admin@campus.edu' && password === 'admin123') ||
      (email === 'lead@robotics.edu' && password === 'lead123') ||
      (email === 'member@campus.edu' && password === 'member123');
    if (!ok) throw Object.assign(new Error('Invalid credentials'), { status: 401 });
    const role = email === 'admin@campus.edu' ? 'admin' : email === 'lead@robotics.edu' ? 'lead' : 'member';
    const user = { id: 'u_101', email, name: email.split('@')[0], role };
    await setToken('demo_token');
    return { token: 'demo_token', user };
  }
  if (pathname === '/auth/register' && method === 'POST') {
    await setToken('demo_token');
    return { token: 'demo_token', user: { id: 'u_101', ...body, role: 'member' } };
  }

  const token = await getToken();
  if (!token) throw Object.assign(new Error('Missing token'), { status: 401 });

  // Tenants / memberships
  if (pathname === '/tenants' && method === 'GET') {
    return { tenants: MOCK_TENANTS };
  }
  if (pathname === '/memberships' && method === 'GET') {
    return { memberships: MOCK_MEMBERSHIPS };
  }
  if (pathname === '/me' && method === 'GET') {
    return { user: MOCK_USER };
  }

  // Resources
  if (pathname === '/resources' && method === 'GET') {
    const tenantId = url.searchParams.get('tenant_id');
    const list = tenantId ? MOCK_RESOURCES[tenantId] || [] : Object.values(MOCK_RESOURCES).flat();
    return { resources: list };
  }
  if (pathname.match(/^\/resources\/[^/]+$/) && method === 'GET') {
    const id = pathname.split('/').pop();
    const resource = Object.values(MOCK_RESOURCES).flat().find((r: any) => r.id === id);
    if (!resource) throw Object.assign(new Error('Not found'), { status: 404 });
    return { resource };
  }

  // Bookings
  if (pathname === '/bookings' && method === 'GET') {
    const tenantId = url.searchParams.get('tenant_id');
    const status = url.searchParams.get('status');
    let list = MOCK_BOOKINGS.filter((b: any) => b.tenant_id === tenantId);
    if (status) list = list.filter((b: any) => b.status === status);
    return { bookings: list };
  }
  if (pathname === '/bookings' && method === 'POST') {
    const { resource_id, start_time, end_time } = body;
    const resource = Object.values(MOCK_RESOURCES).flat().find((r: any) => r.id === resource_id);
    const conflict = MOCK_BOOKINGS.some(
      (b: any) =>
        b.resource_id === resource_id &&
        b.status !== 'cancelled' &&
        b.status !== 'rejected' &&
        start_time < b.end_time &&
        end_time > b.start_time
    );
    if (conflict) throw Object.assign(new Error('Time slot conflicts with an existing booking'), { status: 409 });
    const booking = {
      id: 'b_' + Date.now(),
      resource_id,
      user_id: MOCK_USER.id,
      tenant_id: resource.tenant_id,
      start_time,
      end_time,
      status: 'pending',
      created_at: now,
      approved_by: null,
      approved_at: null,
      resource,
      user: MOCK_USER,
    };
    MOCK_BOOKINGS.unshift(booking);
    MOCK_ACTIVITY.unshift({
      id: 'a_' + Date.now(),
      tenant_id: resource.tenant_id,
      user_id: MOCK_USER.id,
      action: 'booking_created',
      target_type: 'booking',
      target_id: booking.id,
      metadata: { status: 'pending', resource_id },
      created_at: now,
      user: MOCK_USER,
    });
    return { booking };
  }
  if (pathname.match(/^\/bookings\/[^/]+$/) && method === 'PATCH') {
    const id = pathname.split('/').pop();
    const booking = MOCK_BOOKINGS.find((b: any) => b.id === id);
    if (!booking) throw Object.assign(new Error('Not found'), { status: 404 });
    booking.status = body.status;
    booking.approved_by = MOCK_USER.id;
    booking.approved_at = now;
    MOCK_ACTIVITY.unshift({
      id: 'a_' + Date.now(),
      tenant_id: booking.tenant_id,
      user_id: MOCK_USER.id,
      action: `booking_${body.status}`,
      target_type: 'booking',
      target_id: id,
      metadata: { status: body.status },
      created_at: now,
      user: MOCK_USER,
    });
    return { booking };
  }
  if (pathname.match(/^\/bookings\/[^/]+$/) && method === 'DELETE') {
    const id = pathname.split('/').pop();
    const b = MOCK_BOOKINGS.find((x: any) => x.id === id);
    if (b) b.status = 'cancelled';
    return { ok: true };
  }

  // Activity
  if (pathname === '/activity' && method === 'GET') {
    const tenantId = url.searchParams.get('tenant_id');
    const list = MOCK_ACTIVITY.filter((a: any) => a.tenant_id === tenantId);
    return { activity: list.slice(0, 50) };
  }

  throw Object.assign(new Error('Not implemented in demo mode'), { status: 501 });
}

/**
 * Convenience REST verb wrappers around {@link request}.
 */
export const api = {
  /** Issues an HTTP GET request. */
  get: (path: string) => request(path),
  /** Issues an HTTP POST request with a JSON-serialized body. */
  post: (path: string, body?: unknown) =>
    request(path, { method: 'POST', body: JSON.stringify(body) }),
  /** Issues an HTTP PUT request with a JSON-serialized body. */
  put: (path: string, body?: unknown) =>
    request(path, { method: 'PUT', body: JSON.stringify(body) }),
  /** Issues an HTTP PATCH request with a JSON-serialized body. */
  patch: (path: string, body?: unknown) =>
    request(path, { method: 'PATCH', body: JSON.stringify(body) }),
  /** Issues an HTTP DELETE request. */
  delete: (path: string) => request(path, { method: 'DELETE' }),
};
