"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { batch, get, run } from "@/lib/db";
import { hashPassword, passwordProblem, verifyPassword } from "@/lib/auth/password";
import { destroyAllSessions, destroySession, getCurrentUser, requireUser } from "@/lib/auth/session";
import { CURRENCY_CODES } from "@/lib/sources/fx";
import { BRANDS } from "@/lib/catalog";
import * as data from "@/lib/user-data";

const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,79}$/;
const cookieOpts = { path: "/", sameSite: "lax" as const, maxAge: 365 * 86400 };

function validSlug(s: unknown): s is string {
  return typeof s === "string" && SLUG_RE.test(s);
}

export async function toggleFavoriteAction(slug: string) {
  const user = await requireUser();
  if (!validSlug(slug)) return false;
  const on = await data.toggleFavorite(user.id, slug);
  revalidatePath("/favorites");
  return on;
}

export async function createCollectionAction(name: string, slug?: string) {
  const user = await requireUser();
  const clean = name.trim().slice(0, 60);
  if (!clean) return null;
  const id = await data.createCollection(user.id, clean);
  if (slug && validSlug(slug)) await data.toggleCollectionItem(user.id, id, slug);
  revalidatePath("/favorites");
  return id;
}

export async function toggleCollectionItemAction(collectionId: string, slug: string) {
  const user = await requireUser();
  if (!validSlug(slug)) return false;
  const on = await data.toggleCollectionItem(user.id, collectionId, slug);
  revalidatePath("/favorites");
  return on;
}

export async function renameCollectionAction(collectionId: string, name: string) {
  const user = await requireUser();
  if (name.trim()) await data.renameCollection(user.id, collectionId, name.trim());
  revalidatePath("/favorites");
}

export async function deleteCollectionAction(collectionId: string) {
  const user = await requireUser();
  await data.deleteCollection(user.id, collectionId);
  revalidatePath("/favorites");
}

export async function setCurrencyAction(code: string) {
  if (!CURRENCY_CODES.has(code)) return;
  const user = await getCurrentUser();
  if (user) await run("UPDATE users SET currency = ? WHERE id = ?", [code, user.id]);
  (await cookies()).set("motly_currency", code, cookieOpts);
  revalidatePath("/", "layout");
}

export async function setThemeAction(theme: string) {
  if (!["light", "dark", "system"].includes(theme)) return;
  const user = await getCurrentUser();
  if (user) await run("UPDATE users SET theme = ? WHERE id = ?", [theme, user.id]);
  (await cookies()).set("motly_theme", theme, cookieOpts);
}

/* ----------------------------------- compare ----------------------------------- */

export async function getCompareList(): Promise<string[]> {
  const raw = (await cookies()).get("motly_compare")?.value ?? "";
  return raw.split(",").filter(validSlug).slice(0, 4);
}

export async function addToCompareAction(slug: string, go = false) {
  await requireUser();
  if (!validSlug(slug)) return { list: await getCompareList(), full: false };
  const list = await getCompareList();
  let full = false;
  if (!list.includes(slug)) {
    if (list.length >= 4) full = true;
    else list.push(slug);
  }
  (await cookies()).set("motly_compare", list.join(","), cookieOpts);
  if (go) redirect(`/compare?m=${list.join(",")}`);
  return { list, full };
}

export async function removeFromCompareAction(slug: string) {
  const list = (await getCompareList()).filter((s) => s !== slug);
  (await cookies()).set("motly_compare", list.join(","), cookieOpts);
  redirect(list.length ? `/compare?m=${list.join(",")}` : "/compare");
}

export async function clearCompareAction() {
  (await cookies()).delete("motly_compare");
  redirect("/compare");
}

/* ------------------------------------ alerts ------------------------------------ */

export async function createPriceAlertAction(slug: string, target: number, currency: string) {
  const user = await requireUser();
  if (!validSlug(slug) || !(target > 0) || !CURRENCY_CODES.has(currency)) return { error: "Enter a valid target price." };
  await data.createAlert(user.id, { type: "price", slug, target, currency });
  revalidatePath("/profile");
  return { ok: true };
}

