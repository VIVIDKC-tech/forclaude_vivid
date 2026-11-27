import "server-only";
import { CATEGORIES, type CategoryId } from "./categories";
import { withTimeout } from "./http";
import { wikiSummary } from "./sources/wikipedia";
import type { MachineImage } from "./types";

/** Category cover photos from Wikimedia Commons (via each category's representative Wikipedia article). */
export async function categoryCovers(timeoutMs = 4000): Promise<Record<CategoryId, MachineImage | null>> {
  const entries = await Promise.all(
    CATEGORIES.map(async (c) => {
      const find = async () => {
        for (const title of c.coverArticles) {
          const s = await wikiSummary(title).catch(() => null);
          if (s?.image) return s.image;
        }
        return null;
      };
      return [c.id, await withTimeout(find(), timeoutMs, null)] as const;
    }),
  );
  return Object.fromEntries(entries) as Record<CategoryId, MachineImage | null>;
}
