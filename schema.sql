-- Multi-Tenant Campus / Club Resource & Booking Portal
-- Run this in your Neon SQL editor

-- Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Tenants (campuses / clubs)
CREATE TABLE tenants (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Users
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('admin','lead','member')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Memberships (user <-> tenant with role)
CREATE TABLE memberships (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('admin','lead','member')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (user_id, tenant_id)
);

-- Resources (kits, rooms, event spaces)
CREATE TABLE resources (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('kit','room','event_space')),
  description TEXT,
  image_url TEXT,
  capacity INTEGER,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Bookings
CREATE TABLE bookings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  resource_id UUID NOT NULL REFERENCES resources(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','cancelled')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  approved_by UUID REFERENCES users(id),
  approved_at TIMESTAMPTZ,
  CONSTRAINT valid_times CHECK (end_time > start_time)
);

-- Indexes for conflict checks & lookups
CREATE INDEX idx_bookings_resource_time ON bookings(resource_id, start_time, end_time);
CREATE INDEX idx_bookings_user ON bookings(user_id);
CREATE INDEX idx_bookings_tenant_status ON bookings(tenant_id, status);
CREATE INDEX idx_resources_tenant ON resources(tenant_id);
CREATE INDEX idx_memberships_user ON memberships(user_id);
CREATE INDEX idx_memberships_tenant ON memberships(tenant_id);

-- Activity log
CREATE TABLE activity_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id UUID NOT NULL,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_activity_tenant ON activity_logs(tenant_id, created_at DESC);

-- Push notification tokens (Expo push tokens)
CREATE TABLE IF NOT EXISTS push_tokens (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token TEXT NOT NULL UNIQUE,
  platform TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_push_tokens_user ON push_tokens(user_id);

-- Seed data
INSERT INTO tenants (name, slug) VALUES
  ('Main Campus', 'main-campus'),
  ('Robotics Club', 'robotics-club'),
  ('Debate Society', 'debate-society')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO users (email, password_hash, name, role) VALUES
  ('admin@campus.edu', '$2b$10$placeholder', 'Campus Admin', 'admin'),
  ('lead@robotics.edu', '$2b$10$placeholder', 'Robotics Lead', 'lead'),
  ('member@campus.edu', '$2b$10$placeholder', 'Student Member', 'member')
ON CONFLICT (email) DO NOTHING;

-- Link users to tenants (you'll need to replace IDs with real ones after running)
-- Example (update with actual IDs):
-- INSERT INTO memberships (user_id, tenant_id, role) VALUES
--   ((SELECT id FROM users WHERE email='admin@campus.edu'), (SELECT id FROM tenants WHERE slug='main-campus'), 'admin');

INSERT INTO resources (tenant_id, name, type, description, image_url, capacity) VALUES
  ((SELECT id FROM tenants WHERE slug='main-campus'), 'Conference Room A', 'room', 'Seats 12, projector + whiteboard', NULL, 12),
  ((SELECT id FROM tenants WHERE slug='robotics-club'), 'Arduino Starter Kit', 'kit', 'Microcontrollers, sensors, breadboard', NULL, 1),
  ((SELECT id FROM tenants WHERE slug='debate-society'), 'Event Hall', 'event_space', 'Stage, mic, seats 80', NULL, 80)
ON CONFLICT DO NOTHING;
