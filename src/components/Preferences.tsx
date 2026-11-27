"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Monitor, Moon, Sun } from "lucide-react";
import { setCurrencyAction, setThemeAction } from "@/app/(app)/actions";

type Theme = "light" | "dark" | "system";

function applyTheme(t: Theme) {
  const dark = t === "dark" || (t === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
  document.cookie = `motly_theme=${t}; path=/; max-age=31536000; samesite=lax`;
}

/**
 * MOTLY's theme switch: the new theme spreads out in a circle from the
 * button, edged by an expanding gold ring. Uses the View Transitions API and
 * falls back to an instant switch (older browsers, reduced motion).
 */
function transitionTheme(t: Theme, origin?: { x: number; y: number }) {
  const willBeDark = t === "dark" || (t === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  const doc = document as Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void>; finished: Promise<void> } };
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!doc.startViewTransition || reduce || willBeDark === document.documentElement.classList.contains("dark")) {
    applyTheme(t);
    return;
  }
  const x = origin?.x ?? window.innerWidth - 40;
  const y = origin?.y ?? 32;
  const r = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));

  const ring = document.createElement("div");
  ring.className = "theme-ring";
  Object.assign(ring.style, { left: `${x}px`, top: `${y}px`, width: "0px", height: "0px" });
  document.body.appendChild(ring);

  const vt = doc.startViewTransition(() => {
    applyTheme(t);
    Object.assign(ring.style, { left: `${x - r}px`, top: `${y - r}px`, width: `${r * 2}px`, height: `${r * 2}px` });
  });
  vt.ready
    .then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
        { duration: 800, easing: "cubic-bezier(0.65, 0, 0.35, 1)", pseudoElement: "::view-transition-new(root)" },
      );
    })
    .catch(() => {});
  vt.finished.finally(() => ring.remove());
}

export function ThemeToggle({ initial, compact = false }: { initial: Theme; compact?: boolean }) {
  const [theme, setTheme] = useState<Theme>(initial);
  useEffect(() => {
    if (theme !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const on = () => applyTheme("system");
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [theme]);

  const choose = (t: Theme, e?: React.MouseEvent) => {
    setTheme(t);
    const rect = (e?.currentTarget as HTMLElement | undefined)?.getBoundingClientRect();
    transitionTheme(t, rect ? { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 } : undefined);
    void setThemeAction(t);
  };

  if (compact)
    return (
      <button
        type="button"
        onClick={(e) => choose(document.documentElement.classList.contains("dark") ? "light" : "dark", e)}
        className="grid h-9 w-9 place-items-center rounded-full text-muted transition-colors hover:bg-surface hover:text-ink"
        aria-label="Toggle dark mode"
        title="Toggle dark mode"
      >
        <Sun size={18} strokeWidth={1.7} className="hidden dark:block" />
        <Moon size={18} strokeWidth={1.7} className="dark:hidden" />
      </button>
    );

  return (
    <div className="inline-flex rounded-full border border-line p-1" role="radiogroup" aria-label="Theme">
      {(["light", "dark", "system"] as Theme[]).map((t) => {
        const I = t === "light" ? Sun : t === "dark" ? Moon : Monitor;
        return (
          <button
            key={t}
            type="button"
            role="radio"
            aria-checked={theme === t}
            onClick={(e) => choose(t, e)}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] capitalize transition-colors ${
              theme === t ? "bg-ink text-bg" : "text-muted hover:text-ink"
            }`}
          >
            <I size={14} /> {t}
          </button>
        );
      })}
    </div>
  );
}

export function CurrencySelect({ value, codes, className = "", compact = false }: { value: string; codes: { code: string; label: string }[]; className?: string; compact?: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <label className={`relative inline-flex items-center ${className}`}>
      <span className="sr-only">Currency</span>
      <select
        value={value}
        disabled={pending}
        onChange={(e) =>
          start(async () => {
            await setCurrencyAction(e.target.value);
            router.refresh();
          })
        }
        className="h-9 cursor-pointer appearance-none rounded-full border border-line bg-transparent pl-3.5 pr-8 text-[13px] font-medium text-ink outline-none transition-colors hover:border-line-strong focus:border-gold"
      >
        {codes.map((c) => (
          <option key={c.code} value={c.code}>
            {compact ? c.code : `${c.code} — ${c.label}`}
          </option>
        ))}
      </select>
      <svg className="pointer-events-none absolute right-3 text-muted" width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
        <path d="M1 3l4 4 4-4" stroke="currentColor" fill="none" strokeWidth="1.5" />
      </svg>
    </label>
  );
}
