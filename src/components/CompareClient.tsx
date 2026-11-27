"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, Sparkles, Trophy } from "lucide-react";
import { addToCompareAction } from "@/app/(app)/actions";

type Item = { type: string; slug?: string; label: string; sub: string };

export function CompareAdd({ disabled }: { disabled: boolean }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [items, setItems] = useState<Item[]>([]);
  const [pending, start] = useTransition();
  useEffect(() => {
    if (!q.trim()) return setItems([]);
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const r = await fetch(`/api/search/suggest?q=${encodeURIComponent(q)}`, { signal: ctrl.signal });
        const j = (await r.json()) as { items: Item[] };
        setItems(j.items.filter((i) => i.type === "machine"));
      } catch {
        /* aborted */
      }
    }, 120);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q]);
  return (
    <div className="relative w-full max-w-md">
      <div className="flex h-11 items-center gap-2 rounded-full border border-line bg-elevated px-4 focus-within:border-gold">
        {pending ? <Loader2 size={16} className="animate-spin text-gold" /> : <Plus size={16} className="text-muted" />}
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          disabled={disabled}
          placeholder={disabled ? "Compare holds up to four machines" : "Add a machine to compare…"}
          className="min-w-0 flex-1 bg-transparent text-[14px] outline-none placeholder:text-muted"
          aria-label="Add a machine to compare"
        />
      </div>
      {items.length > 0 && (
        <ul className="absolute inset-x-0 top-[calc(100%+6px)] z-20 rounded-2xl border border-line bg-elevated py-2 shadow-soft">
          {items.map((i) => (
            <li key={i.slug}>
              <button
                type="button"
                onClick={() =>
                  start(async () => {
                    setQ("");
                    setItems([]);
                    const r = await addToCompareAction(i.slug!);
                    router.push(`/compare?m=${r.list.join(",")}`);
                    router.refresh();
                  })
                }
                className="flex w-full items-center justify-between px-4 py-2 text-left text-[14px] hover:bg-surface"
              >
                {i.label}
                <span className="text-[12px] text-muted">{i.sub}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

type Verdict = {
  summary: string;
  picks: { label: string; slug: string | null; reason: string }[];
  needs: { need: string; slug: string | null; reason: string }[];
  generatedAt: string;
};

export function CompareVerdict({ slugs, names, ready, enabled }: { slugs: string[]; names: Record<string, string>; ready: boolean; enabled: boolean }) {
  const [v, setV] = useState<Verdict | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const run = async () => {
    setLoading(true);
    setErr(null);
    try {
      const r = await fetch("/api/compare", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slugs }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? "Comparison failed");
      setV(j as Verdict);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setV(null);
    if (ready && enabled && slugs.length >= 2) void run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slugs.join(","), ready, enabled]);

  if (!enabled) return <p className="text-[14px] text-muted">The AI recommendation needs MOTLY AI, which isn&apos;t configured on this server.</p>;
  if (!ready) return <p className="text-[14px] text-muted">Open each machine&apos;s profile once so MOTLY AI can research it — then the recommendation appears here.</p>;
  if (loading)
    return (
      <p className="flex items-center gap-2 text-[14px] text-muted">
        <Loader2 size={16} className="animate-spin text-gold" /> MOTLY AI is weighing the evidence…
      </p>
    );
  if (err)
    return (
      <div className="flex items-center gap-3 text-[14px]">
        <span className="text-danger">{err}</span>
        <button type="button" onClick={run} className="btn-ghost btn-sm">
          Retry
        </button>
      </div>
    );
  if (!v) return null;
  return (
    <div className="space-y-6">
      <p className="text-[16px] leading-relaxed">{v.summary}</p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {v.picks.map((p) => (
          <div key={p.label} className="card p-5">
            <p className="flex items-center gap-2 text-[13px] text-muted">
              <Trophy size={14} className="text-gold" /> {p.label}
            </p>
            <p className="mt-2 font-medium">{p.slug ? names[p.slug] : "No clear winner"}</p>
            <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{p.reason}</p>
          </div>
        ))}
      </div>
      {v.needs.length > 0 && (
        <div className="card divide-y divide-line">
          {v.needs.map((n) => (
            <div key={n.need} className="grid gap-1 p-4 sm:grid-cols-[220px_1fr]">
              <p className="flex items-center gap-2 text-[14px] font-medium">
                <Sparkles size={14} className="text-gold" /> {n.need}
              </p>
              <p className="text-[14px]">
                <span className="font-medium">{n.slug ? names[n.slug] : "No clear pick"}</span> <span className="text-muted">— {n.reason}</span>
              </p>
            </div>
          ))}
        </div>
      )}
      <p className="text-[12px] text-muted">MOTLY AI recommendation, based only on the sourced data and ratings in this table.</p>
    </div>
  );
}
