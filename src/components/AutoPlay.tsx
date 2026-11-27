"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * Touch screens have no hover, so category cards play their animation once
 * when they scroll into view: elements with [data-autoplay] get [data-play]
 * for a couple of seconds.
 */
export function AutoPlay() {
  const pathname = usePathname();
  useEffect(() => {
    if (!window.matchMedia("(hover: none)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          const el = e.target as HTMLElement;
          io.unobserve(el);
          timers.push(
            setTimeout(() => {
              el.setAttribute("data-play", "");
              timers.push(setTimeout(() => el.removeAttribute("data-play"), 2600));
            }, 150),
          );
        }
      },
      { threshold: 0.6 },
    );
    document.querySelectorAll("[data-autoplay]").forEach((el) => io.observe(el));
    return () => {
      io.disconnect();
      timers.forEach(clearTimeout);
    };
  }, [pathname]);
  return null;
}
