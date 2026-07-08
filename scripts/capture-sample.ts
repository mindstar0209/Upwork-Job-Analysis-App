/**
 * Capture ONE real logged-in job page to disk so the rich extractor can be
 * tuned to Upwork's exact markup. Run it once (attach mode) and share/inspect
 * the files it writes to ./data/samples/.
 *
 *   1) npm run chrome:debug                 # sign into Upwork, keep it open
 *   2) npm run capture:sample -- shopify
 */
import { chromium, type Browser } from "playwright-core";
import fs from "node:fs";
import path from "node:path";
import { collectJobLinks, extractRichDetail } from "./scrape-core";
import { parseRichDetail } from "../src/lib/rich-parse";
import { waitPastChallenge } from "./browser";

const query = process.argv.slice(2).join(" ").trim() || "shopify";
const CDP_PORT = Number(process.env.CDP_PORT || 9222);
const outDir = path.join(process.cwd(), "data", "samples");
fs.mkdirSync(outDir, { recursive: true });

async function main() {
  let browser: Browser;
  try {
    browser = await chromium.connectOverCDP(`http://localhost:${CDP_PORT}`);
  } catch {
    console.error("❌  Start Chrome first:  npm run chrome:debug");
    process.exit(1);
  }
  const ctx = browser.contexts()[0] ?? (await browser.newContext());
  const page = await ctx.newPage();

  const searchUrl = `https://www.upwork.com/nx/search/jobs/?nbs=1&q=${encodeURIComponent(query)}`;
  console.log(`Opening search: ${searchUrl}`);
  await page.goto(searchUrl, { waitUntil: "domcontentloaded" }).catch(() => {});
  await waitPastChallenge(page, 120000);
  await page.waitForTimeout(3000);
  fs.writeFileSync(path.join(outDir, "search.html"), await page.content(), "utf8");

  const links = await collectJobLinks(page);
  console.log(`Found ${links.length} job links.`);
  fs.writeFileSync(path.join(outDir, "search-links.json"), JSON.stringify(links, null, 2));

  if (links[0]) {
    console.log(`Opening first job: ${links[0]}`);
    await page.goto(links[0], { waitUntil: "domcontentloaded" }).catch(() => {});
    await waitPastChallenge(page, 60000);
    await page.waitForTimeout(3000);
    fs.writeFileSync(path.join(outDir, "detail.html"), await page.content(), "utf8");
    const input = await extractRichDetail(page, links[0]);
    fs.writeFileSync(path.join(outDir, "detail-input.json"), JSON.stringify(input, null, 2));
    fs.writeFileSync(
      path.join(outDir, "detail-parsed.json"),
      JSON.stringify(parseRichDetail(input), null, 2),
    );
  }

  await page.close().catch(() => {});
  console.log(`\n✅  Wrote samples to ${outDir}. Inspect detail-parsed.json to see which fields`);
  console.log("    were captured; share detail.html if any are missing and they'll be tuned.");
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
