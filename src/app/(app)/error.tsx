"use client";

export default function AppError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="container-x py-24 text-center">
      <p className="eyebrow">Something went wrong</p>
      <h1 className="mt-3 text-[28px] font-semibold tracking-tight">This page couldn&apos;t load</h1>
      <p className="mx-auto mt-2 max-w-md text-muted">An upstream data source may be slow or unavailable. Please try again.</p>
      <button type="button" onClick={reset} className="btn-primary mt-8">
        Try again
      </button>
    </div>
  );
}
