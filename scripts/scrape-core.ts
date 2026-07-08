/** Shared scraping flow used by both the public and attach scrapers. */
import type { Page } from "playwright-core";
import { parseTile, type ScrapedTile } from "../src/lib/scrape-parse";
import { parseRichDetail, type RichDetailInput, type RichJob } from "../src/lib/rich-parse";
import { isChallenge, waitPastChallenge } from "./browser";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const jitter = (b: number) => b + Math.floor(Math.random() * b);

/** Extract job tiles directly from a listing (/freelance-jobs/) or logged-in
 *  search (/nx/search/jobs → /jobs/~id) results page. */
export async function extractListingTiles(page: Page): Promise<ScrapedTile[]> {
  return page.evaluate(() => {
    const anchors = Array.from(document.querySelectorAll("a[href]")).filter(
      (a) =>
        /~[0-9a-zA-Z]{10,}/.test((a as HTMLAnchorElement).href) &&
        /\/(jobs|freelance-jobs)\//.test((a as HTMLAnchorElement).href),
    ) as HTMLAnchorElement[];
    const seen = new Set<string>();
    const tiles: {
      title: string;
      url: string;
      rawText: string;
      skills: string[];
      location: string | null;
    }[] = [];
    for (const a of anchors) {
      const url = a.href;
      if (seen.has(url)) continue;
      seen.add(url);
      const title = (a.textContent || "").trim();
      if (!title || title.length < 6) continue;
      // walk up to a container that holds the full tile (title + description + skills)
      let container: HTMLElement | null = a.closest("article, section, li");
      if (!container) {
        let c: HTMLElement | null = a.parentElement;
        for (let i = 0; i < 6 && c; i++) {
          if ((c.innerText || "").length > 140) break;
          c = c.parentElement;
        }
        container = c;
      }
      const rawText = container?.innerText || title;
      // skills appear as token spans and/or /freelance-jobs/<skill>/ links
      const skills = container
        ? Array.from(
            container.querySelectorAll(
              '[data-test="token"], .air3-token, [data-test="skill"] span, .up-skill-badge, a[href*="/freelance-jobs/"]',
            ),
          )
            .filter((el) => {
              const href = (el as HTMLAnchorElement).href || "";
              return !/\/apply\//.test(href) && !/~[0-9a-zA-Z]{10,}/.test(href);
            })
            .map((el) => (el.textContent || "").trim())
            .filter(
              (s) =>
                s &&
                s.length < 30 &&
                s !== title &&
                !/\bjobs$/i.test(s) &&
                s.toLowerCase() !== "see more",
            )
        : [];
      tiles.push({
        title,
        url,
        rawText,
        skills: Array.from(new Set(skills)),
        location: null,
      });
    }
    return tiles;
  });
}

/** Job links from either public (/freelance-jobs/) or logged-in (/jobs/) pages. */
export async function collectJobLinks(page: Page): Promise<string[]> {
  return page.$$eval("a[href]", (as) =>
    Array.from(
      new Set(
        as
          .map((a) => (a as HTMLAnchorElement).href)
          .filter(
            (h) =>
              /~[0-9a-zA-Z]{10,}/.test(h) &&
              /\/(jobs|freelance-jobs)\//.test(h) &&
              !/\/(profile|freelancers|agencies)\//.test(h),
          ),
      ),
    ),
  );
}

/** Extract a tile-shaped record from a public job DETAIL page. */
export async function extractDetail(page: Page, url: string): Promise<ScrapedTile> {
  return page.evaluate((u) => {
    const pick = (sels: string[]): Element | null => {
      for (const s of sels) {
        const e = document.querySelector(s);
        if (e) return e;
      }
      return null;
    };
    const titleEl = pick(["h1", '[data-test="job-title"]', '[data-test="Title"]', "h4"]);
    const main =
      pick(['[data-test="Description"]', "main", '[role="main"]', "article"]) ||
      document.body;
    const skillEls = document.querySelectorAll(
      '[data-test="token"], .air3-token, [data-test="skill"] span, a[href*="/freelance-jobs/"][href$="/"]',
    );
    const locEl = pick(['[data-test="client-country"]', '[data-test="location"]']);
    const title =
      titleEl?.textContent?.trim() ||
      document.title.replace(/\s*-\s*Upwork.*/i, "").trim();
    return {
      title,
      url: u,
      rawText: (main as HTMLElement).innerText || "",
      skills: Array.from(skillEls)
        .map((s) => s.textContent?.trim() || "")
        .filter((s) => s && s.length < 40),
      location: locEl?.textContent?.trim() || null,
    };
  }, url);
}

