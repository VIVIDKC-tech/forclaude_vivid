import { NextResponse, type NextRequest } from "next/server";
import { newToken } from "@/lib/ids";
import { googleAuthUrl, googleEnabled, pkce } from "@/lib/auth/google";
import { safeNext } from "@/lib/auth/session";

export async function GET(req: NextRequest) {
  if (!googleEnabled()) return NextResponse.redirect(new URL("/login?error=google", req.url));
  const state = newToken();
  const { verifier, challenge } = pkce();
  const res = NextResponse.redirect(googleAuthUrl(state, challenge));
  const opts = { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax" as const, path: "/", maxAge: 600 };
  res.cookies.set("motly_oauth_state", state, opts);
  res.cookies.set("motly_oauth_verifier", verifier, opts);
  res.cookies.set("motly_oauth_next", safeNext(req.nextUrl.searchParams.get("next")), opts);
  return res;
}
