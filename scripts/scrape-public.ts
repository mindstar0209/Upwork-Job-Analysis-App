/**
 * NO-LOGIN Upwork scraper — reads Upwork's PUBLIC SEO job pages
 * (https://www.upwork.com/freelance-jobs/<category>/) which are viewable without
 * any account, then imports the postings into the app's SQLite DB.
 *
 *   npm run scrape:public -- data-science
 *   JOBS=30 npm run scrape:public -- design
 *
 * No login, no Upwork account, free. It still scrapes (ToS-gray) and Upwork sits
 * behind Cloudflare — run it headed (default) on a normal connection; if a
 * "Verify you are human" box appears, click it once and it continues. Every job
 * is saved the instant it's parsed, so a stop/crash never loses progress.
 *
 * Tip: for the smoothest run, use attach mode instead (npm run chrome:debug +
 * npm run scrape:attach) — a warm, signed-in session rarely gets challenged.
 */
import { chromium, type BrowserContext } from "playwright-core";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import path from "node:path";
import fs from "node:fs";
import * as schema from "../src/db/schema";
import { createJobImporter } from "./db-upsert";
import { CHROME_ARGS } from "./browser";
import { runCategoryScrape } from "./scrape-core";

const CATEGORIES = [
  "web-development", "data-science", "mobile-development", "design", "writing",
  "admin-support", "customer-service", "sales-marketing", "accounting-consulting",
  "engineering-architecture", "translation", "legal", "it-networking",
];

const arg = process.argv.slice(2).join(" ").trim() || "data-science";
const category = arg.replace(/^\/|\/$/g, "");

// map the skill/category slug to an app category so charts group meaningfully
const CATEGORY_MAP: Record<string, string> = {
  shopify: "Web, Mobile & Software Dev",
  "web-development": "Web, Mobile & Software Dev",
  wordpress: "Web, Mobile & Software Dev",
  "mobile-development": "Web, Mobile & Software Dev",
  "data-science": "Data Science & Analytics",
  "data-entry": "Admin Support",
  design: "Design & Creative",
  "graphic-design": "Design & Creative",
  writing: "Writing",
  "content-writing": "Writing",
  "sales-marketing": "Sales & Marketing",
  seo: "Sales & Marketing",
  "customer-service": "Customer Service",
  "admin-support": "Admin Support",
  "engineering-architecture": "Engineering & Architecture",
  "artificial-intelligence": "AI & Machine Learning",
};
const defaultCategory =
  CATEGORY_MAP[category] ||
  category.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
const MAX_JOBS = process.env.JOBS ? Math.max(1, Number(process.env.JOBS)) : Number.MAX_SAFE_INTEGER;
const MAX_LIST_PAGES = process.env.PAGES ? Math.max(1, Number(process.env.PAGES)) : 500;
const HEADLESS = process.env.HEADLESS === "1";

const dataDir = path.join(process.cwd(), "data");
const userDataDir = path.join(dataDir, "upwork-public-profile");
if (!fs.existsSync(userDataDir)) fs.mkdirSync(userDataDir, { recursive: true });

const sqlite = new Database(path.join(dataDir, "app.db"));
sqlite.pragma("journal_mode = WAL");
sqlite.pragma("foreign_keys = ON");
const db = drizzle(sqlite, { schema });
const { importParsed } = createJobImporter(db);

let stopping = false;
function closeDb() {
  try {
    sqlite.pragma("wal_checkpoint(TRUNCATE)");
    sqlite.close();
  } catch {}
}

async function main() {
  console.log(
    `\n🌐  Public Upwork scrape (no login) — category "${category}", up to ${MAX_JOBS} job(s)\n` +
      `    Categories: ${CATEGORIES.join(", ")}\n`,
  );

  let context: BrowserContext;
  try {
    context = await chromium.launchPersistentContext(userDataDir, {
      headless: HEADLESS,
      channel: "chrome",
      viewport: { width: 1360, height: 900 },
      args: CHROME_ARGS,
    });
  } catch (e) {
    console.error("Could not launch Chrome. Make sure Google Chrome is installed.\n", e);
    closeDb();
    process.exit(1);
  }
  const page = context.pages()[0] ?? (await context.newPage());

  process.on("SIGINT", () => {
    if (stopping) process.exit(1);
    stopping = true;
    console.log("\n⏹  Ctrl+C — finishing the current job, then stopping safely…");
  });

  const result = await runCategoryScrape(page, {
    category,
    maxJobs: MAX_JOBS,
    maxListPages: MAX_LIST_PAGES,
    defaultCategory,
    importParsed,
    log: (m) => process.stdout.write(m.startsWith("\r") ? m : m + "\n"),
    shouldStop: () => stopping,
  });

  if (result.blocked) {
    const shot = path.join(dataDir, "scrape-public-debug.png");
    await page.screenshot({ path: shot }).catch(() => {});
    console.log(
      `\n⚠️  Cloudflare never cleared — no data. Screenshot: ${shot}\n` +
        "    Run headed (no HEADLESS=1) on a normal home connection and click the\n" +
        "    'Verify you are human' box, or use attach mode (npm run chrome:debug).",
    );
  } else if (result.links === 0) {
    console.log(
      `\n⚠️  No job links found for "${category}". Try one of: ${CATEGORIES.join(", ")}`,
    );
  } else {
    console.log(
      `\n✅  Done. Imported ${result.inserted} new, updated ${result.updated}, ` +
        `skipped ${result.skipped}. All saved. Open the app (npm run dev) to explore.\n`,
    );
  }

  await context.close();
  closeDb();
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  closeDb();
  process.exit(1);
});
