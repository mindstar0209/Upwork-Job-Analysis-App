import { Badge } from "./badge";
import { STATUS_META, type JobStatus } from "@/lib/constants";

const toneMap = {
  muted: "muted",
  blue: "blue",
  amber: "amber",
  green: "green",
  red: "red",
} as const;

export function StatusBadge({ status }: { status: string }) {
  const meta = STATUS_META[status as JobStatus] ?? {
    label: status,
    tone: "muted",
  };
  return (
    <Badge tone={toneMap[meta.tone as keyof typeof toneMap] ?? "muted"}>
      {meta.label}
    </Badge>
  );
}
