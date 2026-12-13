import { sql } from './db.js';

/**
 * Idempotent migration for push notification support.
 * Run with: npx tsx server/migrate-push.ts
 */
await sql`
  CREATE TABLE IF NOT EXISTS push_tokens (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token TEXT NOT NULL UNIQUE,
    platform TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
  )
`;

await sql`CREATE INDEX IF NOT EXISTS idx_push_tokens_user ON push_tokens(user_id)`;

console.log('push_tokens table is ready');
