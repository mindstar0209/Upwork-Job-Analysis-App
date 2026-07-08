/**
 * Pure aggregation helpers — turn DB rows into chart-ready datasets.
 * No DB or server-only imports so these stay portable/testable.
 */

export type JobLike = {
  jobType: string;
  hourlyBudgetMin: number | null;
  hourlyBudgetMax: number | null;
  fixedBudget: number | null;
  experienceLevel: string | null;
  category: string | null;
  status: string;
  totalApplicants: number | null;
  postedAt: Date | string | null;
  clientCountry: string | null;
  clientPaymentVerified: boolean | null;
};

export type SkillStatLike = {
  skill: string;
  category: string | null;
  jobType: string;
  rate: number | null;
};

export type ClientLike = {
  totalSpent: number | null;
  hireRate: number | null;
  paymentVerified: boolean | null;
  rating: number | null;
};

const avg = (nums: number[]) =>
  nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : 0;

const median = (nums: number[]) => {
  if (!nums.length) return 0;
  const s = [...nums].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

const midHourly = (j: JobLike) => {
  if (j.jobType !== "hourly") return null;
  if (j.hourlyBudgetMin != null && j.hourlyBudgetMax != null)
    return (j.hourlyBudgetMin + j.hourlyBudgetMax) / 2;
  return j.hourlyBudgetMax ?? j.hourlyBudgetMin;
};

const monthKey = (d: Date | string | null) => {
  if (!d) return null;
  const date = new Date(d);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
};

const monthLabel = (key: string) => {
  const [y, m] = key.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString("en-US", {
    month: "short",
    year: "2-digit",
  });
};

// ---------------- overview ----------------
export function overviewStats(jobs: JobLike[]) {
  const hourly = jobs.filter((j) => j.jobType === "hourly");
  const fixed = jobs.filter((j) => j.jobType === "fixed");
  const hourlyRates = hourly
    .map(midHourly)
    .filter((n): n is number => n != null);
  const fixedBudgets = fixed
    .map((j) => j.fixedBudget)
    .filter((n): n is number => n != null);

  const catCount = tally(jobs.map((j) => j.category ?? "Other"));
  const topCategory = [...catCount.entries()].sort((a, b) => b[1] - a[1])[0];

  const verified = jobs.filter((j) => j.clientPaymentVerified).length;
  const weekAgo = Date.now() - 7 * 86400000;
  const newThisWeek = jobs.filter(
    (j) => j.postedAt && new Date(j.postedAt).getTime() >= weekAgo,
  ).length;

  return {
    totalJobs: jobs.length,
    avgHourlyRate: avg(hourlyRates),
    avgFixedBudget: avg(fixedBudgets),
    medianFixedBudget: median(fixedBudgets),
    medianHourlyRate: median(hourlyRates),
    hourlyCount: hourly.length,
    fixedCount: fixed.length,
    topCategory: topCategory?.[0] ?? "—",
    topCategoryCount: topCategory?.[1] ?? 0,
    verifiedPct: jobs.length ? (verified / jobs.length) * 100 : 0,
    avgApplicants: avg(
      jobs.map((j) => j.totalApplicants ?? 0).filter((n) => n > 0),
    ),
    wonCount: jobs.filter((j) => j.status === "won").length,
    appliedCount: jobs.filter((j) =>
      ["applied", "interviewing", "won", "lost"].includes(j.status),
    ).length,
    newThisWeek,
  };
}

function tally<T>(arr: T[]) {
  const m = new Map<T, number>();
  for (const x of arr) m.set(x, (m.get(x) ?? 0) + 1);
  return m;
}

// ---------------- budget & rate ----------------
export function hourlyRateHistogram(jobs: JobLike[]) {
  const buckets = [
    [0, 15], [15, 30], [30, 50], [50, 75], [75, 100], [100, 150], [150, 999],
  ];
  const labels = ["<$15", "$15–30", "$30–50", "$50–75", "$75–100", "$100–150", "$150+"];
  const counts = new Array(buckets.length).fill(0);
  for (const j of jobs) {
    const r = midHourly(j);
    if (r == null) continue;
    const idx = buckets.findIndex(([lo, hi]) => r >= lo && r < hi);
    if (idx >= 0) counts[idx]++;
  }
  return labels.map((label, i) => ({ label, count: counts[i] }));
}

export function budgetByCategory(jobs: JobLike[]) {
  const map = new Map<string, { hourly: number[]; fixed: number[] }>();
  for (const j of jobs) {
    const cat = shortCat(j.category);
    const e = map.get(cat) ?? { hourly: [], fixed: [] };
    const h = midHourly(j);
    if (h != null) e.hourly.push(h);
    if (j.jobType === "fixed" && j.fixedBudget != null) e.fixed.push(j.fixedBudget);
    map.set(cat, e);
  }
  return [...map.entries()]
    .map(([category, v]) => ({
      category,
      avgHourly: Math.round(avg(v.hourly)),
      avgFixed: Math.round(avg(v.fixed)),
      count: v.hourly.length + v.fixed.length,
    }))
    .sort((a, b) => b.avgHourly - a.avgHourly);
}

export function rateTrend(jobs: JobLike[]) {
  const map = new Map<string, number[]>();
  for (const j of jobs) {
    const k = monthKey(j.postedAt);
    const r = midHourly(j);
    if (!k || r == null) continue;
    const arr = map.get(k) ?? [];
    arr.push(r);
    map.set(k, arr);
  }
  return [...map.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([k, rates]) => ({
      month: monthLabel(k),
      avgRate: Math.round(avg(rates)),
      jobs: rates.length,
    }));
}

export function jobTypeSplit(jobs: JobLike[]) {
  const hourly = jobs.filter((j) => j.jobType === "hourly").length;
  const fixed = jobs.length - hourly;
  return [
    { name: "Hourly", value: hourly },
    { name: "Fixed-price", value: fixed },
  ];
}

export function experienceDistribution(jobs: JobLike[]) {
  const order = ["Entry", "Intermediate", "Expert"];
  const m = tally(jobs.map((j) => j.experienceLevel ?? "Unknown"));
  return order
    .filter((o) => m.has(o))
    .map((level) => ({ level, count: m.get(level) ?? 0 }));
}

// ---------------- skills & category ----------------
export function topSkills(rows: SkillStatLike[], limit = 12) {
  const map = new Map<string, { count: number; rates: number[] }>();
  for (const r of rows) {
    const e = map.get(r.skill) ?? { count: 0, rates: [] };
    e.count++;
    if (r.rate != null) e.rates.push(r.rate);
    map.set(r.skill, e);
  }
  return [...map.entries()]
    .map(([skill, v]) => ({
      skill,
      count: v.count,
      avgRate: Math.round(avg(v.rates)),
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}

export function categoryBreakdown(jobs: JobLike[]) {
  const m = tally(jobs.map((j) => shortCat(j.category)));
  return [...m.entries()]
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);
}

/** treemap-friendly category → subcategory would need subcat; use category sizes */
export function categoryTreemap(jobs: JobLike[]) {
  return categoryBreakdown(jobs).map((c) => ({
    name: c.name,
    size: c.value,
  }));
}

// ---------------- client quality ----------------
export function clientSpendDistribution(clients: ClientLike[]) {
  const buckets = [
    [0, 1000], [1000, 5000], [5000, 25000], [25000, 100000], [100000, Infinity],
  ];
  const labels = ["<$1k", "$1k–5k", "$5k–25k", "$25k–100k", "$100k+"];
  const counts = new Array(buckets.length).fill(0);
  for (const c of clients) {
    const s = c.totalSpent ?? 0;
    const idx = buckets.findIndex(([lo, hi]) => s >= lo && s < hi);
    if (idx >= 0) counts[idx]++;
  }
  return labels.map((label, i) => ({ label, count: counts[i] }));
}

export function paymentVerifiedStats(clients: ClientLike[]) {
  const verified = clients.filter((c) => c.paymentVerified).length;
  return {
    verified,
    unverified: clients.length - verified,
    pct: clients.length ? (verified / clients.length) * 100 : 0,
  };
}

export function hireRateDistribution(clients: ClientLike[]) {
  const buckets = [
    [0, 25], [25, 50], [50, 75], [75, 101],
  ];
  const labels = ["0–25%", "25–50%", "50–75%", "75–100%"];
  const counts = new Array(buckets.length).fill(0);
  for (const c of clients) {
    const h = c.hireRate ?? 0;
    const idx = buckets.findIndex(([lo, hi]) => h >= lo && h < hi);
    if (idx >= 0) counts[idx]++;
  }
  return labels.map((label, i) => ({ label, count: counts[i] }));
}

export function ratingDistribution(clients: ClientLike[]) {
  const bins = ["<3.0", "3.0–3.5", "3.5–4.0", "4.0–4.5", "4.5–5.0"];
  const ranges = [
    [0, 3], [3, 3.5], [3.5, 4], [4, 4.5], [4.5, 5.01],
  ];
  const counts = new Array(bins.length).fill(0);
  for (const c of clients) {
    const r = c.rating ?? 0;
    if (r <= 0) continue;
    const idx = ranges.findIndex(([lo, hi]) => r >= lo && r < hi);
    if (idx >= 0) counts[idx]++;
  }
  return bins.map((label, i) => ({ label, count: counts[i] }));
}

export function jobsByCountry(jobs: JobLike[], limit = 8) {
  const m = tally(jobs.map((j) => j.clientCountry ?? "Unknown"));
  return [...m.entries()]
    .map(([country, count]) => ({ country, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}

// ---------------- funnel ----------------
export function statusFunnel(jobs: JobLike[]) {
  const m = tally(jobs.map((j) => j.status));
  const saved = jobs.length;
  const applied =
    (m.get("applied") ?? 0) +
    (m.get("interviewing") ?? 0) +
    (m.get("won") ?? 0) +
    (m.get("lost") ?? 0);
  const interviewing =
    (m.get("interviewing") ?? 0) + (m.get("won") ?? 0);
  const won = m.get("won") ?? 0;
  return [
    { stage: "Saved", count: saved },
    { stage: "Applied", count: applied },
    { stage: "Interviewing", count: interviewing },
    { stage: "Won", count: won },
  ];
}

// short category label for axes
export function shortCat(cat: string | null) {
  if (!cat) return "Other";
  return cat
    .replace("Web, Mobile & Software Dev", "Web & Software")
    .replace("Data Science & Analytics", "Data & Analytics")
    .replace("AI & Machine Learning", "AI & ML")
    .replace("Design & Creative", "Design")
    .replace("Sales & Marketing", "Marketing");
}
