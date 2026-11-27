// End-to-end walk-through of MOTLY with Playwright.
// Usage: start the app (npm run build && MAIL_LOG=1 npm start > server.log 2>&1 &),
// then: MOTLY_SERVER_LOG=server.log npm run test:e2e   (screenshots land in tests/.output/e2e)
const { chromium, devices } = require("playwright");
const fs = require("fs");
const path = require("path");

const BASE = process.env.MOTLY_URL || "http://localhost:3000";
const OUT = path.join(__dirname, ".output", "e2e");
fs.mkdirSync(OUT, { recursive: true });
const email = `tester${Date.now()}@example.com`;
const results = [];
const ok = (name, cond, extra = "") => {
  results.push(`${cond ? "PASS" : "FAIL"}  ${name}${extra ? " — " + extra : ""}`);
};

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1360, height: 900 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("console", (m) => m.type() === "error" && errors.push(`console: ${m.text()}`));

  // Welcome
  await page.goto(BASE + "/");
  await page.waitForTimeout(2800);
  await page.screenshot({ path: `${OUT}/01-welcome.png`, fullPage: true });
  ok("welcome shows 6 categories", (await page.locator('a[href^="/categories/"]').count()) === 6);

  // Gate
  await page.goto(BASE + "/home");
  ok("protected route redirects to login", page.url().includes("/login?next="), page.url());
  await page.screenshot({ path: `${OUT}/02-login.png` });

  // Sign up
  await page.goto(BASE + "/signup");
  await page.fill("#name", "Ava Tester");
  await page.fill("#email", email);
  await page.fill("#password", "short");
  await page.click('button[type=submit]');
  await page.waitForTimeout(600);
  ok("weak password rejected (client minLength or server)", page.url().includes("/signup"));
  await page.fill("#password", "Str0ngPassw0rd!");
  await Promise.all([page.waitForURL("**/home", { timeout: 20000 }), page.click('button[type=submit]')]);
  ok("signup lands on /home", page.url().endsWith("/home"));
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${OUT}/03-home.png`, fullPage: true });

  // Autocomplete
  await page.fill('input[aria-label="Search MOTLY"]', "gulf");
  await page.waitForTimeout(800);
  const sugg = await page.locator('[role="listbox"] [role="option"]').allInnerTexts();
  ok("autocomplete suggests Gulfstream", sugg.some((s) => /Gulfstream/i.test(s)), sugg.slice(0, 3).join(" | "));
  await page.screenshot({ path: `${OUT}/04-autocomplete.png` });

  // Search with year
  await page.goto(BASE + "/explore?q=" + encodeURIComponent("BMW M4 Competition 2025"));
  ok("explore shows best match", (await page.locator('a[href^="/m/bmw-m4-competition"]').count()) > 0);
  await page.screenshot({ path: `${OUT}/05-explore.png`, fullPage: true });

  // Machine page (EPA + NHTSA live)
  await page.goto(BASE + "/m/toyota-camry?year=2024", { timeout: 60000 });
  await page.waitForTimeout(1000);
  const camry = await page.content();
  ok("Camry page renders specs section", camry.includes("Car specifications"));
  ok("Camry has EPA source", camry.includes("fueleconomy.gov"));
  ok("Camry has NHTSA safety", camry.includes("NHTSA 5-Star Safety Ratings"));
  ok("AI-not-configured notice shown honestly", camry.includes("MOTLY AI research isn"));
  await page.screenshot({ path: `${OUT}/06-machine-camry.png`, fullPage: true });

  // Actions: favorite, compare, collection, price alert
  await page.click('button:has-text("Save")');
  await page.waitForTimeout(700);
  ok("favorite toggled", (await page.locator('button:has-text("Saved")').count()) === 1);
  await page.click('button:has-text("Compare")');
  await page.waitForTimeout(900);
  await page.click('button:has-text("Collect")');
  await page.fill('input[placeholder="New collection"]', "Daily drivers");
  await page.click('button[aria-label="Create collection"]');
  await page.waitForTimeout(800);
  ok("collection created", (await page.locator("text=Daily drivers").count()) > 0);
  await page.keyboard.press("Escape");
  await page.click('button:has-text("Price alert")');
  await page.fill('input[aria-label="Target price"]', "25000");
  await page.click('form button:has-text("Save")');
  await page.waitForTimeout(800);
  ok("price alert saved", (await page.locator("text=Alert saved").count()) > 0);

  // Where to buy (ZIP)
  await page.locator("#buy").scrollIntoViewIfNeeded();
  await page.fill('input[aria-label="ZIP or postal code"]', "90210");
  await page.click('#buy form button:has-text("Find")');
  await page.waitForTimeout(9000);
  const buyText = await page.locator("#buy").innerText();
  ok("ZIP 90210 geocoded", /Beverly Hills/i.test(buyText), "");
  ok("marketplaces listed", /Autotrader|Cars\.com|CarGurus/.test(buyText));
  await page.locator("#buy").screenshot({ path: `${OUT}/07-where-to-buy.png` });

  // Second machine → compare
  await page.goto(BASE + "/m/tesla-model-s-plaid", { timeout: 60000 });
  await page.click('button:has-text("Compare")');
  await page.waitForTimeout(900);
  await page.goto(BASE + "/compare");
  const cmp = await page.content();
  ok("compare shows both machines", cmp.includes("Toyota Camry") && cmp.includes("Tesla Model S"));
  await page.screenshot({ path: `${OUT}/08-compare.png`, fullPage: true });

  // Jet (no EPA; honest N/A)
  await page.goto(BASE + "/m/gulfstream-g700", { timeout: 60000 });
  await page.screenshot({ path: `${OUT}/09-machine-jet.png`, fullPage: false });
  ok("jet page renders jet spec labels", (await page.content()).includes("Passenger capacity"));

  // Favorites / profile
  await page.goto(BASE + "/favorites");
  ok("favorites lists Camry", (await page.content()).includes("Toyota Camry"));
  await page.screenshot({ path: `${OUT}/10-favorites.png`, fullPage: true });
  await page.goto(BASE + "/profile");
  const prof = await page.content();
  ok("profile shows search history", prof.includes("BMW M4 Competition 2025"));
  ok("profile shows price alert", prof.includes("price at or below"));
  await page.screenshot({ path: `${OUT}/11-profile.png`, fullPage: true });

  // Currency switch
  await page.selectOption('header select', "EUR");
  await page.waitForTimeout(1200);
  ok("currency persisted", (await page.locator("header select").inputValue()) === "EUR");

  // Dark mode
  await page.click('header button[aria-label="Toggle dark mode"]');
  await page.waitForTimeout(300);
  ok("dark mode applied", await page.evaluate(() => document.documentElement.classList.contains("dark")));
  await page.goto(BASE + "/m/toyota-camry?year=2024");
  await page.screenshot({ path: `${OUT}/12-machine-dark.png` });
  await page.goto(BASE + "/home");
  await page.screenshot({ path: `${OUT}/13-home-dark.png` });

  // Brand page + categories
  await page.goto(BASE + "/brand/toyota");
  ok("brand page renders", (await page.content()).includes("Toyota on MOTLY"));
  await page.goto(BASE + "/categories/jets");
  ok("category page renders", (await page.content()).includes("Popular private jets"));

  // Share page (public)
  const anon = await browser.newContext({ viewport: { width: 1200, height: 900 } });
  const ap = await anon.newPage();
  await ap.goto(BASE + "/s/toyota-camry");
  ok("share card public", (await ap.content()).includes("Join MOTLY to view"));
  await ap.screenshot({ path: `${OUT}/14-share.png` });

  // Sign out + login + forgot password
  await page.goto(BASE + "/profile");
  await Promise.all([page.waitForURL(BASE + "/", { timeout: 15000 }), page.click('button:has-text("Sign out")')]);
  ok("sign out returns to welcome", page.url() === BASE + "/");
  await page.goto(BASE + "/login");
  await page.fill("#email", email);
  await page.fill("#password", "wrong-password-1");
  await page.click("button[type=submit]");
  await page.waitForTimeout(1200);
  ok("wrong password rejected", (await page.locator("text=Email or password is incorrect").count()) === 1);
  await page.goto(BASE + "/forgot-password");
  await page.fill("#email", email);
  await page.click("button[type=submit]");
  await page.waitForTimeout(1500);
  ok("forgot password confirms", (await page.locator("text=reset link is on its way").count()) === 1);
  // Needs the server started with MAIL_LOG=1 and its output in MOTLY_SERVER_LOG.
  const log = process.env.MOTLY_SERVER_LOG && fs.existsSync(process.env.MOTLY_SERVER_LOG) ? fs.readFileSync(process.env.MOTLY_SERVER_LOG, "utf8") : "";
  const link = (log.match(/http:\/\/localhost:3000\/reset-password\?token=[\w-]+/g) || []).pop();
  ok("reset email generated (dev log)", !!link);
  if (link) {
    await page.goto(link);
    await page.fill("#password", "N3wPassw0rd!!");
    await Promise.all([page.waitForURL("**/home", { timeout: 15000 }), page.click("button[type=submit]")]);
    ok("password reset signs in", page.url().endsWith("/home"));
  }

  // Mobile
  const mob = await browser.newContext({ ...devices["iPhone 14"] });
  const mp = await mob.newPage();
  await mp.goto(BASE + "/login");
  await mp.fill("#email", email);
  await mp.fill("#password", "N3wPassw0rd!!");
  await Promise.all([mp.waitForURL("**/home", { timeout: 15000 }), mp.click("button[type=submit]")]);
  await mp.waitForTimeout(1000);
  await mp.screenshot({ path: `${OUT}/15-mobile-home.png`, fullPage: false });
  ok("mobile bottom nav visible", await mp.locator('nav[aria-label="Main"] >> text=Favorites').last().isVisible());
  const overflow = await mp.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  ok("no horizontal scroll on mobile home", overflow <= 1, `overflow=${overflow}`);
  await mp.goto(BASE + "/m/toyota-camry?year=2024");
  await mp.waitForTimeout(800);
  const overflow2 = await mp.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  ok("no horizontal scroll on mobile machine page", overflow2 <= 1, `overflow=${overflow2}`);
  await mp.screenshot({ path: `${OUT}/16-mobile-machine.png`, fullPage: false });
  const mw = await browser.newContext({ ...devices["iPhone 14"] });
  const mwp = await mw.newPage();
  await mwp.goto(BASE + "/");
  await mwp.waitForTimeout(2800);
  await mwp.screenshot({ path: `${OUT}/17-mobile-welcome.png`, fullPage: false });

  console.log(results.join("\n"));
  console.log("\nBrowser errors:\n" + (errors.length ? [...new Set(errors)].slice(0, 20).join("\n") : "(none)"));
  await browser.close();
})().catch((e) => {
  console.log(results.join("\n"));
  console.error("E2E crashed:", e);
  process.exit(1);
});
