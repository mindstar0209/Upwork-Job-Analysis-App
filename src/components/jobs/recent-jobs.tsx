import Link from "next/link";
import { ArrowRight, Clock, Users } from "lucide-react";
import type { JobRow } from "@/db/queries";
import { StatusBadge } from "@/components/ui/status-badge";
import { Badge } from "@/components/ui/badge";
import { budgetLabel, relativeTime } from "@/lib/format";
import { shortCat } from "@/lib/analytics";

export function RecentJobs({ jobs }: { jobs: JobRow[] }) {
  return (
    <section className="card-surface overflow-hidden">
      <div className="flex items-center justify-between p-5 pb-3">
        <div>
          <h3 className="text-sm font-semibold tracking-tight">Recent jobs</h3>
          <p className="text-xs text-muted-foreground">
            Latest postings you&apos;re tracking
          </p>
        </div>
        <Link
          href="/jobs"
          className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
        >
          View all <ArrowRight className="size-3.5" />
        </Link>
      </div>
      <ul className="divide-y divide-border">
        {jobs.map((job) => (
          <li key={job.id}>
            <Link
              href={`/jobs/${job.id}`}
              className="flex items-center gap-4 px-5 py-3 transition-colors hover:bg-muted/50"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <Badge tone="outline">{shortCat(job.category)}</Badge>
                  <StatusBadge status={job.status} />
                </div>
                <p className="mt-1 truncate text-sm font-medium">{job.title}</p>
                <div className="mt-0.5 flex items-center gap-3 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <Users className="size-3" />
                    {job.totalApplicants}
                  </span>
                  {job.postedAt && (
                    <span className="inline-flex items-center gap-1">
                      <Clock className="size-3" />
                      {relativeTime(job.postedAt)}
                    </span>
                  )}
                </div>
              </div>
              <span className="shrink-0 text-sm font-semibold text-primary">
                {budgetLabel(job)}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
