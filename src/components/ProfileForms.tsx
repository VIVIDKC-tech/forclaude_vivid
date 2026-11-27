"use client";

import { useActionState, useState, useTransition } from "react";
import { Loader2, Trash2, X } from "lucide-react";
import {
  changePasswordAction,
  clearHistoryAction,
  createModelAlertAction,
  deleteAccountAction,
  deleteAlertAction,
  markNotificationsReadAction,
  updateProfileAction,
} from "@/app/(app)/actions";

type Msg = { ok?: string; error?: string } | undefined;

function Note({ s }: { s: Msg }) {
  if (s?.error) return <p className="text-[13px] text-danger">{s.error}</p>;
  if (s?.ok) return <p className="text-[13px] text-ok">{s.ok}</p>;
  return null;
}

export function ProfileForm({ name, homeLocation }: { name: string; homeLocation: string | null }) {
  const [s, action, pending] = useActionState(updateProfileAction, undefined);
  return (
    <form action={action} className="space-y-4">
      <div>
        <label className="label" htmlFor="pname">
          Name
        </label>
        <input id="pname" name="name" defaultValue={name} className="input" maxLength={80} />
      </div>
      <div>
        <label className="label" htmlFor="ploc">
          Home location <span className="font-normal text-muted">(optional, for where-to-buy)</span>
        </label>
        <input id="ploc" name="home_location" defaultValue={homeLocation ?? ""} placeholder="City or postal code" className="input" maxLength={120} />
      </div>
      <Note s={s as Msg} />
      <button className="btn-primary btn-sm" disabled={pending}>
        {pending && <Loader2 size={14} className="animate-spin" />} Save profile
      </button>
    </form>
  );
}

export function PasswordForm({ hasPassword }: { hasPassword: boolean }) {
  const [s, action, pending] = useActionState(changePasswordAction, undefined);
  return (
    <form action={action} className="space-y-4">
      {hasPassword && (
        <div>
          <label className="label" htmlFor="cur">
            Current password
          </label>
          <input id="cur" name="current" type="password" autoComplete="current-password" className="input" required />
        </div>
      )}
      <div>
        <label className="label" htmlFor="npw">
          {hasPassword ? "New password" : "Add a password"}
        </label>
        <input id="npw" name="password" type="password" autoComplete="new-password" className="input" required minLength={8} />
      </div>
      <Note s={s as Msg} />
      <button className="btn-primary btn-sm" disabled={pending}>
        {pending && <Loader2 size={14} className="animate-spin" />} {hasPassword ? "Change password" : "Set password"}
      </button>
    </form>
  );
}

export function DeleteAccount({ email }: { email: string }) {
  const [s, action, pending] = useActionState(deleteAccountAction, undefined);
  const [open, setOpen] = useState(false);
  if (!open)
    return (
      <button type="button" onClick={() => setOpen(true)} className="btn-ghost btn-sm text-danger">
        Delete account
      </button>
    );
  return (
    <form action={action} className="space-y-3 rounded-2xl border border-danger/30 p-4">
      <p className="text-[14px]">This permanently deletes your account, favorites, collections, alerts, reviews and history. Type <span className="font-medium">{email}</span> to confirm.</p>
      <input name="confirm" className="input" autoComplete="off" />
      <Note s={s as Msg} />
      <div className="flex gap-2">
        <button className="btn btn-sm bg-danger text-white" disabled={pending}>
          Delete permanently
        </button>
        <button type="button" onClick={() => setOpen(false)} className="btn-ghost btn-sm">
          Cancel
        </button>
      </div>
    </form>
  );
}

export function HistoryRow({ id, query }: { id: string; query: string }) {
  const [pending, start] = useTransition();
  return (
    <button type="button" disabled={pending} onClick={() => start(() => clearHistoryAction(id))} className="grid h-7 w-7 place-items-center rounded-full text-muted hover:bg-surface hover:text-ink" aria-label={`Remove “${query}” from history`}>
      <X size={14} />
    </button>
  );
}

export function ClearHistory() {
  const [pending, start] = useTransition();
  return (
    <button type="button" disabled={pending} onClick={() => start(() => clearHistoryAction())} className="text-[13px] text-muted hover:text-ink">
      Clear all
    </button>
  );
}

export function DeleteAlert({ id }: { id: string }) {
  const [pending, start] = useTransition();
  return (
    <button type="button" disabled={pending} onClick={() => start(() => deleteAlertAction(id))} className="grid h-8 w-8 place-items-center rounded-full text-muted hover:bg-surface hover:text-danger" aria-label="Delete alert">
      <Trash2 size={14} />
    </button>
  );
}

export function NewModelAlert({ brands }: { brands: string[] }) {
  const [brand, setBrand] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <form
      className="flex flex-wrap gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await createModelAlertAction(brand);
          setMsg(r.error ?? "New-model alert added.");
          setBrand("");
        });
      }}
    >
      <input list="motly-brands" value={brand} onChange={(e) => setBrand(e.target.value)} placeholder="Manufacturer, e.g. Porsche" className="input h-10 max-w-xs rounded-full text-[14px]" required />
      <datalist id="motly-brands">
        {brands.map((b) => (
          <option key={b} value={b} />
        ))}
      </datalist>
      <button className="btn-primary btn-sm h-10" disabled={pending || !brand.trim()}>
        Add new-model alert
      </button>
      {msg && <p className="w-full text-[13px] text-muted">{msg}</p>}
    </form>
  );
}

export function MarkRead() {
  const [pending, start] = useTransition();
  return (
    <button type="button" disabled={pending} onClick={() => start(() => markNotificationsReadAction())} className="text-[13px] text-muted hover:text-ink">
      Mark all read
    </button>
  );
}
