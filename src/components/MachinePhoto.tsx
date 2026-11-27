"use client";

import { useEffect, useRef, useState } from "react";
import { Bike, Car, Plane, Ship, Truck, Zap } from "lucide-react";
import type { CategoryId } from "@/lib/categories";

const ICONS = { cars: Car, electric: Zap, motorcycles: Bike, trucks: Truck, jets: Plane, yachts: Ship } as const;

/**
 * Remote photo with a calm, on-brand fallback when there's no licensed image
 * or the image host refuses the request (rate limits, hotlink rules, offline).
 */
export function MachinePhoto({
  src,
  alt,
  category,
  className = "",
  eager = false,
  tone = "light",
}: {
  src: string | null | undefined;
  alt: string;
  category: CategoryId;
  className?: string;
  eager?: boolean;
  tone?: "light" | "dark";
}) {
  const [failed, setFailed] = useState(false);
  const img = useRef<HTMLImageElement>(null);
  // An image can fail before React hydrates (onError never fires) — check on mount.
  useEffect(() => {
    const el = img.current;
    if (el && el.complete && el.naturalWidth === 0) setFailed(true);
  }, [src]);
  if (!src || failed) {
    const Icon = ICONS[category];
    const dark = tone === "dark";
    return (
      <div className={`${/\b(absolute|fixed)\b/.test(className) ? "" : "relative"} grid place-items-center overflow-hidden ${dark ? "bg-[#111113]" : "bg-surface"} ${className}`} role="img" aria-label={alt}>
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: `radial-gradient(circle at 1px 1px, ${dark ? "rgba(255,255,255,0.09)" : "var(--line-strong)"} 1px, transparent 0)`,
            backgroundSize: "18px 18px",
            opacity: dark ? 1 : 0.5,
          }}
        />
        {dark && <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-[#d2ae6c]/10 blur-3xl" />}
        <Icon size={dark ? 56 : 44} strokeWidth={1} className={`relative ${dark ? "text-[#d2ae6c]/70" : "text-line-strong"}`} />
      </div>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={img}
      src={src}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`bg-surface object-cover ${className}`}
    />
  );
}