/** Rich extraction from a logged-in job DETAIL page (full field set). */
export async function extractRichDetail(
  page: Page,
  url: string,
): Promise<RichDetailInput> {
  const data = await page.evaluate((u) => {
    const pick = (sels: string[]): Element | null => {
      for (const s of sels) {
        const e = document.querySelector(s);
        if (e) return e;
      }
      return null;
    };
    const titleEl = pick(["h1", '[data-test="job-title"]', '[data-test="Title"]', "h4"]);
    const title =
      titleEl?.textContent?.trim() ||
      document.title.replace(/\s*-\s*Upwork.*/i, "").trim();
    const rawText = document.body?.innerText || "";
    const descEl = pick([
      '[data-test="Description"]',
      '[data-test="job-description-text"]',
      '[data-test="description"]',
      'section[data-test="Description"]',
    ]);
    const descriptionText = (descEl as HTMLElement | null)?.innerText?.trim() || null;
    const skills = Array.from(
      document.querySelectorAll(
        '[data-test="token"], .air3-token, [data-test="Skill"] span, [data-test="skills"] a',
      ),
    )
      .map((s) => s.textContent?.trim() || "")
      .filter((s) => s && s.length < 40);
    const locEl = pick([
      '[data-test="client-location"]',
      '[data-test="LocationLabel"]',
      '[data-test="client-country"]',
      '[data-test="location"]',
    ]);
    const otherJobs = Array.from(document.querySelectorAll("a[href]"))
      .map((a) => ({
        title: (a.textContent || "").trim(),
        url: (a as HTMLAnchorElement).href,
      }))
      .filter(
        (x) =>
          /~[0-9a-zA-Z]{10,}/.test(x.url) &&
          x.url !== u &&
          x.title.length > 6 &&
          x.title.length < 120,
      )
      .slice(0, 10);
    return {
      title,
      rawText,
      descriptionText,
      skills: Array.from(new Set(skills)),
      location: locEl?.textContent?.trim() || null,
      otherJobs,
    };
  }, url);

  return {
    title: data.title,
    url,
    rawText: data.rawText,
    descriptionText: data.descriptionText,
    skills: data.skills,
    location: data.location,
    historyRaw: [],
    otherJobsRaw: data.otherJobs,
    rawJson: JSON.stringify({
      url,
      text: data.rawText.slice(0, 20000),
      skills: data.skills,
      location: data.location,
      otherJobs: data.otherJobs,
    }),
  };
}

export type ScrapeResult = {
  inserted: number;
  updated: number;
  skipped: number;
  enriched: number;
  links: number;
  blocked: boolean;
};

export type SearchOpts = {
  query: string;
  maxJobs: number;
  maxPages: number;
  challengeWaitMs?: number;
  importParsed: (p: ReturnType<typeof parseTile>) => "inserted" | "updated" | "skipped";
  importRich: (p: RichJob) => "inserted" | "updated" | "skipped";
  enrich?: boolean; // also open each job's detail page for the full field set
  log?: (msg: string) => void;
  shouldStop?: () => boolean;
};

/**
 * Logged-in search flow: paginate /nx/search/jobs/?q=<query>&sort=recency.
 * Phase 1 SAVES every job straight from the search-results tiles (title, budget,
 * skills, client info) — so data lands even if detail pages get blocked. Phase 2
 * (optional) opens each job page to enrich with the full field set. Real-time.
 */
