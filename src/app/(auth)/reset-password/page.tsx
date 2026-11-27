import Link from "next/link";
import { ResetForm } from "../AuthForms";

export const metadata = { title: "Set a new password" };

export default async function ResetPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  return (
    <>
      <p className="eyebrow">Account recovery</p>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight">Set a new password</h1>
      {token ? (
        <>
          <p className="mt-2 text-[15px] text-muted">Choose a strong password. You&apos;ll be signed out everywhere else.</p>
          <div className="mt-8">
            <ResetForm token={token} />
          </div>
        </>
      ) : (
        <p className="mt-4 text-[15px] text-muted">
          This link is missing its token.{" "}
          <Link href="/forgot-password" className="text-ink underline underline-offset-4">
            Request a new reset link
          </Link>
          .
        </p>
      )}
    </>
  );
}
