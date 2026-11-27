import { Bike, Car, Plane, Ship, Truck, Zap } from "lucide-react";
import type { CategoryId } from "@/lib/categories";

const ICONS = { cars: Car, electric: Zap, motorcycles: Bike, trucks: Truck, jets: Plane, yachts: Ship } as const;

/**
 * Animated category emblem. Each category has its own motion:
 * cars drive off with speed lines, EVs charge, motorcycles pop a wheelie,
 * trucks rumble and puff exhaust, jets take off with a contrail, yachts bob on a wave.
 *
 * Plays while its `.group` ancestor is hovered/focused, when an ancestor has
 * `data-play` (set on touch screens as cards scroll into view), or always with `loop`.
 */
export function CategoryGlyph({
  id,
  size = 22,
  loop = false,
  badge = false,
  className = "",
}: {
  id: CategoryId;
  size?: number;
  loop?: boolean;
  badge?: boolean;
  className?: string;
}) {
  const Icon = ICONS[id];
  const box = Math.round(size * (badge ? 2 : 1.6));
  return (
    <span
      aria-hidden="true"
      className={`glyph glyph-${id} ${loop ? "glyph-loop" : ""} ${badge ? "glyph-badge" : ""} ${className}`}
      style={{ width: box, height: box, ["--g" as string]: `${size}px` }}
    >
      <span className="glyph-fx">
        {(id === "cars" || id === "motorcycles") && (
          <>
            <i className="fx-line" style={{ top: "38%", width: "34%" }} />
            <i className="fx-line" style={{ top: "52%", width: "46%", animationDelay: "0.12s" }} />
            {id === "cars" && <i className="fx-line" style={{ top: "66%", width: "28%", animationDelay: "0.24s" }} />}
          </>
        )}
        {id === "electric" && (
          <>
            <i className="fx-ring" />
            <i className="fx-ring" style={{ animationDelay: "0.45s" }} />
          </>
        )}
        {id === "trucks" && (
          <>
            <i className="fx-puff" style={{ bottom: "26%" }} />
            <i className="fx-puff" style={{ bottom: "30%", animationDelay: "0.35s" }} />
            <i className="fx-puff" style={{ bottom: "24%", animationDelay: "0.7s" }} />
          </>
        )}
        {id === "jets" && <i className="fx-trail" />}
        {id === "yachts" && (
          <svg className="fx-wave" viewBox="0 0 80 8" preserveAspectRatio="none">
            <path d="M0 4 Q5 0 10 4 T20 4 T30 4 T40 4 T50 4 T60 4 T70 4 T80 4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          </svg>
        )}
      </span>
      <Icon size={size} strokeWidth={1.5} className="glyph-icon" />
    </span>
  );
}
