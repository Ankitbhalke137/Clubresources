import bcrypt from 'bcryptjs';
import { sql } from './db.js';

/**
 * Idempotent demo seed. Safe to run repeatedly:
 *  - tenants / users / memberships / resources use "insert if missing"
 *  - bookings + activity are seeded once, guarded by a sentinel activity row
 *
 * Run with: npx tsx seed-data.ts
 */

const DAY = 24 * 60 * 60 * 1000;
const base = new Date();
base.setUTCHours(0, 0, 0, 0);

const at = (dayOffset: number, hour: number, minute = 0) => {
  const d = new Date(base.getTime() + dayOffset * DAY);
  d.setUTCHours(hour, minute, 0, 0);
  return d.toISOString();
};

// ----------------------------- users -----------------------------
const users = [
  { email: 'admin@campus.edu', name: 'Campus Admin', role: 'admin', password: 'admin123' },
  { email: 'member@campus.edu', name: 'Student Member', role: 'member', password: 'member123' },
  { email: 'lead@robotics.edu', name: 'Robotics Lead', role: 'lead', password: 'lead123' },
  { email: 'arjun@campus.edu', name: 'Arjun Mehta', role: 'lead', password: 'password123' },
  { email: 'priya@campus.edu', name: 'Priya Sharma', role: 'member', password: 'password123' },
  { email: 'neha@robotics.edu', name: 'Neha Iyer', role: 'member', password: 'password123' },
  { email: 'rohan@debate.edu', name: 'Rohan Verma', role: 'lead', password: 'password123' },
  { email: 'sara@debate.edu', name: 'Sara Khan', role: 'member', password: 'password123' },
];

const memberships: { email: string; slug: string; role: string }[] = [
  { email: 'admin@campus.edu', slug: 'main-campus', role: 'admin' },
  { email: 'member@campus.edu', slug: 'main-campus', role: 'member' },
  { email: 'priya@campus.edu', slug: 'main-campus', role: 'member' },
  { email: 'arjun@campus.edu', slug: 'main-campus', role: 'lead' },
  { email: 'lead@robotics.edu', slug: 'robotics-club', role: 'lead' },
  { email: 'neha@robotics.edu', slug: 'robotics-club', role: 'member' },
  { email: 'rohan@debate.edu', slug: 'debate-society', role: 'lead' },
  { email: 'sara@debate.edu', slug: 'debate-society', role: 'member' },
];

// --------------------------- resources ---------------------------
const resources: {
  slug: string;
  name: string;
  type: 'kit' | 'room' | 'event_space';
  description: string;
  capacity: number;
}[] = [
  // Main Campus
  { slug: 'main-campus', name: 'Conference Room A', type: 'room', description: 'Seats 12, projector + whiteboard', capacity: 12 },
  { slug: 'main-campus', name: 'Study Room 201', type: 'room', description: 'Quiet room for 6, natural light', capacity: 6 },
  { slug: 'main-campus', name: 'Mac Lab', type: 'kit', description: '10 MacBook Air + dongles', capacity: 10 },
  { slug: 'main-campus', name: 'Event Hall', type: 'event_space', description: 'Stage, mic, seats 80', capacity: 80 },
  { slug: 'main-campus', name: 'Portable Projector', type: 'kit', description: '1080p projector with HDMI + USB-C', capacity: 1 },
  // Robotics Club
  { slug: 'robotics-club', name: 'Arduino Starter Kit', type: 'kit', description: 'Microcontrollers, sensors, breadboard', capacity: 1 },
  { slug: 'robotics-club', name: '3D Printer Bay', type: 'kit', description: 'Prusa MK4 + filament spools', capacity: 2 },
  { slug: 'robotics-club', name: 'Soldering Station', type: 'kit', description: 'Temperature-controlled iron + fume extractor', capacity: 4 },
  { slug: 'robotics-club', name: 'Robotics Lab', type: 'room', description: 'Workbenches, power drops, test arena', capacity: 20 },
  // Debate Society
  { slug: 'debate-society', name: 'Event Hall', type: 'event_space', description: 'Stage, mic, seats 80', capacity: 80 },
  { slug: 'debate-society', name: 'Debate Chamber', type: 'room', description: 'Formal debate room, seats 16', capacity: 16 },
  { slug: 'debate-society', name: 'PA System', type: 'kit', description: 'Wireless mics + speakers for events', capacity: 1 },
];

