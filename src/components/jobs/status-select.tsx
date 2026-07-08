"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Loader2, ChevronDown } from "lucide-react";
import { JOB_STATUSES, STATUS_META } from "@/lib/constants";
import { updateStatusAction } from "@/app/actions";

export function StatusSelect({
  jobId,
  status,
}: {
  jobId: number;
  status: string;
}) {
  const [pending, start] = useTransition();

  return (
    <label className="relative inline-flex items-center">
      {pending ? (
        <Loader2 className="pointer-events-none absolute left-3 size-4 animate-spin text-primary" />
      ) : (
        <span
          className="pointer-events-none absolute left-3 size-2 rounded-full"
          style={{ background: "var(--primary)" }}
        />
      )}
      <select
        value={status}
        disabled={pending}
        onChange={(e) => {
          const next = e.target.value;
          start(async () => {
            const res = await updateStatusAction(jobId, next);
            if (res.ok) toast.success(`Marked as ${STATUS_META[next as keyof typeof STATUS_META]?.label ?? next}`);
            else toast.error(res.error ?? "Update failed");
          });
        }}
        className="h-9 appearance-none rounded-lg border border-border bg-card pl-8 pr-8 text-sm font-medium shadow-soft transition-colors hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
      >
        {JOB_STATUSES.map((s) => (
          <option key={s} value={s}>
            {STATUS_META[s].label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 size-4 text-muted-foreground" />
    </label>
  );
}
