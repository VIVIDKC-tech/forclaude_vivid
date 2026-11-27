"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, RefreshCw, Sparkles, TriangleAlert } from "lucide-react";

type Line = { step: string; message: string };

const STEPS = [
  { key: "official", label: "Official & reference sources" },
  { key: "ai-research", label: "MOTLY AI web research" },
  { key: "ai-structure", label: "Verifying every fact against its source" },
  { key: "done", label: "Profile ready" },
];

/**
 * Starts (or waits for) the MOTLY AI build for this machine and streams progress.
 * `auto` builds immediately; otherwise it shows a button (used for refresh/retry).
 */
export function BuildProgress({ slug, year, auto, status, error, refresh = false }: { slug: string; year: number | null; auto: boolean; status: string; error?: string | null; refresh?: boolean }) {
  const router = useRouter();
  const [lines, setLines] = useState<Line[]>([]);
  const [state, setState] = useState<"idle" | "running" | "waiting" | "error" | "unavailable">(status === "pending" ? "waiting" : "idle");
  const [err, setErr] = useState<string | null>(status === "error" ? (error ?? null) : null);
  const started = useRef(false);

  const run = async (force = false) => {
    setState("running");
    setLines([]);
    setErr(null);
    try {
      const res = await fetch(`/api/machines/${slug}/build?${new URLSearchParams({ ...(year ? { year: String(year) } : {}), ...(force ? { refresh: "1" } : {}) })}`, { method: "POST" });
      if (!res.ok || !res.body) throw new Error((await res.json().catch(() => ({}))).error ?? "Request failed");
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const parts = buf.split("\n");
        buf = parts.pop() ?? "";
        for (const p of parts) {
          if (!p.trim()) continue;
          const line = JSON.parse(p) as Line;
          setLines((l) => [...l, line]);
          if (line.step === "done") {
            router.refresh();
            setState("idle");
          } else if (line.step === "error") {
            setErr(line.message);
            setState("error");
          } else if (line.step === "pending") {
            setState("waiting");
          } else if (line.step === "unavailable") {
            setState("unavailable");
          }
        }
      }
    } catch (e) {
      setErr((e as Error).message);
      setState("error");
    }
  };

  useEffect(() => {
    if (auto && !started.current && status !== "pending") {
      started.current = true;
      void run();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auto]);

  // Another session is building it: poll until it's done.
  useEffect(() => {
    if (state !== "waiting") return;
    const t = setInterval(async () => {
      const r = await fetch(`/api/machines/${slug}/status${year ? `?year=${year}` : ""}`).then((x) => x.json()).catch(() => null);
      if (r && r.aiStatus !== "pending") {
        clearInterval(t);
        router.refresh();
      }
    }, 4000);
    return () => clearInterval(t);
  }, [state, slug, year, router]);

  if (state === "unavailable") return null;

  if (state === "idle" && !lines.length) {
    return (
      <button type="button" onClick={() => run(refresh)} className="btn-ghost btn-sm">
        {refresh ? <RefreshCw size={14} /> : <Sparkles size={14} className="text-gold" />}
        {refresh ? "Refresh research" : "Run MOTLY AI research"}
      </button>
    );
  }

  const reached = new Set(lines.map((l) => (l.step === "ai-done" ? "ai-structure" : l.step)));
  const last = lines[lines.length - 1];
  return (
    <div className="rounded-2xl border border-gold/40 bg-gold-soft p-5" role="status" aria-live="polite">
      <div className="flex items-center gap-2 text-[14px] font-medium">
        {state === "error" ? <TriangleAlert size={16} className="text-danger" /> : <Sparkles size={16} className="text-gold" />}
        {state === "waiting" ? "MOTLY AI is already researching this machine…" : state === "error" ? "Research didn't finish" : "MOTLY AI is building this profile"}
      </div>
      {state !== "waiting" && state !== "error" && (
        <ol className="mt-4 space-y-2.5">
          {STEPS.map((s, i) => {
            const done = reached.has(s.key) && (STEPS.slice(i + 1).some((n) => reached.has(n.key)) || s.key === "done");
            const active = !done && (reached.has(s.key) || (i === 0 && !lines.length));
            return (
              <li key={s.key} className={`flex items-center gap-3 text-[14px] ${done || active ? "text-ink" : "text-muted"}`}>
                <span className="grid h-5 w-5 place-items-center">
                  {done ? <Check size={15} className="text-gold" /> : active ? <Loader2 size={15} className="animate-spin text-gold" /> : <span className="h-1.5 w-1.5 rounded-full bg-line-strong" />}
                </span>
                {s.label}
              </li>
            );
          })}
        </ol>
      )}
      {last && state === "running" && <p className="mt-4 text-[13px] text-muted">{last.message}</p>}
      {state === "waiting" && <p className="mt-2 text-[13px] text-muted">This page will update automatically when it&apos;s ready.</p>}
      {state === "error" && (
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <p className="text-[13px] text-muted">{err}</p>
          <button type="button" onClick={() => run(true)} className="btn-ghost btn-sm">
            <RefreshCw size={14} /> Retry
          </button>
        </div>
      )}
      {state === "running" && <p className="mt-3 text-[12px] text-muted">Usually 30–90 seconds. Official data below is already live.</p>}
    </div>
  );
}