export async function runSearchScrape(
  page: Page,
  opts: SearchOpts,
): Promise<ScrapeResult> {
  const log = opts.log ?? (() => {});
  const challengeWait = opts.challengeWaitMs ?? 120000;
  const res: ScrapeResult = {
    inserted: 0, updated: 0, skipped: 0, enriched: 0, links: 0, blocked: false,
  };
  const seen = new Set<string>();
  const urls: string[] = [];

  // ---- Phase 1: save tiles from every search-results page ----
  for (let p = 1; p <= opts.maxPages && seen.size < opts.maxJobs; p++) {
    if (opts.shouldStop?.()) break;
    const url = `https://www.upwork.com/nx/search/jobs/?nbs=1&q=${encodeURIComponent(opts.query)}&sort=recency&page=${p}`;
    log(`📄  Search page ${p}: ${url}`);
    await page.goto(url, { waitUntil: "domcontentloaded" }).catch(() => {});
    if (await isChallenge(page)) log("   ⏳ Cloudflare check — click 'Verify' in the window if shown.");
    if (await waitPastChallenge(page, challengeWait)) {
      res.blocked = true;
      return res;
    }
    await page.waitForTimeout(jitter(2500));

    const tiles = await extractListingTiles(page);
    const fresh = tiles.filter((t) => !seen.has(t.url));
    log(`   page ${p}: ${tiles.length} tiles (${fresh.length} new)`);
    if (fresh.length === 0) break; // no more results
    for (const tile of fresh) {
      if (seen.size >= opts.maxJobs) break;
      seen.add(tile.url);
      urls.push(tile.url);
      res.links++;
      try {
        res[opts.importParsed(parseTile(tile))]++; // SAVE immediately
      } catch {
        res.skipped++;
      }
      log(`\r   saved ${res.inserted} new / ${res.updated} updated`);
    }
    if (p < opts.maxPages) await sleep(jitter(2500));
  }

  // ---- Phase 2: enrich each saved job from its detail page (best-effort) ----
  if (opts.enrich !== false && urls.length) {
    log(`\n🔎  Enriching ${urls.length} jobs with full details…\n`);
    for (const url of urls) {
      if (opts.shouldStop?.()) {
        log("\n⏹  Stopped — all saved so far is kept.");
        break;
      }
      try {
        await page.goto(url, { waitUntil: "domcontentloaded" }).catch(() => {});
        await page.waitForTimeout(jitter(1200));
        if ((await isChallenge(page)) && (await waitPastChallenge(page, 20000))) continue;
        const input = await extractRichDetail(page, url);
        opts.importRich(parseRichDetail(input));
        res.enriched++;
      } catch {
        /* basic row already saved in phase 1 */
      }
      log(`\r   enriched ${res.enriched}/${urls.length}`);
      await sleep(jitter(1800));
    }
  }
  return res;
}

export type ScrapeOpts = {
  category: string;
  maxJobs: number;
  maxListPages: number;
  defaultCategory?: string | null;
  challengeWaitMs?: number;
  importParsed: (p: ReturnType<typeof parseTile>) => "inserted" | "updated" | "skipped";
  log?: (msg: string) => void;
  shouldStop?: () => boolean;
};

/**
 * Collect public job links for a category, then open each detail page and
 * import it. Each job is saved the instant it's parsed (importParsed commits
 * immediately), so stopping mid-run keeps everything already scraped.
 */
export async function runCategoryScrape(
  page: Page,
  opts: ScrapeOpts,
): Promise<ScrapeResult> {
  const log = opts.log ?? (() => {});
  const challengeWait = opts.challengeWaitMs ?? 120000;
  const res: ScrapeResult = {
    inserted: 0, updated: 0, skipped: 0, enriched: 0, links: 0, blocked: false,
  };
  const seen = new Set<string>();

  // Read each public listing page and import its job tiles directly (no detail
  // visits — the public /apply/ pages re-challenge, and the listing already has
  // title/budget/snippet/posted). Saved per tile in real time.
  for (let p = 1; p <= opts.maxListPages && seen.size < opts.maxJobs; p++) {
    if (opts.shouldStop?.()) break;
    const listUrl = `https://www.upwork.com/freelance-jobs/${opts.category}/${p > 1 ? `?page=${p}` : ""}`;
    log(`📂  Listing page ${p}: ${listUrl}`);
    await page.goto(listUrl, { waitUntil: "domcontentloaded" }).catch(() => {});
    if (await isChallenge(page)) {
      log(
        "   ⏳ Cloudflare check — if a 'Verify you are human' box shows in the window,\n" +
          "      click it once; I'll continue automatically.",
      );
    }
    if (await waitPastChallenge(page, challengeWait)) {
      res.blocked = true;
      return res;
    }
    await page.waitForTimeout(jitter(1500));

    const tiles = await extractListingTiles(page);
    const fresh = tiles.filter((t) => !seen.has(t.url));
    log(`   page ${p}: ${tiles.length} tiles (${fresh.length} new)`);
    if (fresh.length === 0) break; // no more new jobs → stop paginating
    for (const tile of fresh) {
      if (seen.size >= opts.maxJobs) break;
      seen.add(tile.url);
      res.links++;
      try {
        const parsed = parseTile(tile);
        if (opts.defaultCategory) parsed.category = opts.defaultCategory;
        res[opts.importParsed(parsed)]++;
      } catch {
        res.skipped++;
      }
      log(`\r   imported ${res.inserted} new / ${res.updated} updated (saved)`);
    }
    if (p < opts.maxListPages) await sleep(jitter(2500));
  }
  return res;
}
