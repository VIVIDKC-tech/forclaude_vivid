import "server-only";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { get, now, run } from "../db";
import { newId, newToken, sha256 } from "../ids";

export const SESSION_COOKIE = "motly_session";
const SESSION_DAYS = 30;

export type User = {
  id: string;
  email: string;
  name: string;
  avatar_url: string | null;
  currency: string;
  theme: "system" | "light" | "dark";
  home_location: string | null;
  has_password: number;
  google_linked: number;
  created_at: number;
};

export async function createSession(userId: string) {
  const token = newToken();
  const h = await headers();
  await run("INSERT INTO sessions (id, user_id, expires_at, created_at, user_agent) VALUES (?, ?, ?, ?, ?)", [
    sha256(token),
    userId,
    now() + SESSION_DAYS * 86400 * 1000,
    now(),
    (h.get("user-agent") ?? "").slice(0, 200),
  ]);
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DAYS * 86400,
  });
}

export const getCurrentUser = cache(async (): Promise<User | null> => {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const user = await get<User>(
    `SELECT u.id, u.email, u.name, u.avatar_url, u.currency, u.theme, u.home_location, u.created_at,
            (u.password_hash IS NOT NULL) AS has_password, (u.google_sub IS NOT NULL) AS google_linked
     FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.id = ? AND s.expires_at > ?`,
    [sha256(token), now()],
  );
  return user ?? null;
});

export async function requireUser(next?: string): Promise<User> {
  const user = await getCurrentUser();
  if (!user) redirect(`/login${next ? `?next=${encodeURIComponent(next)}` : ""}`);
  return user;
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await run("DELETE FROM sessions WHERE id = ?", [sha256(token)]);
  jar.delete(SESSION_COOKIE);
}

export async function destroyAllSessions(userId: string) {
  await run("DELETE FROM sessions WHERE user_id = ?", [userId]);
}

/** Only allow same-site relative redirects after login. */
export function safeNext(next: unknown, fallback = "/home") {
  if (typeof next !== "string" || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  return next;
}

export async function createUser(opts: {
  email: string;
  name: string;
  passwordHash?: string | null;
  googleSub?: string | null;
  avatarUrl?: string | null;
}) {
  const id = newId();
  await run(
    "INSERT INTO users (id, email, name, password_hash, google_sub, avatar_url, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
    [id, opts.email.toLowerCase(), opts.name, opts.passwordHash ?? null, opts.googleSub ?? null, opts.avatarUrl ?? null, now()],
  );
  return id;
}
