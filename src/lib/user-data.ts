import "server-only";
import { all, get, now, run } from "./db";
import { newId } from "./ids";

/* -------------------------------- favorites -------------------------------- */

export async function favoriteSlugs(userId: string): Promise<string[]> {
  const rows = await all<{ slug: string }>("SELECT slug FROM favorites WHERE user_id = ? ORDER BY created_at DESC", [userId]);
  return rows.map((r) => r.slug);
}

export async function isFavorite(userId: string, slug: string) {
  return !!(await get("SELECT 1 AS x FROM favorites WHERE user_id = ? AND slug = ?", [userId, slug]));
}

export async function toggleFavorite(userId: string, slug: string): Promise<boolean> {
  if (await isFavorite(userId, slug)) {
    await run("DELETE FROM favorites WHERE user_id = ? AND slug = ?", [userId, slug]);
    return false;
  }
  await run("INSERT INTO favorites (user_id, slug, created_at) VALUES (?, ?, ?)", [userId, slug, now()]);
  return true;
}

/* ------------------------------- collections ------------------------------- */

export type Collection = { id: string; name: string; created_at: number; slugs: string[] };

export async function collections(userId: string): Promise<Collection[]> {
  const cols = await all<{ id: string; name: string; created_at: number }>(
    "SELECT id, name, created_at FROM collections WHERE user_id = ? ORDER BY created_at DESC",
    [userId],
  );
  const items = await all<{ collection_id: string; slug: string }>(
    "SELECT ci.collection_id, ci.slug FROM collection_items ci JOIN collections c ON c.id = ci.collection_id WHERE c.user_id = ? ORDER BY ci.added_at DESC",
    [userId],
  );
  return cols.map((c) => ({ ...c, slugs: items.filter((i) => i.collection_id === c.id).map((i) => i.slug) }));
}

export async function createCollection(userId: string, name: string) {
  const id = newId();
  await run("INSERT INTO collections (id, user_id, name, created_at) VALUES (?, ?, ?, ?)", [id, userId, name.slice(0, 60), now()]);
  return id;
}

async function ownsCollection(userId: string, id: string) {
  return !!(await get("SELECT 1 AS x FROM collections WHERE id = ? AND user_id = ?", [id, userId]));
}

export async function renameCollection(userId: string, id: string, name: string) {
  await run("UPDATE collections SET name = ? WHERE id = ? AND user_id = ?", [name.slice(0, 60), id, userId]);
}

export async function deleteCollection(userId: string, id: string) {
  if (!(await ownsCollection(userId, id))) return;
  await run("DELETE FROM collection_items WHERE collection_id = ?", [id]);
  await run("DELETE FROM collections WHERE id = ?", [id]);
}

export async function toggleCollectionItem(userId: string, id: string, slug: string): Promise<boolean> {
  if (!(await ownsCollection(userId, id))) return false;
  const exists = await get("SELECT 1 AS x FROM collection_items WHERE collection_id = ? AND slug = ?", [id, slug]);
  if (exists) {
    await run("DELETE FROM collection_items WHERE collection_id = ? AND slug = ?", [id, slug]);
    return false;
  }
  await run("INSERT INTO collection_items (collection_id, slug, added_at) VALUES (?, ?, ?)", [id, slug, now()]);
  return true;
}

/* ---------------------------- history and views ---------------------------- */

export async function recordSearch(userId: string, query: string) {
  const q = query.trim().slice(0, 200);
  if (!q) return;
  const recent = await get<{ query: string }>(
    "SELECT query FROM search_history WHERE user_id = ? ORDER BY created_at DESC LIMIT 1",
    [userId],
  );
  if (recent?.query.toLowerCase() === q.toLowerCase()) return;
  await run("INSERT INTO search_history (id, user_id, query, created_at) VALUES (?, ?, ?, ?)", [newId(), userId, q, now()]);
}

export async function searchHistory(userId: string, limit = 30) {
  return all<{ id: string; query: string; created_at: number }>(
    "SELECT id, query, created_at FROM search_history WHERE user_id = ? ORDER BY created_at DESC LIMIT ?",
    [userId, limit],
  );
}

export async function clearSearchHistory(userId: string, id?: string) {
  if (id) await run("DELETE FROM search_history WHERE user_id = ? AND id = ?", [userId, id]);
  else await run("DELETE FROM search_history WHERE user_id = ?", [userId]);
}

export async function recordView(userId: string, slug: string) {
  await run(
    "INSERT INTO views (user_id, slug, viewed_at) VALUES (?, ?, ?) ON CONFLICT(user_id, slug) DO UPDATE SET viewed_at = excluded.viewed_at",
    [userId, slug, now()],
  );
}