// ---------------------------- bookings ---------------------------
type BookingSeed = {
  slug: string;
  resource: string;
  email: string;
  start: string;
  end: string;
  status: 'pending' | 'approved' | 'rejected' | 'cancelled';
  approver?: string;
};

const bookings: BookingSeed[] = [
  // Main Campus — upcoming
  { slug: 'main-campus', resource: 'Conference Room A', email: 'member@campus.edu', start: at(1, 9), end: at(1, 10), status: 'approved', approver: 'admin@campus.edu' },
  { slug: 'main-campus', resource: 'Conference Room A', email: 'priya@campus.edu', start: at(3, 14), end: at(3, 15, 30), status: 'pending' },
  { slug: 'main-campus', resource: 'Study Room 201', email: 'member@campus.edu', start: at(1, 13), end: at(1, 14), status: 'pending' },
  { slug: 'main-campus', resource: 'Mac Lab', email: 'priya@campus.edu', start: at(2, 10), end: at(2, 12), status: 'approved', approver: 'arjun@campus.edu' },
  { slug: 'main-campus', resource: 'Event Hall', email: 'arjun@campus.edu', start: at(5, 17), end: at(5, 20), status: 'approved', approver: 'admin@campus.edu' },
  { slug: 'main-campus', resource: 'Portable Projector', email: 'member@campus.edu', start: at(2, 10), end: at(2, 12), status: 'approved', approver: 'admin@campus.edu' },
  // Main Campus — past
  { slug: 'main-campus', resource: 'Conference Room A', email: 'member@campus.edu', start: at(-2, 11), end: at(-2, 12), status: 'approved', approver: 'admin@campus.edu' },
  { slug: 'main-campus', resource: 'Mac Lab', email: 'priya@campus.edu', start: at(-1, 15), end: at(-1, 16), status: 'rejected', approver: 'arjun@campus.edu' },
  { slug: 'main-campus', resource: 'Study Room 201', email: 'member@campus.edu', start: at(-3, 9), end: at(-3, 10), status: 'cancelled' },
  // Robotics Club
  { slug: 'robotics-club', resource: 'Arduino Starter Kit', email: 'neha@robotics.edu', start: at(1, 10), end: at(1, 11), status: 'approved', approver: 'lead@robotics.edu' },
  { slug: 'robotics-club', resource: '3D Printer Bay', email: 'neha@robotics.edu', start: at(2, 9), end: at(2, 11), status: 'pending' },
  { slug: 'robotics-club', resource: 'Soldering Station', email: 'lead@robotics.edu', start: at(3, 14), end: at(3, 16), status: 'approved', approver: 'lead@robotics.edu' },
  { slug: 'robotics-club', resource: 'Robotics Lab', email: 'neha@robotics.edu', start: at(4, 16), end: at(4, 18), status: 'pending' },
  { slug: 'robotics-club', resource: 'Arduino Starter Kit', email: 'lead@robotics.edu', start: at(-2, 13), end: at(-2, 14), status: 'approved', approver: 'lead@robotics.edu' },
  // Debate Society
  { slug: 'debate-society', resource: 'Debate Chamber', email: 'sara@debate.edu', start: at(1, 12), end: at(1, 13), status: 'pending' },
  { slug: 'debate-society', resource: 'Event Hall', email: 'rohan@debate.edu', start: at(2, 18), end: at(2, 20), status: 'approved', approver: 'rohan@debate.edu' },
  { slug: 'debate-society', resource: 'PA System', email: 'sara@debate.edu', start: at(2, 18), end: at(2, 20), status: 'approved', approver: 'rohan@debate.edu' },
  { slug: 'debate-society', resource: 'Event Hall', email: 'sara@debate.edu', start: at(-4, 17), end: at(-4, 19), status: 'approved', approver: 'rohan@debate.edu' },
];

const snapshot = async () => {
  const [{ c: bookingCount }] = await sql`SELECT count(*)::int AS c FROM bookings`;
  const [{ c: resourceCount }] = await sql`SELECT count(*)::int AS c FROM resources`;
  const [{ c: userCount }] = await sql`SELECT count(*)::int AS c FROM users`;
  const [{ c: activityCount }] = await sql`SELECT count(*)::int AS c FROM activity_logs`;
  return { users: userCount, resources: resourceCount, bookings: bookingCount, activity: activityCount };
};

const before = await snapshot();

