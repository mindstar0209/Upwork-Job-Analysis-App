import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Clock,
  Users,
  DollarSign,
  Briefcase,
  Layers,
  Gauge,
  CalendarDays,
  FolderKanban,
  ExternalLink,
} from "lucide-react";
import { getJobDetail, getSkillsForJob } from "@/db/queries";
import { Badge } from "@/components/ui/badge";
import { StatusSelect } from "@/components/jobs/status-select";
import { ClientPanel } from "@/components/jobs/client-panel";
import { ActivityPanel } from "@/components/jobs/activity-panel";
import { budgetLabel, formatDate, relativeTime } from "@/lib/format";
import { shortCat } from "@/lib/analytics";
import { parseScrapedDescription } from "@/lib/description";

export default async function JobDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const job = getJobDetail(Number(id));
  if (!job) notFound();
  const skills = getSkillsForJob(job.id);
  const parsed = parseScrapedDescription(job.description);

  const facts = [
    { icon: DollarSign, label: "Budget", value: budgetLabel(job) },
    {
      icon: Briefcase,
      label: "Type",
      value: job.jobType === "hourly" ? "Hourly" : "Fixed-price",
    },
    { icon: Gauge, label: "Experience", value: job.experienceLevel ?? "—" },
    { icon: Clock, label: "Duration", value: job.duration ?? "—" },
    ...(job.projectType
      ? [{ icon: FolderKanban, label: "Project type", value: job.projectType }]
      : [{ icon: Layers, label: "Workload", value: job.workload ?? "—" }]),
    {
      icon: Users,
      label: "Proposals",
      value: job.proposalsRange ?? `${job.totalApplicants ?? 0}`,
    },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <Link
        href="/jobs"
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> Back to jobs
      </Link>

      {/* header */}
      <div className="card-surface p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="mb-2 flex flex-wrap items-center gap-1.5">
              <Badge tone="primary">{shortCat(job.category)}</Badge>
              {job.subcategory && (
                <Badge tone="outline">{job.subcategory}</Badge>
              )}
              {job.experienceLevel && (
                <Badge tone="muted">{job.experienceLevel}</Badge>
              )}
            </div>
            <h1 className="text-xl font-semibold leading-snug tracking-tight sm:text-2xl">
              {job.title}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-1 font-semibold text-primary">
                <DollarSign className="size-4" />
                {budgetLabel(job)}
              </span>
              {job.postedAt && (
                <span className="inline-flex items-center gap-1">
                  <CalendarDays className="size-4" />
                  Posted {relativeTime(job.postedAt)}
                </span>
              )}
              <span className="inline-flex items-center gap-1">
                <Users className="size-4" />
                {job.totalApplicants} proposals
              </span>
            </div>
          </div>
          <StatusSelect jobId={job.id} status={job.status} />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          {/* facts */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {facts.map((f) => {
              const Icon = f.icon;
              return (
                <div key={f.label} className="card-surface p-4">
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Icon className="size-3.5" />
                    {f.label}
                  </div>
                  <div className="mt-1 text-sm font-semibold">{f.value}</div>
                </div>
              );
            })}
          </div>

          {/* description */}
          <div className="card-surface p-6">
            <h2 className="mb-3 text-sm font-semibold tracking-tight">
              Job description
            </h2>
            <p className="whitespace-pre-line text-sm leading-relaxed text-foreground/85">
              {parsed.summary || "No description available."}
            </p>
          </div>

          {/* skills */}
          {skills.length > 0 && (
            <div className="card-surface p-6">
              <h2 className="mb-3 text-sm font-semibold tracking-tight">
                Skills &amp; expertise
              </h2>
              <div className="flex flex-wrap gap-2">
                {skills.map((s) => (
                  <span
                    key={s}
                    className="rounded-lg border border-border bg-muted/50 px-3 py-1 text-xs font-medium"
                  >
                    {s}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <ActivityPanel job={job} />
          <ClientPanel
            job={job}
            fallbackLocation={parsed.clientLocation}
            fallbackRating={parsed.clientRating}
          />
          <div className="card-surface p-5 text-xs text-muted-foreground">
            <div className="flex justify-between py-1">
              <span>Job ID</span>
              <span className="font-mono">{job.upworkId ?? job.id}</span>
            </div>
            {job.postedAt && (
              <div className="flex justify-between py-1">
                <span>Posted</span>
                <span>{formatDate(job.postedAt)}</span>
              </div>
            )}
            {job.jobUrl && (
              <a
                href={job.jobUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-2 inline-flex items-center gap-1.5 font-medium text-primary hover:underline"
              >
                <ExternalLink className="size-3.5" /> View on Upwork
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
