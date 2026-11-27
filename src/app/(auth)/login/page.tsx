import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser, safeNext } from "@/lib/auth/session";
import { googleEnabled } from "@/lib/auth/google";
import { LoginForm } from "../AuthForms";

export const metadata = { title: "Sign in" };

const NOTICES: Record<string, string> = {
  google: "Google sign-in didn't complete. Please try again.",
  google_unverified: "That Google account's email isn't verified, so it can't be linked.",
  expired: "Your session ended. Please sign in again.",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const sp = await searchParams;
  const next = safeNext(sp.next);
  if (await getCurrentUser()) redirect(next);
  return (
    <>
      <p className="eyebrow">Welcome back</p>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight">Sign in to MOTLY</h1>
      <p className="mt-2 text-[15px] text-muted">Your saved machines, alerts and history are waiting.</p>
      <div className="mt-8">
        <LoginForm next={next} googleEnabled={googleEnabled()} notice={sp.error ? NOTICES[sp.error] : undefined} />
      </div>
      <p className="mt-8 text-center text-sm text-muted">
        New to MOTLY?{" "}
        <Link href={`/signup${sp.next ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-medium text-ink underline-offset-4 hover:underline">
          Create an account
        </Link>
      </p>
    </>
  );
}
