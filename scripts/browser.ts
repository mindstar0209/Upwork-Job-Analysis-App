/** Shared browser helpers for the scrapers. */
import type { Page } from "playwright-core";

// Reduces the most obvious automation fingerprint so Cloudflare's *managed*
// (non-CAPTCHA) challenge auto-clears in a real headed browser. This is not
// CAPTCHA-solving or fingerprint-spoofing — just letting a normal browser through.
export const CHROME_ARGS = ["--disable-blink-features=AutomationControlled"];

export async function isChallenge(page: Page): Promise<boolean> {
  const t = await page.evaluate(() => document.body?.innerText || "").catch(() => "");
  return /verifying|just a moment|checking your browser|cloudflare ray id/i.test(t);
}

/**
 * Wait for Cloudflare's "Verifying…" interstitial to auto-clear.
 * Returns true if STILL challenged after maxMs (i.e. genuinely blocked).
 */
export async function waitPastChallenge(page: Page, maxMs = 40000): Promise<boolean> {
  const start = Date.now();
  while (Date.now() - start < maxMs) {
    if (!(await isChallenge(page))) return false;
    await page.waitForTimeout(2500);
  }
  return isChallenge(page);
}
