// Captures the theme and category animations mid-motion (desktop + mobile).
// Usage: with the app running, npm run test:visual  (output in tests/.output/visual)
const { chromium, devices } = require("playwright");
const OUT = __dirname + "/.output/visual";
const BASE = process.env.MOTLY_URL || "http://localhost:3000";
require("fs").mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1360, height: 900 } });
  const p = await ctx.newPage();
  const errs = [];
  p.on("pageerror", (e) => errs.push(e.message));
  await p.goto(BASE + "/");
  await p.waitForTimeout(2900);
  await p.screenshot({ path: `${OUT}/a-welcome.png` });
  // hover the first category card mid-animation
  const card = p.locator('a[href="/categories/cars"]').first();
  await card.scrollIntoViewIfNeeded();
  await card.hover();
  await p.waitForTimeout(420);
  await p.screenshot({ path: `${OUT}/b-card-hover-cars.png`, clip: await card.boundingBox() });
  for (const id of ["electric", "motorcycles", "trucks", "jets", "yachts"]) {
    const c = p.locator(`a[href="/categories/${id}"]`).first();
    await c.hover();
    await p.waitForTimeout(500);
    const bb = await c.boundingBox();
    await p.screenshot({ path: `${OUT}/b-card-hover-${id}.png`, clip: { x: bb.x, y: bb.y + bb.height - 110, width: bb.width, height: 110 } });
  }
  // sign up, then home + theme transition
  await p.goto(BASE + "/signup");
  await p.fill("#name", "Vee");
  await p.fill("#email", `v${Date.now()}@example.com`);
  await p.fill("#password", "Str0ngPassw0rd!");
  await Promise.all([p.waitForURL("**/home"), p.click("button[type=submit]")]);
  await p.waitForTimeout(800);
  await p.screenshot({ path: `${OUT}/c-home-cream.png` });
  const tile = p.locator('main a[href="/categories/jets"]').first();
  await tile.hover();
  await p.waitForTimeout(600);
  await p.screenshot({ path: `${OUT}/d-home-tiles-hover.png`, clip: { x: 0, y: (await tile.boundingBox()).y - 20, width: 1360, height: 160 } });
  await p.mouse.move(10, 10);
  const vt = await p.evaluate(() => typeof document.startViewTransition);
  await p.click('header button[aria-label="Toggle dark mode"]');
  await p.waitForTimeout(330);
  await p.screenshot({ path: `${OUT}/e-theme-transition-mid.png` });
  await p.waitForTimeout(900);
  await p.screenshot({ path: `${OUT}/f-home-dark.png` });
  await p.goto(BASE + "/categories/jets");
  await p.waitForTimeout(1200);
  await p.screenshot({ path: `${OUT}/g-category-hero-dark.png` });
  await p.click('header button[aria-label="Toggle dark mode"]');
  await p.waitForTimeout(1200);
  await p.goto(BASE + "/m/toyota-camry?year=2024");
  await p.waitForTimeout(800);
  await p.screenshot({ path: `${OUT}/h-machine-cream.png` });
  const mob = await b.newContext({ ...devices["iPhone 14"] });
  const m = await mob.newPage();
  await m.goto(BASE + "/");
  await m.waitForTimeout(2900);
  await m.evaluate(() => window.scrollTo(0, 900));
  await m.waitForTimeout(700);
  const played = await m.evaluate(() => document.querySelectorAll("[data-play]").length);
  await m.screenshot({ path: `${OUT}/i-mobile-cards.png` });
  console.log({ viewTransitionAPI: vt, mobileCardsPlaying: played, errors: errs });
  await b.close();
})();
