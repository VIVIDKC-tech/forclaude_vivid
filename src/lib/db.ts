import "server-only";
import { createClient, type Client, type InValue } from "@libsql/client";
import fs from "node:fs";
import path from "node:path";

/**
 * MOTLY database: SQLite locally (file:./data/motly.db) or a hosted libSQL /
 * Turso database in production (DATABASE_URL=libsql://..., DATABASE_AUTH_TOKEN).
 */

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL DEFAULT '',
  password_hash TEXT,
  google_sub TEXT UNIQUE,
  avatar_url TEXT,
  currency TEXT NOT NULL DEFAULT 'USD',
  theme TEXT NOT NULL DEFAULT 'system',
  home_location TEXT,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  user_agent TEXT
);
CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user_id);
CREATE TABLE IF NOT EXISTS password_resets (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL,
  used_at INTEGER
);
CREATE TABLE IF NOT EXISTS rate_events (
  bucket TEXT NOT NULL,
  at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS rate_events_bucket ON rate_events(bucket, at);
CREATE TABLE IF NOT EXISTS machines (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL,
  year INTEGER,
  name TEXT NOT NULL,
  brand TEXT NOT NULL,
  model TEXT NOT NULL,
  category TEXT NOT NULL,
  wiki_title TEXT,
  base_json TEXT,
  base_updated_at INTEGER,
  ai_json TEXT,
  ai_status TEXT NOT NULL DEFAULT 'none',
  ai_error TEXT,
  ai_started_at INTEGER,
  ai_updated_at INTEGER,
  image_url TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS machines_slug ON machines(slug);
CREATE TABLE IF NOT EXISTS favorites (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  slug TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, slug)
);
CREATE TABLE IF NOT EXISTS collections (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS collection_items (
  collection_id TEXT NOT NULL REFERENCES collections(id) ON DELETE CASCADE,
  slug TEXT NOT NULL,
  added_at INTEGER NOT NULL,
  PRIMARY KEY (collection_id, slug)
);
CREATE TABLE IF NOT EXISTS search_history (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  query TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS search_history_user ON search_history(user_id, created_at);
CREATE INDEX IF NOT EXISTS search_history_time ON search_history(created_at);
CREATE TABLE IF NOT EXISTS views (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  slug TEXT NOT NULL,
  viewed_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, slug)
);
CREATE INDEX IF NOT EXISTS views_time ON views(viewed_at);
CREATE TABLE IF NOT EXISTS alerts (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  slug TEXT,
  brand TEXT,
  target_price REAL,
  currency TEXT,
  active INTEGER NOT NULL DEFAULT 1,
  state_json TEXT,
  created_at INTEGER NOT NULL,
  last_checked_at INTEGER
);
CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  link TEXT,
  created_at INTEGER NOT NULL,
  read_at INTEGER
);
CREATE TABLE IF NOT EXISTS reviews (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  slug TEXT NOT NULL,
  rating INTEGER NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  ownership TEXT,
  created_at INTEGER NOT NULL,
  UNIQUE (user_id, slug)
);
CREATE TABLE IF NOT EXISTS kv_cache (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  expires_at INTEGER NOT NULL
);
`;

type Globals = { __motlyDb?: Client; __motlyDbReady?: Promise<void> };
const g = globalThis as unknown as Globals;

function client(): Client {
  if (!g.__motlyDb) {
    const url = process.env.DATABASE_URL || "file:./data/motly.db";
    if (url.startsWith("file:")) {
      const file = url.slice("file:".length);
      fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true });
    }
    g.__motlyDb = createClient({ url, authToken: process.env.DATABASE_AUTH_TOKEN });
  }
  return g.__motlyDb;
}

async function migrate(c: Client) {
  const url = process.env.DATABASE_URL || "file:./data/motly.db";
  if (url.startsWith("file:")) {
    await c.execute("PRAGMA journal_mode = WAL");
    await c.execute("PRAGMA busy_timeout = 5000");
  }
  await c.execute("PRAGMA foreign_keys = ON");
  await c.executeMultiple(SCHEMA);
}

async function ready(): Promise<Client> {
  const c = client();
  if (!g.__motlyDbReady) {
    g.__motlyDbReady = migrate(c).catch((e) => {
      g.__motlyDbReady = undefined;
      throw e;
    });
  }
  await g.__motlyDbReady;
  return c;
}

export type Row = Record<string, unknown>;

export async function all<T = Row>(sql: string, args: InValue[] = []): Promise<T[]> {
  const c = await ready();
  const res = await c.execute({ sql, args });
  return res.rows.map((r) => {
    const o: Row = {};
    res.columns.forEach((col, i) => {
      const v = r[i];
      o[col] = typeof v === "bigint" ? Number(v) : v;
    });
    return o as T;
  });
}

export async function get<T = Row>(sql: string, args: InValue[] = []): Promise<T | undefined> {
  const rows = await all<T>(sql, args);
  return rows[0];
}

export async function run(sql: string, args: InValue[] = []): Promise<number> {
  const c = await ready();
  const res = await c.execute({ sql, args });
  return res.rowsAffected;
}

export async function batch(stmts: { sql: string; args?: InValue[] }[]) {
  const c = await ready();
  await c.batch(
    stmts.map((s) => ({ sql: s.sql, args: s.args ?? [] })),
    "write",
  );
}

export const now = () => Date.now();
