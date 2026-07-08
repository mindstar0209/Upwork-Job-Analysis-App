/**
 * Local Upwork scraper — drives YOUR own logged-in Chrome (Playwright) at a
 * human pace and imports job tiles into the app's SQLite DB.
 *
 *   npm run scrape -- "react developer"
 *   PAGES=5 npm run scrape -- "next.js"        # scrape 5 result pages
 *
 * ⚠️  This automates access to your own Upwork account. It violates Upwork's
 *     Terms of Service and the risk is YOUR account — keep volume low and
 *     occasional. Selectors may need updating when Upwork changes their markup.
 */
import { chromium, type BrowserContext, type Page } from "playwright-core";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import path from "node:path";
import fs from "node:fs";
import readline from "node:readline";
import * as schema from "../src/db/schema";
import { parseTile, type ScrapedTile } from "../src/lib/scrape-parse";
import { createJobImporter } from "./db-upsert";
import { CHROME_ARGS, waitPastChallenge } from "./browser";

const query = process.argv.slice(2).join(" ").trim() || "react developer";
const MAX_PAGES = Math.max(1, Number(process.env.PAGES || 3));
const HEADLESS = process.env.HEADLESS === "1";
const dataDir = path.join(process.cwd(), "data");
const userDataDir = path.join(dataDir, "upwork-profile");
if (!fs.existsSync(userDataDir)) fs.mkdirSync(userDataDir, { recursive: true });

const sqlite = new Database(path.join(dataDir, "app.db"));
sqlite.pragma("foreign_keys = ON");
const db = drizzle(sqlite, { schema });
const { importParsed } = createJobImporter(db);

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const jitter = (base: number) => base + Math.floor(Math.random() * base);

function waitForEnter(prompt: string): Promise<void> {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => rl.question(prompt, () => (rl.close(), resolve())));
}

const TILE_SELECTORS = [
  '[data-test="JobTile"]',
  'article[data-test="JobTile"]',
  'section[data-test="JobTile"]',
  'article.job-tile',
  '[data-ev-label="search_result_impression"]',
];

async function extractTiles(page: Page): Promise<ScrapedTile[]> {
  for (const sel of TILE_SELECTORS) {
    const count = await page.locator(sel).count().catch(() => 0);
    if (count > 0) {
      return page.$$eval(sel, (nodes) =>
        nodes.map((n) => {
          const pick = (sels: string[]): Element | null => {
            for (const s of sels) {
              const e = n.querySelector(s);
              if (e) return e;
            }
            return null;
          };
          const titleEl = pick([
            '[data-test="job-tile-title-link"]',
            '[data-test="job-title"] a',
            "h2 a",
            "h3 a",
            "a.up-n-link",
          ]) as HTMLAnchorElement | null;
          const skillEls = n.querySelectorAll(
            '[data-test="token"], [data-test="attr-item"], .air3-token, [data-test="skill"] span',
          );
          const locEl = pick([
            '[data-test="location"]',
            '[data-test="client-country"]',
            'small[data-test="client-country"]',
          ]);
          return {
            title: titleEl?.textContent?.trim() || "",
            url: titleEl?.href || "",
            rawText: (n as HTMLElement).innerText || "",
            skills: Array.from(skillEls).map((s) => s.textContent?.trim() || ""),
            location: locEl?.textContent?.trim() || null,
          };
        }),
      );
    }
  }
  return [];
}

async function main() {
  console.log(`\n🔍  Upwork scrape — query "${query}", up to ${MAX_PAGES} page(s)\n`);

  let context: BrowserContext;
  try {
    context = await chromium.launchPersistentContext(userDataDir, {
      headless: HEADLESS,
      channel: "chrome",
      viewport: { width: 1360, height: 900 },
      args: CHROME_ARGS,
    });
  } catch (e) {
    console.error(
      "Could not launch Chrome. Make sure Google Chrome is installed.\n",
      e,
    );
    process.exit(1);
  }

  const page = context.pages()[0] ?? (await context.newPage());

  await page.goto("https://www.upwork.com/nx/find-work/", { waitUntil: "domcontentloaded" }).catch(() => {});
  console.log(
    "👉  A Chrome window opened. If you're not logged into Upwork, log in now\n" +
      "    (your session is saved to ./data/upwork-profile for next time).",
  );
  await waitForEnter("    When you're logged in and ready, press ENTER to start scraping… ");

  let inserted = 0,
    updated = 0,
    skipped = 0;

  for (let pageNum = 1; pageNum <= MAX_PAGES; pageNum++) {
    const url = `https://www.upwork.com/nx/search/jobs/?q=${encodeURIComponent(
      query,
    )}&sort=recency&page=${pageNum}`;
    console.log(`\n📄  Page ${pageNum}: ${url}`);
    await page.goto(url, { waitUntil: "domcontentloaded" }).catch(() => {});
    await waitPastChallenge(page, 30000);
    await page.waitForTimeout(jitter(2500));

    const tiles = await extractTiles(page);
    if (tiles.length === 0) {
      const shot = path.join(dataDir, `scrape-debug-page${pageNum}.png`);
      await page.screenshot({ path: shot, fullPage: true }).catch(() => {});
      console.log(
        `⚠️  No job tiles found. Saved a screenshot to ${shot}.\n` +
          "    You may be on a login/challenge page, or the tile selectors need updating\n" +
          "    (edit TILE_SELECTORS in scripts/scrape-upwork.ts).",
      );
      break;
    }

    for (const tile of tiles) {
      const result = importParsed(parseTile(tile));
      if (result === "inserted") inserted++;
      else if (result === "updated") updated++;
      else skipped++;
    }
    console.log(
      `   ✓ ${tiles.length} tiles → ${inserted} new / ${updated} updated so far`,
    );

    if (pageNum < MAX_PAGES) await sleep(jitter(3000)); // human-paced
  }

  console.log(
    `\n✅  Done. Imported ${inserted} new, updated ${updated}, skipped ${skipped}.\n` +
      "    Open the app (npm run dev) to see them in the dashboard.\n",
  );
  await context.close();
  sqlite.close();
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
