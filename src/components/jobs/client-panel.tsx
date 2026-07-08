import {
  ShieldCheck,
  ShieldAlert,
  Phone,
  Star,
  MapPin,
  Wallet,
  UserCheck,
  Briefcase,
  Clock,
  DollarSign,
  FolderOpen,
  CalendarDays,
  ExternalLink,
} from "lucide-react";
import type { JobDetailRow } from "@/db/queries";
import { formatCurrency, formatPercent, initials, formatDate } from "@/lib/format";

/** Green 5-star rating with a fractional fill and the numeric value beside it. */
function StarRating({ value }: { value: number }) {
  const pct = Math.max(0, Math.min(1, value / 5)) * 100;
  const stars = [0, 1, 2, 3, 4];
  return (
    <div className="flex items-center gap-1.5">
      <span className="relative inline-flex" aria-hidden>
        <span className="flex text-muted-foreground/25">
          {stars.map((i) => (
            <Star key={i} className="size-4" />
          ))}
        </span>
        <span
          className="absolute left-0 top-0 flex overflow-hidden text-success"
          style={{ width: `${pct}%` }}
        >
          {stars.map((i) => (
            <Star key={i} className="size-4 shrink-0 fill-current" />
          ))}
        </span>
      </span>
      <span className="text-xs font-semibold tabular-nums text-foreground/80">
        {value.toFixed(1)}
      </span>
      <span className="sr-only">{value.toFixed(1)} out of 5 stars</span>
    </div>
  );
}

export function ClientPanel({
  job,
  fallbackLocation,
  fallbackRating,
}: {
  job: JobDetailRow;
  fallbackLocation?: string | null;
  fallbackRating?: number | null;
}) {
  // Always keep the review rating. Prefer whichever source carries an actual
  // score, but still show 0 ("no reviews yet") when that's all we have.
  const ratingCandidates = [job.clientRating, fallbackRating].filter(
    (r): r is number => r != null,
  );
  const rating = ratingCandidates.length ? Math.max(...ratingCandidates) : null;
  const stats = [
    {
      icon: Wallet,
      label: "Total spent",
      value:
        job.clientTotalSpent != null
          ? formatCurrency(job.clientTotalSpent, { compact: true })
          : null,
    },
    {
      icon: UserCheck,
      label: "Hire rate",
      value: job.clientHireRate ? formatPercent(job.clientHireRate) : null,
    },
    {
      icon: DollarSign,
      label: "Avg paid /hr",
      value:
        job.clientAvgHourlyPaid != null
          ? `$${job.clientAvgHourlyPaid.toFixed(2)}`
          : null,
    },
    {
      icon: Briefcase,
      label: "Hires",
      value: job.clientTotalHires != null ? `${job.clientTotalHires}` : null,
    },
    {
      icon: FolderOpen,
      label: "Open jobs",
      value: job.clientOpenJobs != null ? `${job.clientOpenJobs}` : null,
    },
    {
      icon: Briefcase,
      label: "Jobs posted",
      value:
        job.clientTotalJobsPosted != null ? `${job.clientTotalJobsPosted}` : null,
    },
    {
      icon: CalendarDays,
      label: "Member since",
      value: job.clientMemberSince ? formatDate(job.clientMemberSince) : null,
    },
  ].filter((s) => s.value != null);

  const otherJobs: { title: string; url?: string }[] = job.clientOtherJobsJson
    ? safeParse(job.clientOtherJobsJson)
    : [];

  const location =
    [job.clientCity, job.clientCountry].filter(Boolean).join(", ") ||
    (fallbackLocation ?? "");

  return (
    <div className="card-surface p-5">
      <h3 className="mb-4 text-sm font-semibold tracking-tight">
        About the client
      </h3>
      <div className="flex items-center gap-3">
        <div className="grid size-12 place-items-center rounded-xl bg-primary-soft text-sm font-semibold text-primary">
          {job.clientName ? initials(job.clientName) : "UP"}
        </div>
        <div className="min-w-0">
          <p className="truncate font-medium">{job.clientName ?? "Client"}</p>
          <p className="flex items-center gap-1 text-xs text-muted-foreground">
            <MapPin className="size-3" />
            {location || "Unknown"}
          </p>
          {job.clientLocalTime && (
            <p className="flex items-center gap-1 text-xs text-muted-foreground">
              <Clock className="size-3" />
              {job.clientLocalTime} local time
            </p>
          )}
        </div>
      </div>

      {rating != null && (
        <div className="mt-3">
          <StarRating value={rating} />
        </div>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        <span
          className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium ${
            job.clientPaymentVerified
              ? "border-success/30 bg-[color-mix(in_srgb,var(--success)_10%,transparent)] text-success"
              : "border-warning/30 bg-[color-mix(in_srgb,var(--warning)_10%,transparent)] text-warning"
          }`}
        >
          {job.clientPaymentVerified ? (
            <ShieldCheck className="size-3.5" />
          ) : (
            <ShieldAlert className="size-3.5" />
          )}
          Payment {job.clientPaymentVerified ? "verified" : "unverified"}
        </span>
        {job.clientPhoneVerified && (
          <span className="inline-flex items-center gap-1 rounded-lg border border-success/30 bg-[color-mix(in_srgb,var(--success)_10%,transparent)] px-2 py-1 text-[11px] font-medium text-success">
            <Phone className="size-3.5" /> Phone verified
          </span>
        )}
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-3">
        {stats.map((r) => {
          const Icon = r.icon;
          return (
            <div
              key={r.label}
              className="rounded-lg border border-border bg-muted/40 p-3"
            >
              <dt className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                <Icon className="size-3.5" />
                {r.label}
              </dt>
              <dd className="mt-1 text-sm font-semibold tabular-nums">
                {r.value}
              </dd>
            </div>
          );
        })}
      </dl>

      {otherJobs.length > 0 && (
        <div className="mt-5">
          <h4 className="mb-2 text-xs font-semibold text-muted-foreground">
            Other open jobs by this client
          </h4>
          <ul className="space-y-1.5">
            {otherJobs.slice(0, 6).map((j, i) => (
              <li key={i}>
                <a
                  href={j.url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1.5 text-xs text-foreground/80 transition-colors hover:text-primary"
                >
                  <ExternalLink className="size-3 shrink-0" />
                  <span className="truncate">{j.title}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function safeParse(s: string): { title: string; url?: string }[] {
  try {
    const v = JSON.parse(s);
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}
