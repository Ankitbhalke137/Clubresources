import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { secureHeaders } from 'hono/secure-headers';
import { bodyLimit } from 'hono/body-limit';
import { HTTPException } from 'hono/http-exception';
import { z } from 'zod';
import { sql } from './db.js';
import {
  hashPassword,
  comparePassword,
  signToken,
  verifyToken,
  getTokenFromHeader,
} from './auth.js';
import { sendPush } from './push.js';

type AuthVariables = {
  user: {
    userId: string;
    email: string;
    role: 'admin' | 'lead' | 'member';
  };
};

const app = new Hono<{ Variables: AuthVariables }>();

// ---------- global middleware ----------
app.use('*', secureHeaders());
app.use('*', cors({ origin: '*', allowHeaders: ['Content-Type', 'Authorization'], maxAge: 86400 }));
app.use(
  '*',
  bodyLimit({
    maxSize: 100 * 1024,
    onError: (c) => c.json({ error: 'Payload too large' }, 413),
  })
);

app.onError((err, c) => {
  if (err instanceof HTTPException) {
    return c.json({ error: err.message }, err.status);
  }
  if (err instanceof z.ZodError) {
    return c.json({ error: err.issues[0]?.message ?? 'Invalid request' }, 400);
  }
  console.error('Unhandled error:', err);
  return c.json({ error: 'Internal server error' }, 500);
});

// ---------- helpers ----------
const uuidSchema = z.string().uuid();
const emailSchema = z.string().email().max(254).transform((v) => v.trim().toLowerCase());
const passwordSchema = z.string().min(8).max(128);
const bookingStatuses = ['pending', 'approved', 'rejected', 'cancelled'] as const;

const isUuid = (value: string) => uuidSchema.safeParse(value).success;

const registerSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  name: z.string().trim().min(1).max(100),
});

const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(128),
});

const bookingSchema = z
  .object({
    resource_id: uuidSchema,
    start_time: z.string().datetime(),
    end_time: z.string().datetime(),
  })
  .refine((v) => new Date(v.start_time) < new Date(v.end_time), {
    message: 'end_time must be after start_time',
    path: ['end_time'],
  });

const createResourceSchema = z.object({
  tenant_id: uuidSchema,
  name: z.string().trim().min(1).max(120),
  type: z.enum(['kit', 'room', 'event_space']),
  description: z.string().max(1000).optional(),
  capacity: z.coerce.number().int().positive().max(100000).optional(),
});

// Simple in-memory brute-force protection for auth endpoints. This is
// per-instance (serverless), but still blocks rapid credential stuffing.
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function allowRequest(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  if (rateBuckets.size > 10_000) {
    for (const [k, v] of rateBuckets) if (v.resetAt <= now) rateBuckets.delete(k);
  }
  const bucket = rateBuckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (bucket.count >= limit) return false;
  bucket.count += 1;
  return true;
}

function clientIp(c: { req: { header: (name: string) => string | undefined } }): string {
  const forwarded = c.req.header('x-forwarded-for') ?? c.req.header('x-real-ip') ?? 'unknown';
  return forwarded.split(',')[0].trim();
}

function assertAuthRateLimit(c: Parameters<typeof clientIp>[0]) {
  if (!allowRequest(`auth:${clientIp(c)}`, 10, 15 * 60 * 1000)) {
    throw new HTTPException(429, { message: 'Too many attempts. Please try again later.' });
  }
}

// ---------- auth ----------
app.post('/auth/register', async (c) => {
  assertAuthRateLimit(c);
  const { email, password, name } = registerSchema.parse(await c.req.json());

  const existing = await sql`SELECT id FROM users WHERE email=${email}`;
  if (existing.length > 0) {
    throw new HTTPException(409, { message: 'Email already registered' });
  }

  const passwordHash = await hashPassword(password);
  const [user] = await sql`
    INSERT INTO users (email, password_hash, name, role)
    VALUES (${email}, ${passwordHash}, ${name}, 'member')
    RETURNING id, email, name, role
  `;

  const token = signToken({ userId: user.id, email: user.email, role: user.role });
  return c.json({ token, user: { id: user.id, email: user.email, name: user.name, role: user.role } });
});

app.post('/auth/login', async (c) => {
  assertAuthRateLimit(c);
  const { email, password } = loginSchema.parse(await c.req.json());

  const [user] = await sql`SELECT * FROM users WHERE email=${email}`;
  if (!user) throw new HTTPException(401, { message: 'Invalid credentials' });

  const ok = await comparePassword(password, user.password_hash);
  if (!ok) throw new HTTPException(401, { message: 'Invalid credentials' });

  const token = signToken({ userId: user.id, email: user.email, role: user.role });
  return c.json({
    token,
    user: { id: user.id, email: user.email, name: user.name, role: user.role },
  });
});

