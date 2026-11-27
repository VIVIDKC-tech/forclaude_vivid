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

export function ThemeToggle({ initial, compact = false }: { initial: Theme; compact?: boolean }) {
  const [theme, setTheme] = useState<Theme>(initial);
  useEffect(() => {
    if (theme !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const on = () => applyTheme("system");
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [theme]);

  const choose = (t: Theme) => {
    setTheme(t);
    applyTheme(t);
    void setThemeAction(t);
  };

  if (compact)
    return (
      <button
        type="button"
        onClick={() => choose(document.documentElement.classList.contains("dark") ? "light" : "dark")}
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
            onClick={() => choose(t)}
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
