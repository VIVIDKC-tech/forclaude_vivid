"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { forgotAction, loginAction, resetAction, signupAction, type FormState } from "./actions";

function Feedback({ state }: { state: FormState }) {
  if (state?.error)
    return (
      <p role="alert" className="rounded-xl border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger">
        {state.error}
      </p>
    );
  if (state?.ok)
    return (
      <p role="status" className="rounded-xl border border-gold/40 bg-gold-soft px-4 py-3 text-sm text-ink">
        {state.ok}
      </p>
    );
  return null;
}

function PasswordInput({ name = "password", autoComplete, label = "Password" }: { name?: string; autoComplete: string; label?: string }) {
  const [show, setShow] = useState(false);
  return (
    <div>
      <label className="label" htmlFor={name}>
        {label}
      </label>
      <div className="relative">
        <input id={name} name={name} type={show ? "text" : "password"} required minLength={8} autoComplete={autoComplete} className="input pr-12" />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-muted hover:text-ink"
          aria-label={show ? "Hide password" : "Show password"}
        >
          {show ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
    </div>
  );
}

function Submit({ pending, children }: { pending: boolean; children: React.ReactNode }) {
  return (
    <button type="submit" disabled={pending} className="btn-primary w-full">
      {pending && <Loader2 size={16} className="animate-spin" />}
      {children}
    </button>
  );
}

export function GoogleButton({ enabled, next }: { enabled: boolean; next: string }) {
  const content = (
    <>
      <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
        <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
        <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
        <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
        <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
      </svg>
      Continue with Google
    </>
  );
  if (!enabled)
    return (
      <button type="button" disabled className="btn-ghost w-full" title="Google sign-in is not configured on this server (GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET).">
        {content}
      </button>
    );
  return (
    <a href={`/api/auth/google?next=${encodeURIComponent(next)}`} className="btn-ghost w-full">
      {content}
    </a>
  );
}

function Divider() {
  return (
    <div className="flex items-center gap-3 text-[11px] uppercase tracking-[0.2em] text-muted">
      <span className="hairline flex-1" /> or <span className="hairline flex-1" />
    </div>
  );
}

export function LoginForm({ next, googleEnabled, notice }: { next: string; googleEnabled: boolean; notice?: string }) {
  const [state, action, pending] = useActionState(loginAction, undefined);
  return (
    <div className="space-y-5">
      {notice && <Feedback state={{ error: notice }} />}
      <GoogleButton enabled={googleEnabled} next={next} />
      <Divider />
      <form action={action} className="space-y-4">
        <input type="hidden" name="next" value={next} />
        <div>
          <label className="label" htmlFor="email">
            Email
          </label>
          <input id="email" name="email" type="email" required autoComplete="email" className="input" defaultValue={state?.fields?.email} />
        </div>
        <PasswordInput autoComplete="current-password" />
        <div className="flex justify-end">
          <Link href="/forgot-password" className="text-[13px] text-muted underline-offset-4 hover:text-ink hover:underline">
            Forgot password?
          </Link>
        </div>
        <Feedback state={state} />
        <Submit pending={pending}>Sign in</Submit>
      </form>
    </div>
  );
}

export function SignupForm({ next, googleEnabled }: { next: string; googleEnabled: boolean }) {
  const [state, action, pending] = useActionState(signupAction, undefined);
  return (
    <div className="space-y-5">
      <GoogleButton enabled={googleEnabled} next={next} />
      <Divider />
      <form action={action} className="space-y-4">
        <input type="hidden" name="next" value={next} />
        <div>
          <label className="label" htmlFor="name">
            Name
          </label>
          <input id="name" name="name" autoComplete="name" className="input" defaultValue={state?.fields?.name} />
        </div>
        <div>
          <label className="label" htmlFor="email">
            Email
          </label>
          <input id="email" name="email" type="email" required autoComplete="email" className="input" defaultValue={state?.fields?.email} />
        </div>
        <PasswordInput autoComplete="new-password" />
        <p className="text-[12px] text-muted">At least 8 characters, mixing letters with numbers or symbols.</p>
        <Feedback state={state} />
        <Submit pending={pending}>Create account</Submit>
      </form>
    </div>
  );
}

export function ForgotForm() {
  const [state, action, pending] = useActionState(forgotAction, undefined);
  return (
    <form action={action} className="space-y-4">
      <div>
        <label className="label" htmlFor="email">
          Email
        </label>
        <input id="email" name="email" type="email" required autoComplete="email" className="input" defaultValue={state?.fields?.email} />
      </div>
      <Feedback state={state} />
      <Submit pending={pending}>Send reset link</Submit>
    </form>
  );
}

export function ResetForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState(resetAction, undefined);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="token" value={token} />
      <PasswordInput autoComplete="new-password" label="New password" />
      <Feedback state={state} />
      <Submit pending={pending}>Set new password</Submit>
    </form>
  );
}
