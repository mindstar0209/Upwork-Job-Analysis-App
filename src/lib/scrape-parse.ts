/**
 * Pure parser: turns a scraped Upwork search tile into our ImportedJob shape.
 * Kept selector-agnostic — it parses the tile's visible text with regexes, so
 * it survives most markup changes (only the tile/skill/link selectors in the
 * scraper script itself need occasional maintenance).
 */

export type ScrapedTile = {
  title: string;
  url: string;
  rawText: string;
  skills: string[];
  location?: string | null;
};

export type ParsedJob = {
  upworkId: string | null;
  title: string;
  description: string;
  jobType: "hourly" | "fixed";
  hourlyBudgetMin: number | null;
  hourlyBudgetMax: number | null;
  fixedBudget: number | null;
  experienceLevel: string | null;
  category: string | null;
  status: string;
  totalApplicants: number | null;
  skills: string[];
  clientCountry: string | null;
  clientPaymentVerified: boolean;
  clientTotalSpent: number | null;
  postedAt: string; // ISO
};

const money = (s?: string): number | null => {
  if (!s) return null;
  const m = s.replace(/,/g, "").match(/([\d.]+)\s*(k|K|m|M)?/);
  if (!m) return null;
  let n = parseFloat(m[1]);
  if (/k/i.test(m[2] ?? "")) n *= 1_000;
  if (/m/i.test(m[2] ?? "")) n *= 1_000_000;
  return Number.isNaN(n) ? null : n;
};

/** "3 hours ago" / "yesterday" / "2 days ago" → ISO timestamp */
function relativeToIso(text: string, now = Date.now()): string {
  const t = text.toLowerCase();
  let ms = 0;
  const m = t.match(/(\d+)\s*(minute|hour|day|week|month)/);
  if (t.includes("yesterday")) ms = 86400000;
  else if (m) {
    const n = parseInt(m[1], 10);
    const unit = m[2];
    const per: Record<string, number> = {
      minute: 60000,
      hour: 3600000,
      day: 86400000,
      week: 604800000,
      month: 2592000000,
    };
    ms = n * (per[unit] ?? 0);
  }
  return new Date(now - ms).toISOString();
}

export function parseTile(tile: ScrapedTile, now = Date.now()): ParsedJob {
  const text = tile.rawText.replace(/\s+/g, " ").trim();

  const idMatch = tile.url.match(/~([0-9a-zA-Z]{8,})/);
  const upworkId = idMatch ? `~${idMatch[1]}` : null;

  const isFixed = /fixed[-\s]?price/i.test(text) && !/hourly/i.test(text);

  const hourly = text.match(
    /hourly[:\s]*\$([\d.,]+)(?:\s*-\s*\$([\d.,]+))?/i,
  );
  // Prefer the amount next to "Est. budget" or right after "Fixed-price"
  // (avoids grabbing a $ figure from the description, e.g. "$1,000,000 market").
  const fixed =
    text.match(/est(?:imated)?\.?\s*budget[:\s]*\$([\d.,]+)/i) ||
    text.match(/fixed[-\s]?price[^$]{0,60}\$([\d,]+(?:\.\d+)?)/i) ||
    (isFixed ? text.match(/\$([\d,]+(?:\.\d+)?)/) : null);

  const exp = text.match(/\b(entry|intermediate|expert)\b/i);
  const proposals = text.match(
    /proposals?[:\s]*(?:less than\s*)?(\d+)(?:\s*to\s*(\d+))?/i,
  );
  const posted = text.match(/posted\s+(.+?ago|yesterday)/i);
  const spent = text.match(/\$([\d.,]+\s*[kKmM]?)\+?\s*(?:total\s*)?spent/i);

  // description: strip the listing-metadata lines, keep the real project text
  const META =
    /^(new$|new(?=fixed|hourly)|fixed[-\s]?price|hourly\b|posted\s|proposals?\b|payment (un)?verified|[\d,]+\s*spent|experience level$|hours? needed$|less than .*hrs|\d+\+?\s*hrs\/week|est\.?\s*(time|budget)|see more$|\$[\d,]|^(entry|intermediate|expert)$|worldwide$)/i;
  const description = tile.rawText
    .split(/\n+/)
    .map((l) => l.trim().replace(/^new(?=[A-Z])/, ""))
    .filter(
      (l) =>
        l &&
        l !== tile.title &&
        l.length > 1 &&
        !META.test(l) &&
        !/\bjobs\s*$/i.test(l), // drop skill/category footer lines
    )
    .slice(0, 8)
    .join("\n")
    .trim();

  const proposalCount = proposals
    ? parseInt(proposals[2] ?? proposals[1], 10)
    : null;

  return {
    upworkId,
    title: tile.title.trim(),
    description,
    jobType: isFixed ? "fixed" : "hourly",
    hourlyBudgetMin: isFixed ? null : money(hourly?.[1]),
    hourlyBudgetMax: isFixed ? null : money(hourly?.[2] ?? hourly?.[1]),
    fixedBudget: isFixed ? money(fixed?.[1]) : null,
    experienceLevel: exp
      ? exp[1][0].toUpperCase() + exp[1].slice(1).toLowerCase()
      : null,
    category: null,
    status: "saved",
    totalApplicants: proposalCount,
    skills: [...new Set(tile.skills.map((s) => s.trim()).filter(Boolean))],
    clientCountry: tile.location?.trim() || null,
    clientPaymentVerified: /payment verified/i.test(text),
    clientTotalSpent: money(spent?.[1]),
    postedAt: posted ? relativeToIso(posted[1], now) : new Date(now).toISOString(),
  };
}
