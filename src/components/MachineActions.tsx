"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Bell, Check, FolderPlus, GitCompareArrows, Heart, Link2, Plus, Share2 } from "lucide-react";
import {
  addToCompareAction,
  createCollectionAction,
  createPriceAlertAction,
  toggleCollectionItemAction,
  toggleFavoriteAction,
} from "@/app/(app)/actions";

function Popover({ open, onClose, children, align = "left" }: { open: boolean; onClose: () => void; children: React.ReactNode; align?: "left" | "right" }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) onClose();
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    setTimeout(() => document.addEventListener("mousedown", onDoc), 0);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div ref={ref} className={`absolute top-[calc(100%+8px)] z-30 w-72 rounded-2xl border border-line bg-elevated p-3 shadow-soft ${align === "right" ? "right-0" : "left-0"}`}>
      {children}
    </div>
  );
}

export function FavoriteButton({ slug, initial }: { slug: string; initial: boolean }) {
  const [on, setOn] = useState(initial);
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        start(async () => {
          setOn((v) => !v);
          setOn(await toggleFavoriteAction(slug));
        })
      }
      className={`btn-ghost btn-sm ${on ? "border-gold text-ink" : ""}`}
      aria-pressed={on}
    >
      <Heart size={15} className={on ? "fill-gold text-gold" : ""} /> {on ? "Saved" : "Save"}
    </button>
  );
}

export function CollectionMenu({ slug, collections }: { slug: string; collections: { id: string; name: string; has: boolean }[] }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState(collections);
  const [name, setName] = useState("");
  const [pending, start] = useTransition();
  return (
    <div className="relative">
      <button type="button" onClick={() => setOpen((o) => !o)} className="btn-ghost btn-sm" aria-expanded={open}>
        <FolderPlus size={15} /> Collect
      </button>
      <Popover open={open} onClose={() => setOpen(false)}>
        <p className="px-2 pb-2 text-[12px] font-medium uppercase tracking-[0.16em] text-muted">Save to collection</p>
        <ul className="max-h-56 overflow-y-auto">
          {items.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                disabled={pending}
                onClick={() =>
                  start(async () => {
                    const has = await toggleCollectionItemAction(c.id, slug);
                    setItems((all) => all.map((x) => (x.id === c.id ? { ...x, has } : x)));
                  })
                }
                className="flex w-full items-center justify-between rounded-lg px-2 py-2 text-left text-[14px] hover:bg-surface"
              >
                {c.name}
                {c.has && <Check size={15} className="text-gold" />}
              </button>
            </li>
          ))}
          {!items.length && <li className="px-2 py-1 text-[13px] text-muted">No collections yet.</li>}
        </ul>
        <form
          className="mt-2 flex gap-2 border-t border-line pt-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim()) return;
            start(async () => {
              const id = await createCollectionAction(name, slug);
              if (id) setItems((all) => [{ id, name: name.trim(), has: true }, ...all]);
              setName("");
            });
          }}
        >
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="New collection" className="input h-9 rounded-lg px-3 text-[13px]" maxLength={60} />
          <button type="submit" className="btn-primary btn-sm h-9 shrink-0 px-3" aria-label="Create collection">
            <Plus size={15} />
          </button>
        </form>
      </Popover>
    </div>
  );
}

export function CompareButton({ slug, inList }: { slug: string; inList: boolean }) {
  const router = useRouter();
  const [state, setState] = useState<"idle" | "added" | "full">(inList ? "added" : "idle");
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        start(async () => {
          if (state === "added") {
            router.push("/compare");
            return;
          }
          const r = await addToCompareAction(slug);
          setState(r.full ? "full" : "added");
          router.refresh();
        })
      }
      className={`btn-ghost btn-sm ${state === "added" ? "border-gold" : ""}`}
      title={state === "full" ? "Compare holds up to four machines" : undefined}
    >
      <GitCompareArrows size={15} /> {state === "added" ? "View compare" : state === "full" ? "Compare is full" : "Compare"}
    </button>
  );
}

export function ShareButton({ slug, name }: { slug: string; name: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        const url = `${window.location.origin}/s/${slug}`;
        if (navigator.share) {
          try {
            await navigator.share({ title: `${name} on MOTLY`, url });
            return;
          } catch {
            /* fall back to copy */
          }
        }
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      }}
      className="btn-ghost btn-sm"
    >
      {copied ? <Link2 size={15} className="text-gold" /> : <Share2 size={15} />} {copied ? "Link copied" : "Share"}
    </button>
  );
}

export function PriceAlertButton({ slug, currency, existing }: { slug: string; currency: string; existing: number | null }) {
  const [open, setOpen] = useState(false);
  const [target, setTarget] = useState(existing ? String(existing) : "");
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="relative">
      <button type="button" onClick={() => setOpen((o) => !o)} className={`btn-ghost btn-sm ${existing ? "border-gold" : ""}`} aria-expanded={open}>
        <Bell size={15} /> {existing ? "Alert set" : "Price alert"}
      </button>
      <Popover open={open} onClose={() => setOpen(false)} align="right">
        <p className="text-[14px] font-medium">Notify me when a sourced price drops to</p>
        <form
          className="mt-3 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            start(async () => {
              const r = await createPriceAlertAction(slug, Number(target), currency);
              setMsg(r.error ?? "Alert saved. MOTLY checks prices daily.");
            });
          }}
        >
          <div className="relative flex-1">
            <input
              inputMode="decimal"
              value={target}
              onChange={(e) => setTarget(e.target.value.replace(/[^0-9.]/g, ""))}
              placeholder="Target price"
              className="input h-10 rounded-lg pr-14 text-[14px]"
              aria-label="Target price"
            />
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[12px] text-muted">{currency}</span>
          </div>
          <button type="submit" disabled={pending || !target} className="btn-primary btn-sm h-10">
            Save
          </button>
        </form>
        {msg && <p className="mt-2 text-[13px] text-muted">{msg}</p>}
        <p className="mt-3 text-[12px] text-muted">Alerts compare against verified prices only (dealer, official or market estimates with a source).</p>
      </Popover>
    </div>
  );
}
