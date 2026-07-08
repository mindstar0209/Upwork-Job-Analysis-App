"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Loader2, Trash2, Database, Terminal } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { clearDataAction } from "@/app/actions";

export function ClearDataButton() {
  const [pending, start] = useTransition();
  return (
    <Button
      variant="outline"
      disabled={pending}
      onClick={() =>
        start(async () => {
          await clearDataAction();
          toast.success("All data cleared");
        })
      }
    >
      {pending ? (
        <Loader2 className="size-4 animate-spin" />
      ) : (
        <Trash2 className="size-4" />
      )}
      Clear all data
    </Button>
  );
}

export function EmptyState({
  title = "No live data yet",
  description = "This dashboard only shows real Upwork jobs. Pull some in with the scraper, then refresh.",
}: {
  title?: string;
  description?: string;
}) {
  return (
    <div className="card-surface grid-noise flex flex-col items-center justify-center gap-4 px-6 py-20 text-center">
      <div className="grid size-16 place-items-center rounded-2xl bg-primary-soft text-primary">
        <Database className="size-7" />
      </div>
      <div className="max-w-md">
        <h2 className="text-lg font-semibold">{title}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      </div>
      <div className="w-full max-w-md rounded-xl border border-border bg-muted/40 p-4 text-left">
        <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
          <Terminal className="size-3.5" /> Pull live jobs (no login)
        </p>
        <code className="block rounded-lg bg-card px-3 py-2 font-mono text-xs">
          npm run scrape:public -- shopify
        </code>
        <p className="mt-2 text-[11px] text-muted-foreground">
          Or the full field set from your signed-in search:{" "}
          <code className="font-mono">npm run scrape:search -- shopify</code>
        </p>
      </div>
      <Link
        href="/settings"
        className="text-xs font-semibold text-primary hover:underline"
      >
        Connect Upwork &amp; manage data in Settings →
      </Link>
    </div>
  );
}
