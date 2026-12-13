import { Hono } from 'hono';
import { cors } from 'hono/cors';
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
    role: string;
  };
};

const app = new Hono<{ Variables: AuthVariables }>();

// CORS — tighten origin in production
app.use('*', cors({ origin: '*', credentials: true }));

// ---------- helpers ----------
const requireEnv = () => {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL missing');
};

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  name: z.string().min(1),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const bookingSchema = z.object({
  resource_id: z.string().uuid(),
  start_time: z.string().datetime(),
  end_time: z.string().datetime(),
});

// ---------- auth ----------
app.post('/auth/register', async (c) => {
  const body = await c.req.json();
  const { email, password, name } = registerSchema.parse(body);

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
  const body = await c.req.json();
  const { email, password } = loginSchema.parse(body);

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
const authMiddleware = async (c: any, next: any) => {
  const token = getTokenFromHeader(c.req.header('Authorization'));
  if (!token) throw new HTTPException(401, { message: 'Missing token' });

  let payload: any;
  try {
    payload = verifyToken(token);
  } catch {
    throw new HTTPException(401, { message: 'Invalid or expired token' });
  }

  c.set('user', payload);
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
  const tenantId = c.req.query('tenant_id');
  const rows = await sql`
    SELECT * FROM resources
    ${tenantId ? sql`WHERE tenant_id = ${tenantId}` : sql``}
    AND is_active = TRUE
    ORDER BY name
  `;
  return c.json({ resources: rows });
});

app.get('/resources/:id', authMiddleware, async (c) => {
  const { id } = c.req.param();
  const [resource] = await sql`SELECT * FROM resources WHERE id=${id}`;
  if (!resource) throw new HTTPException(404, { message: 'Resource not found' });
  return c.json({ resource });
});

app.post('/resources', authMiddleware, async (c) => {
  const { role } = c.get('user');
  if (role !== 'admin' && role !== 'lead') {
    throw new HTTPException(403, { message: 'Admins and leads only' });
  }
  const body = await c.req.json();
  const schema = z.object({
    tenant_id: z.string().uuid(),
    name: z.string().min(1),
    type: z.enum(['kit', 'room', 'event_space']),
    description: z.string().optional(),
    capacity: z.coerce.number().optional(),
  });
  const { tenant_id, name, type, description, capacity } = schema.parse(body);
  const [resource] = await sql`
    INSERT INTO resources (tenant_id, name, type, description, capacity)
    VALUES (${tenant_id}, ${name}, ${type}, ${description}, ${capacity ?? null})
    RETURNING *
  `;
  return c.json({ resource }, 201);
});

// ---------- bookings ----------
app.get('/bookings', authMiddleware, async (c) => {
  const { userId, role } = c.get('user');
  const tenantId = c.req.query('tenant_id');
  const status = c.req.query('status');

  // members see only their own bookings; admins & leads see all for their tenant
  const conds: string[] = [];
  if (role === 'member') {
    conds.push(`b.user_id = '${userId}'`);
  }
  if (tenantId) {
    conds.push(`b.tenant_id = '${tenantId}'`);
  }
  if (status) {
    conds.push(`b.status = '${status}'`);
  }
  const where = conds.length ? `WHERE ${conds.join(' AND ')}` : '';

  const rows = await sql.query(
    `SELECT b.*, r.name as resource_name, r.type as resource_type,
            u.name as user_name, u.email as user_email
     FROM bookings b
     JOIN resources r ON r.id = b.resource_id
     JOIN users u ON u.id = b.user_id
     ${where}
     ORDER BY b.start_time DESC`
  );
  return c.json({ bookings: rows });
});

app.post('/bookings', authMiddleware, async (c) => {
  const { userId, role } = c.get('user');
  const body = await c.req.json();
  const { resource_id, start_time, end_time } = bookingSchema.parse(body);

  // Fetch resource + tenant
  const [resource] = await sql`SELECT * FROM resources WHERE id=${resource_id}`;
  if (!resource) throw new HTTPException(404, { message: 'Resource not found' });

  const tenantId = resource.tenant_id;

  // Conflict check: any overlapping booking (pending or approved)
  const conflicts = await sql`
    SELECT id FROM bookings
    WHERE resource_id = ${resource_id}
      AND status IN ('pending', 'approved')
      AND start_time < ${end_time}
      AND end_time > ${start_time}
  `;
  if (conflicts.length > 0) {
    throw new HTTPException(409, { message: 'Time slot conflicts with an existing booking' });
  }

  // Auto-approve for admins/leads on their own tenant? Keep pending for members.
  const [membership] = await sql`
    SELECT role FROM memberships WHERE user_id=${userId} AND tenant_id=${tenantId}
  `;
  const isLeadOrAdmin = membership && (membership.role === 'admin' || membership.role === 'lead');
  const status = isLeadOrAdmin ? 'approved' : 'pending';

  const [booking] = await sql`
    INSERT INTO bookings (resource_id, user_id, tenant_id, start_time, end_time, status)
    VALUES (${resource_id}, ${userId}, ${tenantId}, ${start_time}, ${end_time}, ${status})
    RETURNING *
  `;

  // Activity log
  await sql`
    INSERT INTO activity_logs (tenant_id, user_id, action, target_type, target_id, metadata)
    VALUES (${tenantId}, ${userId}, 'booking_created', 'booking', ${booking.id}, ${JSON.stringify({ status, resource_id })})
  `;

  // Notify tenant admins/leads about the new request.
  try {
    const admins = await sql`
      SELECT DISTINCT pt.token
      FROM push_tokens pt
      JOIN memberships m ON m.user_id = pt.user_id
      WHERE m.tenant_id = ${tenantId}
        AND m.role IN ('admin', 'lead')
        AND pt.user_id <> ${userId}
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
  const { userId, role } = c.get('user');
  const { id } = c.req.param();
  const body = await c.req.json();
  const schema = z.object({
    status: z.enum(['approved', 'rejected']),
  });
  const { status } = schema.parse(body);

  const [booking] = await sql`SELECT * FROM bookings WHERE id=${id}`;
  if (!booking) throw new HTTPException(404, { message: 'Booking not found' });

  // Authorization: admin/lead of the tenant, or owner cancelling
  const [membership] = await sql`
    SELECT role FROM memberships WHERE user_id=${userId} AND tenant_id=${booking.tenant_id}
  `;
  const isLeadOrAdmin = membership && (membership.role === 'admin' || membership.role === 'lead');
  if (!isLeadOrAdmin) throw new HTTPException(403, { message: 'Not authorized' });

  const [updated] = await sql.query(
    `UPDATE bookings
     SET status = $1, approved_by = $2, approved_at = NOW()
     WHERE id = $3::uuid
     RETURNING *`,
    [status, userId, id]
  );

  await sql.query(
    `INSERT INTO activity_logs (tenant_id, user_id, action, target_type, target_id, metadata)
     VALUES ($1, $2, $3, $4, $5::uuid, $6::jsonb)`,
    [booking.tenant_id, userId, `booking_${status}`, 'booking', id, JSON.stringify({ status })]
  );

  // Notify the booking owner about the decision.
  try {
    const ownerTokens = await sql`SELECT token FROM push_tokens WHERE user_id = ${booking.user_id}`;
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

  const [booking] = await sql`SELECT * FROM bookings WHERE id=${id}::uuid`;
  if (!booking) throw new HTTPException(404, { message: 'Booking not found' });
  if (booking.user_id !== userId) throw new HTTPException(403, { message: 'Not your booking' });

  await sql`UPDATE bookings SET status='cancelled' WHERE id=${id}::uuid`;
  return c.json({ ok: true });
});

// ---------- activity ----------
app.get('/activity', authMiddleware, async (c) => {
  const { userId, role } = c.get('user');
  const tenantId = c.req.query('tenant_id');

  const conds: string[] = [];
  if (role !== 'admin') {
    conds.push(`al.tenant_id IN (SELECT tenant_id FROM memberships WHERE user_id='${userId}')`);
  }
  if (tenantId) {
    conds.push(`al.tenant_id = '${tenantId}'`);
  }
  const where = conds.length ? ` WHERE ${conds.join(' AND ')}` : '';

  const rows = await sql.query(
    `SELECT al.*, u.name as user_name, u.email as user_email
     FROM activity_logs al
     JOIN users u ON u.id = al.user_id${where}
     ORDER BY al.created_at DESC LIMIT 50`
  );
  return c.json({ activity: rows });
});

// ---------- push notifications ----------
app.post('/push/register', authMiddleware, async (c) => {
  const { userId } = c.get('user');
  const body = await c.req.json();
  const { token, platform } = z
    .object({ token: z.string().min(1), platform: z.string().optional() })
    .parse(body);

  await sql`
    INSERT INTO push_tokens (user_id, token, platform)
    VALUES (${userId}, ${token}, ${platform ?? null})
    ON CONFLICT (token) DO UPDATE
      SET user_id = ${userId}, platform = ${platform ?? null}
  `;

  return c.json({ ok: true });
});

app.post('/push/broadcast', authMiddleware, async (c) => {
  const { role } = c.get('user');
  if (role !== 'admin') throw new HTTPException(403, { message: 'Admins only' });

  const body = await c.req.json();
  const { title, body: message } = z
    .object({ title: z.string().min(1), body: z.string().min(1) })
    .parse(body);

  const rows = await sql`SELECT token FROM push_tokens`;
  const sent = await sendPush(
    rows.map((r: any) => ({ to: r.token, title, body: message, data: { url: '/' } }))
  );

  return c.json({ ok: true, sent });
});

// ---------- me ----------
app.get('/me', authMiddleware, async (c) => {
  const { userId } = c.get('user');
  const [user] = await sql`SELECT id, email, name, role FROM users WHERE id=${userId}`;
  if (!user) throw new HTTPException(404, { message: 'User not found' });
  return c.json({ user });
});

export default app;