export async function recentlyViewed(userId: string, limit = 12) {
  const rows = await all<{ slug: string }>("SELECT slug FROM views WHERE user_id = ? ORDER BY viewed_at DESC LIMIT ?", [userId, limit]);
  return rows.map((r) => r.slug);
}

/** Trending = most-viewed machines across MOTLY in the last 7 days (real activity only). */
export async function trendingSlugs(limit = 8) {
  const rows = await all<{ slug: string; n: number }>(
    "SELECT slug, COUNT(*) AS n FROM views WHERE viewed_at > ? GROUP BY slug ORDER BY n DESC LIMIT ?",
    [now() - 7 * 86400 * 1000, limit],
  );
  return rows;
}

/** Popular searches across MOTLY in the last 30 days. */
export async function popularSearches(limit = 10) {
  return all<{ query: string; n: number }>(
    "SELECT LOWER(query) AS query, COUNT(DISTINCT user_id) AS n FROM search_history WHERE created_at > ? GROUP BY LOWER(query) ORDER BY n DESC, MAX(created_at) DESC LIMIT ?",
    [now() - 30 * 86400 * 1000, limit],
  );
}

/* --------------------------------- alerts --------------------------------- */

export type Alert = {
  id: string;
  type: "price" | "new_model";
  slug: string | null;
  brand: string | null;
  target_price: number | null;
  currency: string | null;
  active: number;
  state_json: string | null;
  created_at: number;
  last_checked_at: number | null;
};

export async function alerts(userId: string) {
  return all<Alert>("SELECT * FROM alerts WHERE user_id = ? ORDER BY created_at DESC", [userId]);
}

export async function createAlert(
  userId: string,
  a: { type: "price"; slug: string; target: number; currency: string } | { type: "new_model"; brand: string },
) {
  if (a.type === "price") {
    await run("DELETE FROM alerts WHERE user_id = ? AND type = 'price' AND slug = ?", [userId, a.slug]);
    await run("INSERT INTO alerts (id, user_id, type, slug, target_price, currency, created_at) VALUES (?, ?, 'price', ?, ?, ?, ?)", [
      newId(),
      userId,
      a.slug,
      a.target,
      a.currency,
      now(),
    ]);
  } else {
    const exists = await get("SELECT 1 AS x FROM alerts WHERE user_id = ? AND type = 'new_model' AND brand = ?", [userId, a.brand]);
    if (!exists)
      await run("INSERT INTO alerts (id, user_id, type, brand, created_at) VALUES (?, ?, 'new_model', ?, ?)", [newId(), userId, a.brand, now()]);
  }
}

export async function deleteAlert(userId: string, id: string) {
  await run("DELETE FROM alerts WHERE user_id = ? AND id = ?", [userId, id]);
}

/* ------------------------------ notifications ------------------------------ */

export async function notify(userId: string, title: string, body: string, link?: string) {
  await run("INSERT INTO notifications (id, user_id, title, body, link, created_at) VALUES (?, ?, ?, ?, ?, ?)", [
    newId(),
    userId,
    title,
    body,
    link ?? null,
    now(),
  ]);
}

export async function notifications(userId: string, limit = 20) {
  return all<{ id: string; title: string; body: string; link: string | null; created_at: number; read_at: number | null }>(
    "SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT ?",
    [userId, limit],
  );
}

export async function unreadCount(userId: string) {
  const r = await get<{ n: number }>("SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND read_at IS NULL", [userId]);
  return r?.n ?? 0;
}

export async function markNotificationsRead(userId: string) {
  await run("UPDATE notifications SET read_at = ? WHERE user_id = ? AND read_at IS NULL", [now(), userId]);
}

/* --------------------------------- reviews --------------------------------- */

export type Review = {
  id: string;
  user_id: string;
  author: string;
  rating: number;
  title: string;
  body: string;
  ownership: string | null;
  created_at: number;
};

export async function reviewsFor(slug: string) {
  return all<Review>(
    "SELECT r.id, r.user_id, COALESCE(NULLIF(u.name, ''), 'MOTLY member') AS author, r.rating, r.title, r.body, r.ownership, r.created_at FROM reviews r JOIN users u ON u.id = r.user_id WHERE r.slug = ? ORDER BY r.created_at DESC LIMIT 50",
    [slug],
  );
}

export async function upsertReview(userId: string, slug: string, rating: number, title: string, body: string, ownership: string | null) {
  await run(
    `INSERT INTO reviews (id, user_id, slug, rating, title, body, ownership, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(user_id, slug) DO UPDATE SET rating = excluded.rating, title = excluded.title, body = excluded.body, ownership = excluded.ownership, created_at = excluded.created_at`,
    [newId(), userId, slug, rating, title.slice(0, 120), body.slice(0, 4000), ownership, now()],
  );
}

export async function deleteReview(userId: string, slug: string) {
  await run("DELETE FROM reviews WHERE user_id = ? AND slug = ?", [userId, slug]);
}
