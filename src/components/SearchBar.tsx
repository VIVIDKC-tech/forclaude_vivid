"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Clock, Factory, LayoutGrid, Search, Sparkles, X } from "lucide-react";

type Suggestion =
  | { type: "machine"; slug: string; label: string; sub: string; year: number | null }
  | { type: "brand"; slug: string; label: string; sub: string }
  | { type: "category"; slug: string; label: string; sub: string }
  | { type: "query"; label: string; sub: string };

function hrefFor(s: Suggestion) {
  switch (s.type) {
    case "machine":
      return `/m/${s.slug}${s.year ? `?year=${s.year}` : ""}`;
    case "brand":
      return `/brand/${encodeURIComponent(s.slug.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""))}`;
    case "category":
      return `/categories/${s.slug}`;
    case "query":
      return `/explore?q=${encodeURIComponent(s.label)}`;
  }
}

function useSuggestions(q: string) {
  const [items, setItems] = useState<Suggestion[]>([]);
  useEffect(() => {
    const query = q.trim();
    if (!query) {
      setItems([]);
      return;
    }
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search/suggest?q=${encodeURIComponent(query)}`, { signal: ctrl.signal });
        if (res.ok) setItems(((await res.json()) as { items: Suggestion[] }).items);
      } catch {
        /* aborted */
      }
    }, 120);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q]);
  return items;
}

function Icon({ s }: { s: Suggestion }) {
  const cls = "shrink-0 text-muted";
  if (s.type === "brand") return <Factory size={16} className={cls} />;
  if (s.type === "category") return <LayoutGrid size={16} className={cls} />;
  if (s.type === "query") return s.sub === "Recent search" ? <Clock size={16} className={cls} /> : <Sparkles size={16} className="shrink-0 text-gold" />;
  return <Search size={16} className={cls} />;
}

export function SearchBox({
  size = "lg",
  autoFocus = false,
  recent = [],
  placeholder = "Search any car, bike, truck, jet or yacht — or describe what you need",
  onDone,
  initial = "",
}: {
  size?: "lg" | "md";
  autoFocus?: boolean;
  recent?: string[];
  placeholder?: string;
  onDone?: () => void;
  initial?: string;
}) {
  const router = useRouter();
  const [q, setQ] = useState(initial);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const listId = useId();
  const remote = useSuggestions(q);
  const wrap = useRef<HTMLDivElement>(null);
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 640px)");
    const on = () => setNarrow(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  const items: Suggestion[] = q.trim()
    ? [...remote, { type: "query", label: q.trim(), sub: "Ask MOTLY AI" }]
    : recent.slice(0, 6).map((r) => ({ type: "query" as const, label: r, sub: "Recent search" }));

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  const go = (href: string) => {
    setOpen(false);
    onDone?.();
    router.push(href);
  };

  const submit = () => {
    if (active >= 0 && items[active]) return go(hrefFor(items[active]));
    if (q.trim()) go(`/explore?q=${encodeURIComponent(q.trim())}`);
  };

  const big = size === "lg";
  return (
    <div ref={wrap} className="relative w-full">
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className={`group flex items-center gap-3 rounded-full border bg-elevated transition-[border-color,box-shadow] ${
          open && items.length ? "border-gold shadow-soft" : "border-line hover:border-line-strong"
        } ${big ? "h-16 pl-6 pr-2" : "h-12 pl-4 pr-1.5"}`}
      >
        <Sparkles size={big ? 20 : 17} className="shrink-0 text-gold" aria-hidden="true" />
        <input
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
            setActive(-1);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setOpen(true);
              setActive((a) => Math.min(a + 1, items.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActive((a) => Math.max(a - 1, -1));
            } else if (e.key === "Escape") {
              setOpen(false);
            }
          }}
          autoFocus={autoFocus}
          placeholder={narrow ? "Search any machine…" : placeholder}
          aria-label="Search MOTLY"
          role="combobox"
          aria-expanded={open && items.length > 0}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
          className={`min-w-0 flex-1 bg-transparent text-ink outline-none placeholder:text-muted ${big ? "text-[16px] sm:text-[17px]" : "text-[15px]"}`}
        />
        {q && (
          <button type="button" onClick={() => setQ("")} className="rounded-full p-1.5 text-muted hover:text-ink" aria-label="Clear search">
            <X size={16} />
          </button>
        )}
        <button type="submit" className={`btn-primary shrink-0 ${big ? "h-12 px-6" : "h-9 px-4 text-[13px]"}`}>
          Search
        </button>
      </form>
      {open && items.length > 0 && (
        <ul
          id={listId}
          role="listbox"
          className="absolute inset-x-0 top-[calc(100%+8px)] z-50 overflow-hidden rounded-2xl border border-line bg-elevated py-2 shadow-soft"
        >
          {items.map((s, i) => (
            <li key={`${s.type}-${s.label}-${i}`} id={`${listId}-${i}`} role="option" aria-selected={i === active}>
              <button
                type="button"
                onMouseEnter={() => setActive(i)}
                onClick={() => go(hrefFor(s))}
                className={`flex w-full items-center gap-3 px-5 py-2.5 text-left text-[14px] ${i === active ? "bg-surface" : ""}`}
              >
                <Icon s={s} />
                <span className="min-w-0 flex-1 truncate">
                  {s.type === "query" && s.sub === "Ask MOTLY AI" ? (
                    <>
                      Search everything for <span className="font-medium">“{s.label}”</span>
                    </>
                  ) : (
                    s.label
                  )}
                </span>
                <span className="shrink-0 text-[12px] text-muted">{s.sub}</span>
                <ArrowUpRight size={14} className="shrink-0 text-muted" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Header: a compact trigger that opens a full search sheet. */
export function HeaderSearch() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen(true);
      }
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex h-9 items-center gap-2 rounded-full border border-line px-3 text-[13px] text-muted transition-colors hover:border-line-strong hover:text-ink sm:w-56"
        aria-label="Search"
      >
        <Search size={16} />
        <span className="hidden sm:inline">Search machines…</span>
        <kbd className="ml-auto hidden rounded border border-line px-1.5 text-[10px] sm:inline">⌘K</kbd>
      </button>
      {open && (
        <div className="fixed inset-0 z-[60] bg-bg/70 backdrop-blur-sm" onClick={() => setOpen(false)}>
          <div className="container-x pt-[12vh]" onClick={(e) => e.stopPropagation()}>
            <div className="mx-auto max-w-2xl">
              <SearchBox autoFocus onDone={() => setOpen(false)} />
              <p className="mt-3 text-center text-[12px] text-muted">Try “Gulfstream G700”, “BMW M4 2025” or “quiet electric SUV with seven seats”.</p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
