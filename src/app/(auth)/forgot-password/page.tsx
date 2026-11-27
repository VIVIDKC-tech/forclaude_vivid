import Link from "next/link";
import { ForgotForm } from "../AuthForms";

export const metadata = { title: "Reset password" };

export default function ForgotPage() {
  return (
    <>
      <p className="eyebrow">Account recovery</p>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight">Forgot your password?</h1>
      <p className="mt-2 text-[15px] text-muted">Enter your email and we&apos;ll send a secure link to set a new one.</p>
      <div className="mt-8">
        <ForgotForm />
      </div>
      <p className="mt-8 text-center text-sm text-muted">
        <Link href="/login" className="font-medium text-ink underline-offset-4 hover:underline">
          Back to sign in
        </Link>
      </p>
    </>
  );
}
