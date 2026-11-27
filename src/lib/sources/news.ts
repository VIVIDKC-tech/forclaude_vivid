import "server-only";
import { XMLParser } from "fast-xml-parser";
import { cached, fetchText } from "../http";

export type NewsItem = {
  title: string;
  url: string;
  publisher: string | null;
  publishedAt: string | null;
};

type RssItem = {
  title?: string;
  link?: string;
  pubDate?: string;
  source?: string | { "#text"?: string };
};

/** Headlines from Google News RSS. Links go to the original publishers. */
export async function newsFor(query: string, limit = 6): Promise<NewsItem[]> {
  const res = await cached(`news:${query.toLowerCase()}`, 2 * 3600, async () => {
    const url = `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=en-US&gl=US&ceid=US:en`;
    const xml = await fetchText(url, { timeoutMs: 8000 });
    const parsed = new XMLParser({ ignoreAttributes: false }).parse(xml) as {
      rss?: { channel?: { item?: RssItem | RssItem[] } };
    };
    const raw = parsed.rss?.channel?.item;
    const items = Array.isArray(raw) ? raw : raw ? [raw] : [];
    return items.slice(0, 20).map((i) => {
      const publisher = typeof i.source === "string" ? i.source : (i.source?.["#text"] ?? null);
      let title = String(i.title ?? "");
      if (publisher && title.endsWith(` - ${publisher}`)) title = title.slice(0, -(publisher.length + 3));
      return {
        title,
        url: String(i.link ?? ""),
        publisher,
        publishedAt: i.pubDate ? new Date(i.pubDate).toISOString() : null,
      };
    });
  });
  return (res ?? []).filter((n) => n.url.startsWith("https://")).slice(0, limit);
}
