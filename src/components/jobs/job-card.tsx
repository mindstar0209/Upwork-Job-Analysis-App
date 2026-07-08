"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  MapPin,
  Users,
  Clock,
  ShieldCheck,
  Star,
  DollarSign,
} from "lucide-react";
import type { JobRow } from "@/db/queries";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/ui/status-badge";
import { budgetLabel, relativeTime } from "@/lib/format";
import { shortCat } from "@/lib/analytics";

export function JobCard({
  job,
  skills = [],
  index = 0,
}: {
  job: JobRow;
  skills?: string[];
  index?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: Math.min(index * 0.03, 0.3) }}
    >
      <Link
        href={`/jobs/${job.id}`}
        className="card-surface group flex h-full flex-col gap-3 p-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-elevated"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="mb-1 flex flex-wrap items-center gap-1.5">
              <Badge tone="outline">{shortCat(job.category)}</Badge>
              {job.experienceLevel && (
                <Badge tone="muted">{job.experienceLevel}</Badge>
              )}
            </div>
            <h3 className="line-clamp-2 font-semibold leading-snug tracking-tight transition-colors group-hover:text-primary">
              {job.title}
            </h3>
          </div>
          <StatusBadge status={job.status} />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {skills.slice(0, 4).map((s) => (
            <span
              key={s}
              className="rounded-md bg-muted px-2 py-0.5 text-[11px] text-muted-foreground"
            >
              {s}
            </span>
          ))}
          {skills.length > 4 && (
            <span className="rounded-md px-2 py-0.5 text-[11px] text-muted-foreground">
              +{skills.length - 4}
            </span>
          )}
        </div>

        <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1 font-semibold text-foreground">
            <DollarSign className="size-3.5 text-primary" />
            {budgetLabel(job)}
          </span>
          <span className="inline-flex items-center gap-1">
            <Users className="size-3.5" />
            {job.totalApplicants} proposals
          </span>
          {job.postedAt && (
            <span className="inline-flex items-center gap-1">
              <Clock className="size-3.5" />
              {relativeTime(job.postedAt)}
            </span>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-border pt-3 text-xs">
          <span className="inline-flex items-center gap-1.5 text-muted-foreground">
            <MapPin className="size-3.5" />
            {job.clientName ?? "Client"}
            {job.clientCountry ? ` · ${job.clientCountry}` : ""}
          </span>
          <span className="flex items-center gap-2">
            {job.clientPaymentVerified && (
              <span className="inline-flex items-center gap-0.5 text-success">
                <ShieldCheck className="size-3.5" />
              </span>
            )}
            {!!job.clientRating && (
              <span className="inline-flex items-center gap-0.5 text-warning">
                <Star className="size-3.5 fill-current" />
                {job.clientRating.toFixed(1)}
              </span>
            )}
          </span>
        </div>
      </Link>
    </motion.div>
  );
}
