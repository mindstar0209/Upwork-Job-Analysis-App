/**
 * ATTACH mode — connects to a Chrome you started with a remote-debugging port
 * and are already signed into Upwork in, opens a new tab in that warm session,
 * scrapes public job pages, and saves each job in real time.
 *
 *   1) npm run chrome:debug              # opens a dedicated Chrome; sign into Upwork, keep it open
 *   2) npm run scrape:attach -- data-science
 *
 * Because it reuses your real, signed-in session, Cloudflare generally lets it
 * through with no challenge. Every job is committed the instant it's parsed, so
 * a network drop or Ctrl+C never loses what's already scraped.
 */
import { chromium, type Browser } from "playwright-core";
import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import path from "node:path";
import * as schema from "../src/db/schema";
import { createJobImporter } from "./db-upsert";
import { runCategoryScrape } from "./scrape-core";

const arg = process.argv.slice(2).join(" ").trim() || "data-science";
const category = arg.replace(/^\/|\/$/g, "");
const MAX_JOBS = process.env.JOBS ? Math.max(1, Number(process.env.JOBS)) : Number.MAX_SAFE_INTEGER;
const MAX_LIST_PAGES = process.env.PAGES ? Math.max(1, Number(process.env.PAGES)) : 500;
const CDP_PORT = Number(process.env.CDP_PORT || 9222);

const dataDir = path.join(process.cwd(), "data");
const sqlite = new Database(path.join(dataDir, "app.db"));
sqlite.pragma("journal_mode = WAL"); // durable incremental writes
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
    `\n🔗  Attach scrape — category "${category}", up to ${MAX_JOBS} job(s)\n`,
  );

  let browser: Browser;
  try {
    browser = await chromium.connectOverCDP(`http://localhost:${CDP_PORT}`);
  } catch {
    console.error(
      `❌  Could not connect to Chrome on port ${CDP_PORT}.\n` +
        "    Start it first with:  npm run chrome:debug\n" +
        "    then sign into Upwork in that window and keep it open.",
    );
    closeDb();
    process.exit(1);
  }

  const context = browser.contexts()[0] ?? (await browser.newContext());
  const page = await context.newPage();

  // Ctrl+C: stop after the current job, then clean up (data already saved).
  process.on("SIGINT", () => {
    if (stopping) process.exit(1);
    stopping = true;
    console.log("\n⏹  Ctrl+C — finishing the current job, then stopping safely…");
  });

  const result = await runCategoryScrape(page, {
    category,
    maxJobs: MAX_JOBS,
    maxListPages: MAX_LIST_PAGES,
    importParsed,
    log: (m) => process.stdout.write(m.startsWith("\r") ? m : m + "\n"),
    shouldStop: () => stopping,
  });

  await page.close().catch(() => {});
  // Detach WITHOUT closing your Chrome window.

  if (result.blocked) {
    console.log(
      "\n⚠️  Cloudflare didn't clear even in the attached session. Make sure that\n" +
        "    Chrome window is signed into Upwork and visible, then try again.",
    );
  } else if (result.links === 0) {
    console.log(
      `\n⚠️  No job links found for "${category}". Try another category slug.`,
    );
  } else {
    console.log(
      `\n✅  Done. Imported ${result.inserted} new, updated ${result.updated}, ` +
        `skipped ${result.skipped}. All saved. Open the app (npm run dev) to explore.\n`,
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