// ---------- middleware: auth ----------
const tokenPayloadSchema = z.object({
  userId: uuidSchema,
  email: z.string(),
  role: z.enum(['admin', 'lead', 'member']),
});

const authMiddleware = async (c: any, next: any) => {
  const token = getTokenFromHeader(c.req.header('Authorization'));
  if (!token) throw new HTTPException(401, { message: 'Missing token' });

  let payload: unknown;
  try {
    payload = verifyToken(token);
  } catch {
    throw new HTTPException(401, { message: 'Invalid or expired token' });
  }

  const parsed = tokenPayloadSchema.safeParse(payload);
  if (!parsed.success) throw new HTTPException(401, { message: 'Invalid token payload' });

  c.set('user', parsed.data);
  await next();
};

// ---------- tenants & memberships ----------
app.get('/tenants', authMiddleware, async (c) => {
  const { userId } = c.get('user');
  const rows = await sql`
    SELECT t.id, t.name, t.slug, t.created_at, m.role as membership_role
    FROM tenants t
    JOIN memberships m ON m.tenant_id = t.id
    WHERE m.user_id = ${userId}
    ORDER BY t.name
  `;
  return c.json({ tenants: rows });
});

app.get('/memberships', authMiddleware, async (c) => {
  const { userId } = c.get('user');
  const rows = await sql`
    SELECT m.id, m.user_id, m.tenant_id, m.role as membership_role, m.created_at,
           t.id as tenant_id, t.name as tenant_name, t.slug as tenant_slug, t.created_at as tenant_created_at
    FROM memberships m
    JOIN tenants t ON t.id = m.tenant_id
    WHERE m.user_id = ${userId}
  `;
  const memberships = rows.map((r: any) => ({
    id: r.id,
    user_id: r.user_id,
    tenant_id: r.tenant_id,
    role: r.membership_role,
    created_at: r.created_at,
    tenant: {
      id: r.tenant_id,
      name: r.tenant_name,
      slug: r.tenant_slug,
      created_at: r.tenant_created_at,
    },
  }));
  return c.json({ memberships });
});

// ---------- resources ----------
app.get('/resources', authMiddleware, async (c) => {
  const { userId } = c.get('user');
  const tenantId = c.req.query('tenant_id');
  if (tenantId && !isUuid(tenantId)) throw new HTTPException(400, { message: 'Invalid tenant_id' });

  const params: unknown[] = [userId];
  let where = `r.tenant_id IN (SELECT tenant_id FROM memberships WHERE user_id = $1) AND r.is_active = TRUE`;
  if (tenantId) {
    params.push(tenantId);
    where += ` AND r.tenant_id = $2::uuid`;
  }

  const rows = await sql.query(
    `SELECT r.* FROM resources r WHERE ${where} ORDER BY r.name`,
    params
  );
  return c.json({ resources: rows });
});

app.get('/resources/:id', authMiddleware, async (c) => {
  const { userId } = c.get('user');
  const { id } = c.req.param();
  if (!isUuid(id)) throw new HTTPException(400, { message: 'Invalid resource id' });

  const [resource] = await sql`SELECT * FROM resources WHERE id=${id}::uuid`;
  if (!resource) throw new HTTPException(404, { message: 'Resource not found' });

  const [membership] = await sql`
    SELECT 1 AS ok FROM memberships
    WHERE user_id=${userId} AND tenant_id=${resource.tenant_id}
    LIMIT 1
  `;
  if (!membership) throw new HTTPException(403, { message: 'Not a member of this tenant' });

  return c.json({ resource });
});

app.post('/resources', authMiddleware, async (c) => {
  const { userId } = c.get('user');
  const { tenant_id, name, type, description, capacity } = createResourceSchema.parse(
    await c.req.json()
  );

  const [membership] = await sql`
    SELECT role FROM memberships WHERE user_id=${userId} AND tenant_id=${tenant_id}
  `;
  if (!membership || (membership.role !== 'admin' && membership.role !== 'lead')) {
    throw new HTTPException(403, { message: 'Admins and leads of this tenant only' });
  }

  const [resource] = await sql`
    INSERT INTO resources (tenant_id, name, type, description, capacity)
    VALUES (${tenant_id}, ${name}, ${type}, ${description ?? null}, ${capacity ?? null})
    RETURNING *
  `;
  return c.json({ resource }, 201);
});

