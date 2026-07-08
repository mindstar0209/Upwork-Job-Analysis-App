"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { LayoutGrid, Table2, Search, SlidersHorizontal, X } from "lucide-react";
import type { JobRow } from "@/db/queries";
import { JobCard } from "./job-card";
import { JobsTable } from "./jobs-table";
import { Input, Select } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { EXPERIENCE_LEVELS, JOB_STATUSES, STATUS_META } from "@/lib/constants";
import { cn } from "@/lib/utils";

export type JobWithSkills = JobRow & { skills: string[] };

function budgetValue(j: JobRow) {
  if (j.jobType === "fixed") return j.fixedBudget ?? 0;
  return j.hourlyBudgetMax ?? j.hourlyBudgetMin ?? 0;
}

export function JobsList({
  jobs,
  categories,
}: {
  jobs: JobWithSkills[];
  categories: string[];
}) {
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");
  const [jobType, setJobType] = useState("");
  const [experience, setExperience] = useState("");
  const [status, setStatus] = useState("");
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [sort, setSort] = useState<"recent" | "budget" | "applicants">(
    "recent",
  );
  const [view, setView] = useState<"grid" | "table">("grid");

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    let list = jobs.filter((j) => {
      if (needle && !`${j.title} ${j.skills.join(" ")}`.toLowerCase().includes(needle))
        return false;
      if (category && j.category !== category) return false;
      if (jobType && j.jobType !== jobType) return false;
      if (experience && j.experienceLevel !== experience) return false;
      if (status && j.status !== status) return false;
      if (verifiedOnly && !j.clientPaymentVerified) return false;
      return true;
    });
    list = [...list].sort((a, b) => {
      if (sort === "budget") return budgetValue(b) - budgetValue(a);
      if (sort === "applicants")
        return (b.totalApplicants ?? 0) - (a.totalApplicants ?? 0);
      return (
        new Date(b.postedAt ?? 0).getTime() -
        new Date(a.postedAt ?? 0).getTime()
      );
    });
    return list;
  }, [jobs, q, category, jobType, experience, status, verifiedOnly, sort]);

  const activeFilters =
    !!category || !!jobType || !!experience || !!status || verifiedOnly;

  const reset = () => {
    setCategory("");
    setJobType("");
    setExperience("");
    setStatus("");
    setVerifiedOnly(false);
    setQ("");
  };

  return (
    <div className="space-y-4">
      {/* toolbar */}
      <div className="card-surface p-4">
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search titles and skills…"
                className="pl-9"
              />
            </div>
            <div className="flex items-center gap-2">
              <Select
                value={sort}
                onChange={(e) => setSort(e.target.value as typeof sort)}
                className="w-40"
              >
                <option value="recent">Newest first</option>
                <option value="budget">Highest budget</option>
                <option value="applicants">Most proposals</option>
              </Select>
              <div className="flex rounded-lg border border-border p-0.5">
                <button
                  onClick={() => setView("grid")}
                  className={cn(
                    "grid size-8 place-items-center rounded-md transition-colors",
                    view === "grid"
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                  aria-label="Grid view"
                >
                  <LayoutGrid className="size-4" />
                </button>
                <button
                  onClick={() => setView("table")}
                  className={cn(
                    "grid size-8 place-items-center rounded-md transition-colors",
                    view === "table"
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                  aria-label="Table view"
                >
                  <Table2 className="size-4" />
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <SlidersHorizontal className="size-4 text-muted-foreground" />
            <Select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-auto min-w-[10rem]"
            >
              <option value="">All categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
            <Select
              value={jobType}
              onChange={(e) => setJobType(e.target.value)}
              className="w-auto"
            >
              <option value="">Any type</option>
              <option value="hourly">Hourly</option>
              <option value="fixed">Fixed-price</option>
            </Select>
            <Select
              value={experience}
              onChange={(e) => setExperience(e.target.value)}
              className="w-auto"
            >
              <option value="">Any level</option>
              {EXPERIENCE_LEVELS.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </Select>
            <Select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-auto"
            >
              <option value="">Any status</option>
              {JOB_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {STATUS_META[s].label}
                </option>
              ))}
            </Select>
            <button
              onClick={() => setVerifiedOnly((v) => !v)}
              className={cn(
                "h-9 rounded-lg border px-3 text-sm transition-colors",
                verifiedOnly
                  ? "border-primary/40 bg-primary-soft text-primary"
                  : "border-border text-muted-foreground hover:text-foreground",
              )}
            >
              Verified only
            </button>
            {activeFilters && (
              <Button variant="ghost" size="sm" onClick={reset}>
                <X className="size-3.5" /> Clear
              </Button>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between px-1">
        <p className="text-sm text-muted-foreground">
          <span className="font-semibold text-foreground">
            {filtered.length}
          </span>{" "}
          {filtered.length === 1 ? "job" : "jobs"}
        </p>
      </div>

      {filtered.length === 0 ? (
        <div className="card-surface grid-noise py-16 text-center text-sm text-muted-foreground">
          No jobs match your filters.
        </div>
      ) : view === "grid" ? (
        <motion.div
          layout
          className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
        >
          {filtered.map((job, i) => (
            <JobCard key={job.id} job={job} skills={job.skills} index={i} />
          ))}
        </motion.div>
      ) : (
        <JobsTable jobs={filtered} />
      )}
    </div>
  );
}
