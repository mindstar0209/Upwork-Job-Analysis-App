<div align="center">

# 🔍 UpworkLens — Job Analytics

**A premium, Upwork-styled analytics dashboard for freelancers.**
Save real job postings into a local database, then explore rich, animated insights across
**budget & rate**, **skills & category demand**, and **client quality** — all running 100% locally, no cloud account required.

[![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=next.js&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Drizzle](https://img.shields.io/badge/Drizzle_ORM-SQLite-C5F74F?logo=sqlite&logoColor=black)](https://orm.drizzle.team/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](#-license)

</div>

---

## 📑 Table of contents

- [Why UpworkLens](#-why-upworklens)
- [Features](#-features)
- [Tech stack](#-tech-stack)
- [Quick start](#-quick-start)
- [Getting data in — three ways, one schema](#-getting-data-in--three-ways-one-schema)
- [Project layout](#-project-layout)
- [Useful scripts](#-useful-scripts)
- [License](#-license)

---

## ✨ Why UpworkLens

Freelancers scroll past hundreds of Upwork postings without ever seeing the **patterns** —
which skills pay the most, which categories are saturated, which clients actually hire and
pay. UpworkLens turns raw job postings into a searchable, filterable, chartable dataset so
you can make **data-driven decisions** about what to bid on and how to price it.

Everything runs on your machine against a local SQLite file. **No accounts, no telemetry, no cloud.**

---

## 🚀 Features

- **📊 Dashboard** — animated KPI cards + headline charts (rate trend, distribution,
  contract type, budget by category, top skills, client quality, country & category mix).
- **🗂️ Jobs** — filter / sort / search, grid & table views, per-job status tracking
  (saved → applied → interviewing → won / lost), and a detailed job page with a
  client-quality panel.
- **📈 Analytics** — deep-dive tabs for **Budget & rate**, **Skills & demand**, and
  **Client quality**.
- **🎨 Theme** — flash-free dark / light mode plus six curated accent colors, with premium
  Framer Motion animations throughout.
- **🔌 Flexible ingestion** — live Upwork API (OAuth 2.0), one-click sample data, CSV / JSON
  import, and optional Playwright scrapers — all writing to one shared schema.

---

## 🛠️ Tech stack

| Layer | Tools |
|---|---|
| **Framework** | Next.js 16 (App Router), React 19 |
| **Language** | TypeScript 5 |
| **Styling** | Tailwind CSS v4, `next-themes`, Framer Motion |
| **Data** | Drizzle ORM + SQLite (`better-sqlite3`, WAL mode) |
| **Charts** | Recharts |
| **Integration** | Upwork GraphQL API (`graphql-request`), Playwright scrapers |
| **Validation** | Zod |

---

## ⚡ Quick start

```bash
git clone https://github.com/mindstar0209/upwork-job-analysis-app.git
cd upwork-job-analysis-app
npm install
npm run db:generate   # generate the SQLite migration (first run only)
npm run db:migrate    # create ./data/app.db
npm run db:seed       # optional: load ~168 realistic sample jobs
npm run dev           # http://localhost:3000
```

Then open the app and, if you didn't seed from the CLI, click **Load sample data** on the
dashboard (or in **Settings**) to populate it instantly.

> **Note on the bundler:** the scripts use `next dev --webpack` / `next build --webpack`.
> Turbopack crashed on this build environment's CPU; if Turbopack works on your machine you
> can drop the `--webpack` flag in `package.json`.

---

## 📥 Getting data in — three ways, one schema

1. **Live Upwork API** (real postings). In **Settings → Upwork API connection**:
   - Create an app at [upwork.com/developer](https://www.upwork.com/developer) to get a
     **Client ID + Secret**.
   - Register the shown **Redirect URI** (`http://localhost:3000/api/upwork/callback`).
   - Save the credentials, click **Connect Upwork** (OAuth 2.0), then **Sync jobs** with a
     search query. Jobs are pulled via `marketplaceJobPostingsSearch`, de-duplicated by
     Upwork ID, and upserted into SQLite.
2. **Sample data** — one click, ~168 realistic jobs across categories, skills and clients.
3. **CSV / JSON import** — **Settings → Import jobs**. Columns: `title`, `jobType`,
   `hourlyBudgetMin`, `hourlyBudgetMax`, `fixedBudget`, `experienceLevel`, `category`,
   `skills` (`;`-separated), `clientName`, `clientCountry`, `status`, `postedAt`.

The dashboard, jobs list, and analytics all read the same schema — they don't care which
source filled it.

<details>
<summary><b>Optional: local scrapers (advanced, ToS-gray)</b></summary>

<br>

Two Playwright-based scrapers pull live postings into the same DB. Both require a **real,
headed browser on a normal (residential) connection** — Upwork is behind Cloudflare, which
challenges headless/datacenter requests and returns nothing (each script saves a
`data/scrape-*debug*.png` so you can see what it hit). Both are **ToS-gray** and **fragile**
(update the selectors when Upwork changes their markup); the text-based field parsing in
`src/lib/scrape-parse.ts` is the resilient part.

Every job is written to SQLite (WAL mode) **the instant it's parsed**, so a network drop or
Ctrl+C never loses what's already scraped — just re-run to continue.

**A) Attach to your own signed-in browser (smoothest — warm session sails past Cloudflare):**

```bash
npm run chrome:debug                        # opens a dedicated Chrome (debug port 9222)
#   → sign into Upwork in that window ONCE, keep it open
npm run scrape:attach -- data-science       # in another terminal; attaches & scrapes
JOBS=40 npm run scrape:attach -- design
```

The launcher opens a dedicated Chrome with a debugging port and a persistent profile
(`data/chrome-debug-profile`) — sign in once and it stays signed in. `scrape:attach` connects
to that running browser, opens a **new tab in your warm session**, scrapes, and leaves your
window untouched. Because it's a real, signed-in session, Cloudflare usually lets it straight
through. (Modern Chrome blocks debugging on your *default* profile for security, which is why
this uses a dedicated one rather than your everyday window.)

**Full field set — logged-in search (`scrape:search`):** the richest option. Uses your real
Upwork search and opens each job's detail page to capture *everything*: budget, duration,
project type, connects required, proposals, last-viewed, interviewing, invites sent /
unanswered, skills, plus client stats (total spent, hire rate, avg hourly paid, hires, open
jobs, rating, member since, payment/phone verified, city + local time) and other open jobs by
the client. It all shows on the job detail page in the app.

```bash
npm run chrome:debug                       # sign into Upwork once, keep open
npm run scrape:search -- shopify           # full-field scrape of the "shopify" search
JOBS=40 npm run scrape:search -- "shopify developer"
```

Those activity/connects/client fields **only exist on the logged-in detail page**, so this
mode requires the signed-in (attach) session. If any field comes back empty, run
`npm run capture:sample -- shopify` once — it saves a real job page + the parsed result to
`data/samples/` so the extractor's selectors can be tuned to Upwork's exact markup.

**B) No login — public SEO pages (free, no account):**

```bash
npm run scrape:public -- data-science
npm run scrape:public -- web-development
JOBS=30 npm run scrape:public -- design
```

Reads Upwork's public `freelance-jobs/<category>/` pages — **no account, no login, no
account-ban risk** (you're just viewing pages Upwork publishes for Google). It collects the
public job-detail links and imports each. Common categories: `web-development`,
`data-science`, `mobile-development`, `design`, `writing`, `admin-support`,
`customer-service`, `sales-marketing`, `accounting-consulting`, `engineering-architecture`,
`translation`, `legal`, `it-networking`. Just run it and let the browser window load — if you
see Cloudflare's "Verifying…", solve it once in the window and it continues.

**C) With login — your own account's job search (richer fields, but risks your account):**

```bash
npm run scrape -- "next.js developer"     # 3 pages
PAGES=5 npm run scrape -- "python"        # 5 pages
```

Drives your own logged-in Chrome over the authenticated job search. On first run, log in when
the window opens, then press ENTER. ⚠️ Automating your account **violates Upwork's ToS and
the risk is _your_ account** — keep volume low. Selectors live in `TILE_SELECTORS` inside
`scripts/scrape-upwork.ts`.

</details>

---

## 🗂️ Project layout

```
src/
  app/            routes (dashboard, jobs, analytics, settings) + api/upwork/* + actions.ts
  db/             Drizzle schema, client, queries, sample generator, seed scripts
  lib/            analytics (pure aggregation), format, csv, upwork/ (OAuth + GraphQL sync)
  components/     layout shell, charts, kpi, jobs, settings, ui primitives
scripts/          Playwright scrapers + Chrome debug launcher
```

---

## 📜 Useful scripts

| Script | Purpose |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` | Production build (typecheck + lint) |
| `npm run db:generate` | Generate a Drizzle migration from the schema |
| `npm run db:migrate` | Apply migrations to `./data/app.db` |
| `npm run db:seed` | Load realistic sample data |
| `npm run scrape:public` | Scrape Upwork's public SEO pages (no login) |
| `npm run scrape:attach` | Scrape via an attached, signed-in Chrome session |

---

## 📄 License

Released under the **MIT License** — free to use, modify, and distribute.

---

<div align="center">

Built with ☕ and **Next.js 16** by [**@mindstar0209**](https://github.com/mindstar0209)

⭐ If this project helps you land better gigs, consider giving it a star!

</div>