// 1) Users (create if missing, never overwrite existing passwords)
for (const u of users) {
  const existing = await sql`SELECT id FROM users WHERE email=${u.email}`;
  if (existing.length) continue;
  const passwordHash = await bcrypt.hash(u.password, 12);
  await sql`
    INSERT INTO users (email, password_hash, name, role)
    VALUES (${u.email}, ${passwordHash}, ${u.name}, ${u.role})
  `;
  console.log('user created:', u.email);
}

// 2) Memberships
for (const m of memberships) {
  await sql`
    INSERT INTO memberships (user_id, tenant_id, role)
    SELECT u.id, t.id, ${m.role}
    FROM users u, tenants t
    WHERE u.email = ${m.email} AND t.slug = ${m.slug}
    ON CONFLICT (user_id, tenant_id) DO UPDATE SET role = EXCLUDED.role
  `;
}

// 3) Resources
for (const r of resources) {
  await sql`
    INSERT INTO resources (tenant_id, name, type, description, capacity)
    SELECT t.id, ${r.name}, ${r.type}, ${r.description}, ${r.capacity}
    FROM tenants t
    WHERE t.slug = ${r.slug}
      AND NOT EXISTS (
        SELECT 1 FROM resources x
        WHERE x.tenant_id = t.id AND x.name = ${r.name}
      )
  `;
}

// 4) Bookings + activity (once)
const sentinel = await sql`SELECT 1 FROM activity_logs WHERE action='seed_applied' LIMIT 1`;
if (sentinel.length === 0) {
  for (const b of bookings) {
    const [res] = await sql`
      SELECT r.id AS resource_id, r.tenant_id
      FROM resources r
      JOIN tenants t ON t.id = r.tenant_id
      WHERE t.slug=${b.slug} AND r.name=${b.resource}
      LIMIT 1
    `;
    const [u] = await sql`SELECT id FROM users WHERE email=${b.email}`;
    if (!res || !u) {
      console.warn('skipping booking, missing resource/user:', b.slug, b.resource, b.email);
      continue;
    }

    const [approver] = b.approver
      ? await sql`SELECT id FROM users WHERE email=${b.approver}`
      : [null];

    const [created] = await sql`
      INSERT INTO bookings (resource_id, user_id, tenant_id, start_time, end_time, status, approved_by, approved_at)
      VALUES (
        ${res.resource_id}::uuid,
        ${u.id}::uuid,
        ${res.tenant_id}::uuid,
        ${b.start},
        ${b.end},
        ${b.status},
        ${approver ? approver.id : null}::uuid,
        ${b.status === 'approved' || b.status === 'rejected' ? b.start : null}
      )
      RETURNING id
    `;

    await sql`
      INSERT INTO activity_logs (tenant_id, user_id, action, target_type, target_id, metadata)
      VALUES (
        ${res.tenant_id}::uuid,
        ${u.id}::uuid,
        'booking_created',
        'booking',
        ${created.id}::uuid,
        ${JSON.stringify({ status: b.status, resource: b.resource, seed: true })}
      )
    `;

    if (b.status === 'approved' || b.status === 'rejected') {
      await sql`
        INSERT INTO activity_logs (tenant_id, user_id, action, target_type, target_id, metadata)
        VALUES (
          ${res.tenant_id}::uuid,
          ${approver ? approver.id : u.id}::uuid,
          ${'booking_' + b.status},
          'booking',
          ${created.id}::uuid,
          ${JSON.stringify({ status: b.status, resource: b.resource, seed: true })}
        )
      `;
    }
  }

  const [admin] = await sql`SELECT id FROM users WHERE email='admin@campus.edu'`;
  const [tenant] = await sql`SELECT id FROM tenants WHERE slug='main-campus'`;
  await sql`
    INSERT INTO activity_logs (tenant_id, user_id, action, target_type, target_id, metadata)
    VALUES (
      ${tenant.id}::uuid,
      ${admin.id}::uuid,
      'seed_applied',
      'seed',
      '00000000-0000-0000-0000-000000000001'::uuid,
      ${JSON.stringify({ version: 1 })}
    )
  `;
  console.log('bookings + activity seeded');
} else {
  console.log('bookings already seeded — skipping');
}

const after = await snapshot();
console.log('\nBefore:', before);
console.log('After: ', after);
console.log('\nLogin credentials:');
console.log('  admin@campus.edu   / admin123');
console.log('  lead@robotics.edu  / lead123');
console.log('  member@campus.edu  / member123');
console.log('  (others use password123)');
