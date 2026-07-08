export function formatCurrency(value: number, opts: { compact?: boolean } = {}) {
  if (value == null || Number.isNaN(value)) return "—";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    notation: opts.compact ? "compact" : "standard",
    maximumFractionDigits: opts.compact ? 1 : value % 1 === 0 ? 0 : 2,
  }).format(value);
}

export function formatNumber(value: number, opts: { compact?: boolean } = {}) {
  if (value == null || Number.isNaN(value)) return "—";
  return new Intl.NumberFormat("en-US", {
    notation: opts.compact ? "compact" : "standard",
    maximumFractionDigits: 1,
  }).format(value);
}

export function formatPercent(value: number, digits = 0) {
  if (value == null || Number.isNaN(value)) return "—";
  return `${value.toFixed(digits)}%`;
}

export function formatRate(min?: number | null, max?: number | null) {
  if (min == null && max == null) return "—";
  if (min != null && max != null && min !== max)
    return `$${min}–$${max}/hr`;
  return `$${min ?? max}/hr`;
}

export function relativeTime(date: Date | string | number) {
  const d = new Date(date);
  const diff = Date.now() - d.getTime();
  const mins = Math.round(diff / 60000);
  const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  if (Math.abs(mins) < 60) return rtf.format(-mins, "minute");
  const hours = Math.round(mins / 60);
  if (Math.abs(hours) < 24) return rtf.format(-hours, "hour");
  const days = Math.round(hours / 24);
  if (Math.abs(days) < 30) return rtf.format(-days, "day");
  const months = Math.round(days / 30);
  if (Math.abs(months) < 12) return rtf.format(-months, "month");
  return rtf.format(-Math.round(months / 12), "year");
}

export function formatDate(date: Date | string | number) {
  return new Date(date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function budgetLabel(job: {
  jobType: string;
  hourlyBudgetMin?: number | null;
  hourlyBudgetMax?: number | null;
  fixedBudget?: number | null;
}) {
  if (job.jobType === "fixed") {
    return job.fixedBudget != null ? formatCurrency(job.fixedBudget) : "Fixed";
  }
  return formatRate(job.hourlyBudgetMin, job.hourlyBudgetMax);
}

export type FormatId =
  | "number"
  | "compact"
  | "currency"
  | "currencyCompact"
  | "percent"
  | "rate";

export function formatById(n: number, id: FormatId = "number"): string {
  switch (id) {
    case "currency":
      return formatCurrency(n);
    case "currencyCompact":
      return formatCurrency(n, { compact: true });
    case "compact":
      return formatNumber(n, { compact: true });
    case "percent":
      return formatPercent(n);
    case "rate":
      return `$${Math.round(n)}/hr`;
    default:
      return formatNumber(n);
  }
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}
