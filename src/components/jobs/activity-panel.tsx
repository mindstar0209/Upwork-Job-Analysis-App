import {
  Activity,
  Eye,
  Users,
  MessageSquare,
  Send,
  MailQuestion,
  Ticket,
} from "lucide-react";
import type { JobDetailRow } from "@/db/queries";

export function ActivityPanel({ job }: { job: JobDetailRow }) {
  const rows: { icon: React.ComponentType<{ className?: string }>; label: string; value: string }[] =
    [];
  const add = (
    icon: React.ComponentType<{ className?: string }>,
    label: string,
    value: string | number | null | undefined,
  ) => {
    if (value != null && value !== "") rows.push({ icon, label, value: String(value) });
  };

  add(Users, "Proposals", job.proposalsRange ?? job.totalApplicants);
  add(Eye, "Last viewed by client", job.lastViewedByClient);
  add(MessageSquare, "Interviewing", job.interviewing);
  add(Send, "Invites sent", job.invitesSent);
  add(MailQuestion, "Unanswered invites", job.unansweredInvites);
  add(Ticket, "Connects to apply", job.connectsRequired);

  if (rows.length === 0) {
    return (
      <div className="card-surface p-5">
        <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold tracking-tight">
          <span className="grid size-7 place-items-center rounded-lg bg-primary-soft text-primary">
            <Activity className="size-4" />
          </span>
          Activity on this job
        </h3>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Proposals, interviewing, invites and last-viewed are captured when you
          scrape while signed in:
        </p>
        <code className="mt-2 block rounded-lg bg-muted/60 px-2.5 py-1.5 font-mono text-[11px]">
          npm run scrape:search -- shopify
        </code>
      </div>
    );
  }

  return (
    <div className="card-surface p-5">
      <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold tracking-tight">
        <span className="grid size-7 place-items-center rounded-lg bg-primary-soft text-primary">
          <Activity className="size-4" />
        </span>
        Activity on this job
      </h3>
      <dl className="divide-y divide-border">
        {rows.map((r) => {
          const Icon = r.icon;
          return (
            <div key={r.label} className="flex items-center justify-between py-2">
              <dt className="flex items-center gap-2 text-xs text-muted-foreground">
                <Icon className="size-3.5" />
                {r.label}
              </dt>
              <dd className="text-sm font-semibold tabular-nums">{r.value}</dd>
            </div>
          );
        })}
      </dl>
    </div>
  );
}