// ---------- bookings ----------
app.get('/bookings', authMiddleware, async (c) => {
  const { userId } = c.get('user');
  const tenantId = c.req.query('tenant_id');
  const status = c.req.query('status');

  if (tenantId && !isUuid(tenantId)) throw new HTTPException(400, { message: 'Invalid tenant_id' });
  if (status && !bookingStatuses.includes(status as (typeof bookingStatuses)[number])) {
    throw new HTTPException(400, { message: 'Invalid status' });
  }

  // Visibility is decided per tenant, not by the global JWT role: a user sees
  // their own bookings everywhere, plus every booking in tenants where they
  // are an admin or lead. This prevents a global "lead"/"admin" role from
  // exposing other members' bookings in tenants where they are only a member.
  const params: unknown[] = [userId];
  const conds: string[] = [
    `b.tenant_id IN (SELECT tenant_id FROM memberships WHERE user_id = $1)`,
    `(
       b.user_id = $1
       OR EXISTS (
         SELECT 1 FROM memberships m
         WHERE m.user_id = $1
           AND m.tenant_id = b.tenant_id
           AND m.role IN ('admin', 'lead')
       )
     )`,
  ];
  if (tenantId) {
    params.push(tenantId);
    conds.push(`b.tenant_id = $${params.length}::uuid`);
  }
  if (status) {
    params.push(status);
    conds.push(`b.status = $${params.length}`);
  }

  const rows = await sql.query(
    `SELECT b.*, r.name as resource_name, r.type as resource_type,
            u.name as user_name, u.email as user_email
     FROM bookings b
     JOIN resources r ON r.id = b.resource_id
     JOIN users u ON u.id = b.user_id
     WHERE ${conds.join(' AND ')}
     ORDER BY b.start_time DESC`,
    params
  );
  return c.json({ bookings: rows });
});

app.post('/bookings', authMiddleware, async (c) => {
  const { userId } = c.get('user');
  const { resource_id, start_time, end_time } = bookingSchema.parse(await c.req.json());

  const [resource] = await sql`SELECT * FROM resources WHERE id=${resource_id}::uuid`;
  if (!resource || !resource.is_active) {
    throw new HTTPException(404, { message: 'Resource not found' });
  }

  const tenantId = resource.tenant_id;

  const [membership] = await sql`
    SELECT role FROM memberships WHERE user_id=${userId} AND tenant_id=${tenantId}
  `;
  if (!membership) throw new HTTPException(403, { message: 'Not a member of this tenant' });

  // Conflict check: any overlapping booking (pending or approved)
  const conflicts = await sql`
    SELECT id FROM bookings
    WHERE resource_id = ${resource_id}::uuid
      AND status IN ('pending', 'approved')
      AND start_time < ${end_time}
      AND end_time > ${start_time}
  `;
  if (conflicts.length > 0) {
    throw new HTTPException(409, { message: 'Time slot conflicts with an existing booking' });
  }

  const isLeadOrAdmin = membership.role === 'admin' || membership.role === 'lead';
  const status = isLeadOrAdmin ? 'approved' : 'pending';

  const [booking] = await sql`
    INSERT INTO bookings (resource_id, user_id, tenant_id, start_time, end_time, status)
    VALUES (${resource_id}::uuid, ${userId}::uuid, ${tenantId}::uuid, ${start_time}, ${end_time}, ${status})
    RETURNING *
  `;

  await sql`
    INSERT INTO activity_logs (tenant_id, user_id, action, target_type, target_id, metadata)
    VALUES (${tenantId}::uuid, ${userId}::uuid, 'booking_created', 'booking', ${booking.id}::uuid, ${JSON.stringify({ status, resource_id })})
  `;

  // Notify tenant admins/leads about the new request.
  try {
    const admins = await sql`
      SELECT DISTINCT pt.token
      FROM push_tokens pt
      JOIN memberships m ON m.user_id = pt.user_id
      WHERE m.tenant_id = ${tenantId}::uuid
        AND m.role IN ('admin', 'lead')
        AND pt.user_id <> ${userId}::uuid
    `;
    await sendPush(
      admins.map((r: any) => ({
        to: r.token,
        title: 'New booking request',
        body: `${resource.name} · ${new Date(start_time).toLocaleString()}`,
        data: { url: '/bookings' },
      }))
    );
  } catch {
    // Push is best-effort.
  }

  return c.json({ booking }, 201);
});

