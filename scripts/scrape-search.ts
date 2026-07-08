/**
 * LOGGED-IN search scraper (attach mode) — pulls the FULL field set per job.
 * Uses your real Upwork search (the URL you'd type in the browser) and opens
 * each job's detail page to capture activity, connects, client stats, etc.
 *
 *   1) npm run chrome:debug                 # sign into Upwork, keep it open
 *   2) npm run scrape:search -- shopify
 *      JOBS=40 npm run scrape:search -- "shopify developer"
 *
 * Every job is saved the instant it's parsed (WAL), so a stop/crash is safe.
 */
import { chromium, type Browser } from "playwright-core";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import path from "node:path";
import * as schema from "../src/db/schema";
import { createJobImporter } from "./db-upsert";
import { runSearchScrape } from "./scrape-core";

const query = process.argv.slice(2).join(" ").trim() || "shopify";
// No limit by default — scrape every result page until there are no new jobs.
const MAX_JOBS = process.env.JOBS ? Math.max(1, Number(process.env.JOBS)) : Number.MAX_SAFE_INTEGER;
const MAX_PAGES = process.env.PAGES ? Math.max(1, Number(process.env.PAGES)) : 500;
const NO_ENRICH = process.env.ENRICH === "0";
const CDP_PORT = Number(process.env.CDP_PORT || 9222);

const dataDir = path.join(process.cwd(), "data");
const sqlite = new Database(path.join(dataDir, "app.db"));
sqlite.pragma("journal_mode = WAL");
sqlite.pragma("foreign_keys = ON");
const db = drizzle(sqlite, { schema });
const { importParsed, importRich } = createJobImporter(db);

let stopping = false;
function closeDb() {
  try {
    sqlite.pragma("wal_checkpoint(TRUNCATE)");
    sqlite.close();
  } catch {}
}

async function main() {
  console.log(`\n🔎  Logged-in search scrape — "${query}", up to ${MAX_JOBS} job(s)\n`);

  let browser: Browser;
  try {
    browser = await chromium.connectOverCDP(`http://localhost:${CDP_PORT}`);
  } catch {
    console.error(
      `❌  Could not connect to Chrome on port ${CDP_PORT}.\n` +
        "    Start it first:  npm run chrome:debug  (then sign into Upwork, keep it open).",
    );
    closeDb();
    process.exit(1);
  }

  const context = browser.contexts()[0] ?? (await browser.newContext());
  const page = await context.newPage();

  process.on("SIGINT", () => {
    if (stopping) process.exit(1);
    stopping = true;
    console.log("\n⏹  Ctrl+C — finishing the current job, then stopping safely…");
  });

  const result = await runSearchScrape(page, {
    query,
    maxJobs: MAX_JOBS,
    maxPages: MAX_PAGES,
    importParsed,
    importRich,
    enrich: !NO_ENRICH,
    log: (m) => process.stdout.write(m.startsWith("\r") ? m : m + "\n"),
    shouldStop: () => stopping,
  });

  await page.close().catch(() => {});

  if (result.blocked) {
    console.log(
      "\n⚠️  Cloudflare didn't clear. Make sure that Chrome window is signed into\n" +
        "    Upwork and visible, then try again.",
    );
  } else if (result.links === 0) {
    console.log(
      `\n⚠️  No job links found for "${query}". Are you signed in? Try a broader query.`,
    );
  } else {
    console.log(
      `\n✅  Done. Saved ${result.inserted} new / ${result.updated} updated ` +
        `(${result.enriched} enriched with full details). All saved to the DB.\n` +
        "    Open the app (npm run dev) and refresh the dashboard to see them.\n",
    );
  }

  closeDb();
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  closeDb();
  process.exit(1);
});
