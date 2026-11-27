"use client";

import { useActionState, useState } from "react";
import { Loader2, Star } from "lucide-react";
import { deleteReviewAction, reviewAction } from "@/app/(app)/actions";

export function Stars({ value, size = 14 }: { value: number; size?: number }) {
  return (
    <span className="inline-flex" aria-label={`${value} out of 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} size={size} className={i <= Math.round(value) ? "fill-gold text-gold" : "text-line-strong"} />
      ))}
    </span>
  );
}

export function ReviewForm({ slug, existing }: { slug: string; existing: { rating: number; title: string; body: string; ownership: string | null } | null }) {
  const [state, action, pending] = useActionState(reviewAction, undefined);
  const [rating, setRating] = useState(existing?.rating ?? 0);
  const [open, setOpen] = useState(false);
  if (!open)
    return (
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => setOpen(true)} className="btn-primary btn-sm">
          {existing ? "Edit your review" : "Write a review"}
        </button>
        {existing && (
          <button type="button" onClick={() => deleteReviewAction(slug)} className="btn-ghost btn-sm">
            Delete review
          </button>
        )}
      </div>
    );
  return (
    <form action={action} className="card space-y-4 p-5">
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="rating" value={rating} />
      <div>
        <p className="label">Your rating</p>
        <div className="flex gap-1" role="radiogroup" aria-label="Rating">
          {[1, 2, 3, 4, 5].map((i) => (
            <button key={i} type="button" role="radio" aria-checked={rating === i} onClick={() => setRating(i)} className="p-1" aria-label={`${i} star${i > 1 ? "s" : ""}`}>
              <Star size={24} className={i <= rating ? "fill-gold text-gold" : "text-line-strong"} />
            </button>
          ))}
        </div>
      </div>
      <div>
        <label className="label" htmlFor="ownership">
          Your experience
        </label>
        <select id="ownership" name="ownership" defaultValue={existing?.ownership ?? ""} className="input">
          <option value="">Select…</option>
          <option value="owner">I own / owned one</option>
          <option value="driven">I&apos;ve driven / flown / sailed one</option>
          <option value="researching">I&apos;m researching</option>
        </select>
      </div>
      <div>
        <label className="label" htmlFor="title">
          Title
        </label>
        <input id="title" name="title" required maxLength={120} defaultValue={existing?.title} className="input" />
      </div>
      <div>
        <label className="label" htmlFor="body">
          Review
        </label>
        <textarea id="body" name="body" required minLength={20} maxLength={4000} rows={5} defaultValue={existing?.body} className="input h-auto py-3" />
      </div>
      {state?.error && <p className="text-[14px] text-danger">{state.error}</p>}
      {state?.ok && <p className="text-[14px] text-ok">{state.ok}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={pending || !rating} className="btn-primary btn-sm">
          {pending && <Loader2 size={14} className="animate-spin" />} Publish review
        </button>
        <button type="button" onClick={() => setOpen(false)} className="btn-ghost btn-sm">
          Cancel
        </button>
      </div>
    </form>
  );
}