app.patch('/bookings/:id', authMiddleware, async (c) => {
  const { userId } = c.get('user');
  const { id } = c.req.param();
  if (!isUuid(id)) throw new HTTPException(400, { message: 'Invalid booking id' });

  const { status } = z.object({ status: z.enum(['approved', 'rejected']) }).parse(
    await c.req.json()
  );

  const [booking] = await sql`SELECT * FROM bookings WHERE id=${id}::uuid`;
  if (!booking) throw new HTTPException(404, { message: 'Booking not found' });
  if (booking.status === 'cancelled') {
    throw new HTTPException(409, { message: 'Booking was already cancelled' });
  }

  const [membership] = await sql`
    SELECT role FROM memberships WHERE user_id=${userId} AND tenant_id=${booking.tenant_id}
  `;
  const isLeadOrAdmin = membership && (membership.role === 'admin' || membership.role === 'lead');
  if (!isLeadOrAdmin) throw new HTTPException(403, { message: 'Not authorized' });

  const [updated] = await sql.query(
    `UPDATE bookings
     SET status = $1, approved_by = $2::uuid, approved_at = NOW()
     WHERE id = $3::uuid
     RETURNING *`,
    [status, userId, id]
  );

  await sql.query(
    `INSERT INTO activity_logs (tenant_id, user_id, action, target_type, target_id, metadata)
     VALUES ($1::uuid, $2::uuid, $3, 'booking', $4::uuid, $5::jsonb)`,
    [booking.tenant_id, userId, `booking_${status}`, id, JSON.stringify({ status })]
  );

  // Notify the booking owner about the decision.
  try {
    const ownerTokens = await sql`SELECT token FROM push_tokens WHERE user_id=${booking.user_id}::uuid`;
    await sendPush(
      ownerTokens.map((r: any) => ({
        to: r.token,
        title: `Booking ${status}`,
        body: `Your booking request was ${status}.`,
        data: { url: '/bookings' },
      }))
    );
  } catch {
    // Push is best-effort.
  }

  return c.json({ booking: updated });
});

app.delete('/bookings/:id', authMiddleware, async (c) => {
  const { userId } = c.get('user');
  const { id } = c.req.param();
  if (!isUuid(id)) throw new HTTPException(400, { message: 'Invalid booking id' });

  const [booking] = await sql`SELECT * FROM bookings WHERE id=${id}::uuid`;
  if (!booking) throw new HTTPException(404, { message: 'Booking not found' });

  if (booking.user_id !== userId) {
    const [membership] = await sql`
      SELECT role FROM memberships WHERE user_id=${userId} AND tenant_id=${booking.tenant_id}
    `;
    const isLeadOrAdmin = membership && (membership.role === 'admin' || membership.role === 'lead');
    if (!isLeadOrAdmin) throw new HTTPException(403, { message: 'Not your booking' });
  }

  await sql`UPDATE bookings SET status='cancelled' WHERE id=${id}::uuid`;
  return c.json({ ok: true });
});

// ---------- activity ----------
app.get('/activity', authMiddleware, async (c) => {
  const { userId } = c.get('user');
  const tenantId = c.req.query('tenant_id');
  if (tenantId && !isUuid(tenantId)) throw new HTTPException(400, { message: 'Invalid tenant_id' });

  const params: unknown[] = [userId];
  const conds: string[] = [
    `al.tenant_id IN (SELECT tenant_id FROM memberships WHERE user_id = $1)`,
    // Internal bookkeeping rows (e.g. seed sentinel) are never shown in the feed.
    `al.target_type <> 'seed'`,
  ];
  if (tenantId) {
    params.push(tenantId);
    conds.push(`al.tenant_id = $${params.length}::uuid`);
  }

  const rows = await sql.query(
    `SELECT al.*, u.name as user_name, u.email as user_email
     FROM activity_logs al
     JOIN users u ON u.id = al.user_id
     WHERE ${conds.join(' AND ')}
     ORDER BY al.created_at DESC LIMIT 50`,
    params
  );
  return c.json({ activity: rows });
});

// ---------- push notifications ----------
app.post('/push/register', authMiddleware, async (c) => {
  const { userId } = c.get('user');
  const { token, platform } = z
    .object({
      token: z.string().min(1).max(200).regex(/^Expo(nent)?PushToken\[.+\]$/),
      platform: z.enum(['android', 'ios', 'web']).optional(),
    })
    .parse(await c.req.json());

  await sql`
    INSERT INTO push_tokens (user_id, token, platform)
    VALUES (${userId}::uuid, ${token}, ${platform ?? null})
    ON CONFLICT (token) DO UPDATE
      SET user_id = ${userId}::uuid, platform = ${platform ?? null}
  `;

  return c.json({ ok: true });
});

app.post('/push/broadcast', authMiddleware, async (c) => {
  const { role } = c.get('user');
  if (role !== 'admin') throw new HTTPException(403, { message: 'Admins only' });

  const { title, body: message } = z
    .object({
      title: z.string().trim().min(1).max(100),
      body: z.string().trim().min(1).max(500),
    })
    .parse(await c.req.json());

  const rows = await sql`SELECT token FROM push_tokens`;
  const sent = await sendPush(
    rows.map((r: any) => ({ to: r.token, title, body: message, data: { url: '/' } }))
  );

  return c.json({ ok: true, sent });
});

// ---------- me ----------
app.get('/me', authMiddleware, async (c) => {
  const { userId } = c.get('user');
  const [user] = await sql`SELECT id, email, name, role FROM users WHERE id=${userId}::uuid`;
  if (!user) throw new HTTPException(404, { message: 'User not found' });
  return c.json({ user });
});

export default app;
