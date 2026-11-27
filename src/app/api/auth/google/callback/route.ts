import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { cookies } from "next/headers";
import { get, run } from "@/lib/db";
import { exchangeGoogleCode } from "@/lib/auth/google";
import { createSession, createUser, safeNext } from "@/lib/auth/session";

export async function GET(req: NextRequest) {
  const jar = await cookies();
  const state = req.nextUrl.searchParams.get("state") ?? "";
  const code = req.nextUrl.searchParams.get("code");
  const expected = jar.get("motly_oauth_state")?.value ?? "";
  const verifier = jar.get("motly_oauth_verifier")?.value;
  const next = safeNext(jar.get("motly_oauth_next")?.value);
  for (const c of ["motly_oauth_state", "motly_oauth_verifier", "motly_oauth_next"]) jar.delete(c);

  const sameState = state.length === expected.length && state.length > 0 && crypto.timingSafeEqual(Buffer.from(state), Buffer.from(expected));
  if (!code || !verifier || !sameState) return NextResponse.redirect(new URL("/login?error=google", req.url));

  try {
    const profile = await exchangeGoogleCode(code, verifier);
    if (!profile.email || !profile.email_verified) return NextResponse.redirect(new URL("/login?error=google_unverified", req.url));
    const email = profile.email.toLowerCase();

    let user = await get<{ id: string }>("SELECT id FROM users WHERE google_sub = ?", [profile.sub]);
    if (!user) {
      const byEmail = await get<{ id: string }>("SELECT id FROM users WHERE email = ?", [email]);
      if (byEmail) {
        await run("UPDATE users SET google_sub = ?, avatar_url = COALESCE(avatar_url, ?) WHERE id = ?", [profile.sub, profile.picture ?? null, byEmail.id]);
        user = byEmail;
      } else {
        user = { id: await createUser({ email, name: profile.name ?? "", googleSub: profile.sub, avatarUrl: profile.picture ?? null }) };
      }
    }
    await createSession(user.id);
    return NextResponse.redirect(new URL(next, req.url));
  } catch (e) {
    console.error("[motly] Google sign-in failed:", (e as Error).message);
    return NextResponse.redirect(new URL("/login?error=google", req.url));
  }
}
