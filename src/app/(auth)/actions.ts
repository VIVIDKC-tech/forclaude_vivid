"use server";

import { redirect } from "next/navigation";
import { get, now, run } from "@/lib/db";
import { newToken, sha256 } from "@/lib/ids";
import { dummyVerify, hashPassword, passwordProblem, verifyPassword } from "@/lib/auth/password";
import { clientIp, hit } from "@/lib/auth/rate-limit";
import { createSession, createUser, destroyAllSessions, safeNext } from "@/lib/auth/session";
import { appUrl, sendMail } from "@/lib/mail";

export type FormState = { error?: string; ok?: string; fields?: Record<string, string> } | undefined;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function field(fd: FormData, k: string) {
  return String(fd.get(k) ?? "").trim();
}

export async function signupAction(_: FormState, fd: FormData): Promise<FormState> {
  const name = field(fd, "name").slice(0, 80);
  const email = field(fd, "email").toLowerCase();
  const password = String(fd.get("password") ?? "");
  const next = safeNext(fd.get("next"));
  const fields = { name, email };

  if (!EMAIL_RE.test(email)) return { error: "Enter a valid email address.", fields };
  const problem = passwordProblem(password);
  if (problem) return { error: problem, fields };
  if (!(await hit(`signup:${await clientIp()}`, 10, 3600))) return { error: "Too many sign-ups from this network. Try again later.", fields };

  const existing = await get<{ id: string }>("SELECT id FROM users WHERE email = ?", [email]);
  if (existing) return { error: "An account with this email already exists. Sign in instead.", fields };

  const id = await createUser({ email, name, passwordHash: await hashPassword(password) });
  await createSession(id);
  redirect(next);
}

export async function loginAction(_: FormState, fd: FormData): Promise<FormState> {
  const email = field(fd, "email").toLowerCase();
  const password = String(fd.get("password") ?? "");
  const next = safeNext(fd.get("next"));
  const fields = { email };

  const ip = await clientIp();
  if (!(await hit(`login:${ip}:${email}`, 6, 900)) || !(await hit(`login-ip:${ip}`, 40, 900))) {
    return { error: "Too many attempts. Wait 15 minutes and try again.", fields };
  }
  const user = await get<{ id: string; password_hash: string | null }>("SELECT id, password_hash FROM users WHERE email = ?", [email]);
  if (!user) {
    await dummyVerify();
    return { error: "Email or password is incorrect.", fields };
  }
  if (!user.password_hash) return { error: "This account uses Google sign-in. Continue with Google, or reset your password to add one.", fields };
  if (!(await verifyPassword(password, user.password_hash))) return { error: "Email or password is incorrect.", fields };

  await createSession(user.id);
  redirect(next);
}

export async function forgotAction(_: FormState, fd: FormData): Promise<FormState> {
  const email = field(fd, "email").toLowerCase();
  if (!EMAIL_RE.test(email)) return { error: "Enter a valid email address.", fields: { email } };
  const done: FormState = { ok: "If an account exists for that email, a reset link is on its way. It expires in 1 hour." };
  if (!(await hit(`forgot:${await clientIp()}`, 5, 3600)) || !(await hit(`forgot-email:${email}`, 3, 3600))) return done;

  const user = await get<{ id: string; name: string }>("SELECT id, name FROM users WHERE email = ?", [email]);
  if (!user) return done;
  const token = newToken();
  await run("DELETE FROM password_resets WHERE user_id = ?", [user.id]);
  await run("INSERT INTO password_resets (id, user_id, expires_at) VALUES (?, ?, ?)", [sha256(token), user.id, now() + 3600 * 1000]);
  const link = `${appUrl()}/reset-password?token=${token}`;
  await sendMail(
    email,
    "Reset your MOTLY password",
    `Hi ${user.name || "there"},\n\nUse this link to set a new MOTLY password. It expires in 1 hour:\n${link}\n\nIf you didn't ask for this, you can ignore this email.\n\n— MOTLY`,
    `<p>Hi ${escapeHtml(user.name || "there")},</p><p>Use this link to set a new MOTLY password. It expires in 1 hour.</p><p><a href="${link}">Reset password</a></p><p>If you didn't ask for this, you can ignore this email.</p><p>— MOTLY</p>`,
  );
  return done;
}

export async function resetAction(_: FormState, fd: FormData): Promise<FormState> {
  const token = field(fd, "token");
  const password = String(fd.get("password") ?? "");
  const problem = passwordProblem(password);
  if (problem) return { error: problem };
  const row = await get<{ user_id: string; expires_at: number; used_at: number | null }>(
    "SELECT user_id, expires_at, used_at FROM password_resets WHERE id = ?",
    [sha256(token)],
  );
  if (!row || row.used_at || row.expires_at < now()) return { error: "This reset link is invalid or has expired. Request a new one." };
  await run("UPDATE users SET password_hash = ? WHERE id = ?", [await hashPassword(password), row.user_id]);
  await run("UPDATE password_resets SET used_at = ? WHERE user_id = ?", [now(), row.user_id]);
  await destroyAllSessions(row.user_id);
  await createSession(row.user_id);
  redirect("/home");
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}
