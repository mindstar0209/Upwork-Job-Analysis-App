/**
 * Launches a dedicated Chrome with a remote-debugging port so the attach
 * scraper can connect to it. Sign into Upwork in the window it opens and keep
 * it open. The profile persists in ./data/chrome-debug-profile, so you only
 * sign in once.
 *
 *   npm run chrome:debug
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const PORT = Number(process.env.CDP_PORT || 9222);
const profile = path.join(process.cwd(), "data", "chrome-debug-profile");
fs.mkdirSync(profile, { recursive: true });

const candidates = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium-browser",
].filter(Boolean) as string[];

const chromePath = candidates.find((p) => fs.existsSync(p));
if (!chromePath) {
  console.error(
    "❌  Chrome not found. Set CHROME_PATH to your Chrome executable and retry.",
  );
  process.exit(1);
}

const args = [
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${profile}`,
  "--no-first-run",
  "--no-default-browser-check",
  "https://www.upwork.com/nx/find-work/",
];

console.log(
  `🚀  Launching Chrome with debugging on port ${PORT}.\n` +
    "    1) Sign into Upwork in the window that opens.\n" +
    "    2) Keep it open.\n" +
    "    3) In another terminal:  npm run scrape:attach -- data-science\n",
);

const child = spawn(chromePath, args, { detached: true, stdio: "ignore" });
child.unref();