export async function createModelAlertAction(brand: string) {
  const user = await requireUser();
  const b = BRANDS.find((x) => x.toLowerCase() === brand.toLowerCase()) ?? brand.trim().slice(0, 60);
  if (!b) return { error: "Choose a manufacturer." };
  await data.createAlert(user.id, { type: "new_model", brand: b });
  revalidatePath("/profile");
  return { ok: true };
}

export async function deleteAlertAction(id: string) {
  const user = await requireUser();
  await data.deleteAlert(user.id, id);
  revalidatePath("/profile");
}

export async function markNotificationsReadAction() {
  const user = await requireUser();
  await data.markNotificationsRead(user.id);
  revalidatePath("/profile");
}

/* ------------------------------------ reviews ------------------------------------ */

export async function reviewAction(_: unknown, fd: FormData) {
  const user = await requireUser();
  const slug = String(fd.get("slug") ?? "");
  const rating = Number(fd.get("rating"));
  const title = String(fd.get("title") ?? "").trim();
  const body = String(fd.get("body") ?? "").trim();
  const ownership = String(fd.get("ownership") ?? "").trim() || null;
  if (!validSlug(slug)) return { error: "Unknown machine." };
  if (!(rating >= 1 && rating <= 5)) return { error: "Choose a rating from 1 to 5." };
  if (title.length < 3 || body.length < 20) return { error: "Add a title and at least a couple of sentences." };
  await data.upsertReview(user.id, slug, Math.round(rating), title, body, ownership);
  revalidatePath(`/m/${slug}`);
  return { ok: "Thanks — your review is live." };
}

export async function deleteReviewAction(slug: string) {
  const user = await requireUser();
  await data.deleteReview(user.id, slug);
  revalidatePath(`/m/${slug}`);
}

/* ------------------------------------ profile ------------------------------------ */

export async function clearHistoryAction(id?: string) {
  const user = await requireUser();
  await data.clearSearchHistory(user.id, id);
  revalidatePath("/profile");
}

export async function updateProfileAction(_: unknown, fd: FormData) {
  const user = await requireUser();
  const name = String(fd.get("name") ?? "").trim().slice(0, 80);
  const location = String(fd.get("home_location") ?? "").trim().slice(0, 120) || null;
  await run("UPDATE users SET name = ?, home_location = ? WHERE id = ?", [name, location, user.id]);
  revalidatePath("/profile");
  return { ok: "Profile saved." };
}

export async function changePasswordAction(_: unknown, fd: FormData) {
  const user = await requireUser();
  const current = String(fd.get("current") ?? "");
  const next = String(fd.get("password") ?? "");
  const row = await get<{ password_hash: string | null }>("SELECT password_hash FROM users WHERE id = ?", [user.id]);
  if (row?.password_hash && !(await verifyPassword(current, row.password_hash))) return { error: "Current password is incorrect." };
  const problem = passwordProblem(next);
  if (problem) return { error: problem };
  await run("UPDATE users SET password_hash = ? WHERE id = ?", [await hashPassword(next), user.id]);
  return { ok: "Password updated." };
}

export async function signOutEverywhereAction() {
  const user = await requireUser();
  await destroyAllSessions(user.id);
  await destroySession();
  redirect("/login");
}

export async function deleteAccountAction(_: unknown, fd: FormData) {
  const user = await requireUser();
  if (String(fd.get("confirm") ?? "").trim().toLowerCase() !== user.email.toLowerCase()) return { error: "Type your email exactly to confirm." };
  // Explicit deletes so this works even where SQLite foreign-key cascades are off.
  await batch([
    { sql: "DELETE FROM collection_items WHERE collection_id IN (SELECT id FROM collections WHERE user_id = ?)", args: [user.id] },
    ...["collections", "favorites", "search_history", "views", "alerts", "notifications", "reviews", "password_resets", "sessions"].map((t) => ({
      sql: `DELETE FROM ${t} WHERE user_id = ?`,
      args: [user.id],
    })),
    { sql: "DELETE FROM users WHERE id = ?", args: [user.id] },
  ]);
  (await cookies()).delete("motly_session");
  redirect("/");
}
