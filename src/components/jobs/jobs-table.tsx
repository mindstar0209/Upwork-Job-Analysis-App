"use client";

import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import type { JobWithSkills } from "./jobs-list";
import { StatusBadge } from "@/components/ui/status-badge";
import { budgetLabel, relativeTime } from "@/lib/format";
import { shortCat } from "@/lib/analytics";

export function JobsTable({ jobs }: { jobs: JobWithSkills[] }) {
  return (
    <div className="card-surface overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-sm">
          <thead>
            <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
              <th className="px-4 py-3 font-medium">Title</th>
              <th className="px-4 py-3 font-medium">Category</th>
              <th className="px-4 py-3 font-medium">Budget</th>
              <th className="px-4 py-3 font-medium">Client</th>
              <th className="px-4 py-3 font-medium">Proposals</th>
              <th className="px-4 py-3 font-medium">Posted</th>
              <th className="px-4 py-3 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {jobs.map((job) => (
              <tr
                key={job.id}
                className="border-b border-border/60 transition-colors last:border-0 hover:bg-muted/50"
              >
                <td className="max-w-xs px-4 py-3">
                  <Link
                    href={`/jobs/${job.id}`}
                    className="line-clamp-1 font-medium hover:text-primary"
                  >
                    {job.title}
                  </Link>
                  <span className="text-xs text-muted-foreground">
                    {job.experienceLevel} · {job.jobType}
                  </span>
                </td>
                <td className="px-4 py-3 text-muted-foreground">
                  {shortCat(job.category)}
                </td>
                <td className="whitespace-nowrap px-4 py-3 font-semibold text-primary">
                  {budgetLabel(job)}
                </td>
                <td className="px-4 py-3">
                  <span className="inline-flex items-center gap-1 text-muted-foreground">
                    {job.clientCountry ?? "—"}
                    {job.clientPaymentVerified && (
                      <ShieldCheck className="size-3.5 text-success" />
                    )}
                  </span>
                </td>
                <td className="px-4 py-3 text-muted-foreground">
                  {job.totalApplicants}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                  {job.postedAt ? relativeTime(job.postedAt) : "—"}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge status={job.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
