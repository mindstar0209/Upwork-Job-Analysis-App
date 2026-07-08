"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useSearchParams } from "next/navigation";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import {
  Plug,
  KeyRound,
  RefreshCw,
  Loader2,
  Upload,
  Check,
  Copy,
  Trash2,
  Palette,
  Sun,
  Moon,
  Monitor,
  Link2,
  Search,
  Database,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ClearDataButton } from "@/components/data-actions";
import { useAccent } from "@/components/providers";
import { ACCENTS } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { parseCsv, rowToImportedJob } from "@/lib/csv";
import {
  saveCredentialsAction,
  syncUpworkAction,
  disconnectUpworkAction,
  importJobsAction,
  saveSearchAction,
  deleteSearchAction,
} from "@/app/actions";

type Props = {
  connected: boolean;
  hasCredentials: boolean;
  lastSyncedAt: string | null;
  savedSearches: { id: number; label: string; query: string | null }[];
  jobCount: number;
};

function SectionCard({
  icon,
  title,
  description,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <Card className="p-6">
      <div className="mb-5 flex items-start gap-3">
        <span className="grid size-9 place-items-center rounded-lg bg-primary-soft text-primary [&_svg]:size-4.5">
          {icon}
        </span>
        <div>
          <h2 className="text-sm font-semibold tracking-tight">{title}</h2>
          <p className="text-xs text-muted-foreground">{description}</p>
        </div>
      </div>
      {children}
    </Card>
  );
}

export function SettingsView(props: Props) {
  const params = useSearchParams();

  useEffect(() => {
    if (params.get("connected")) toast.success("Upwork account connected 🎉");
    const err = params.get("error");
    if (err)
      toast.error(
        err === "missing_credentials"
          ? "Add your Client ID & Secret first"
          : err === "state"
            ? "Auth failed: state mismatch"
            : "Could not connect to Upwork",
      );
  }, [params]);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <ConnectSection {...props} />
      <div className="grid gap-6 lg:grid-cols-2">
        <ImportSection />
        <DataSection jobCount={props.jobCount} />
      </div>
      <SavedSearchesSection searches={props.savedSearches} />
      <AppearanceSection />
    </div>
  );
}

/* ------------------------- connect + sync ------------------------- */
function ConnectSection({
  connected,
  hasCredentials,
  lastSyncedAt,
}: Props) {
  const [clientKey, setClientKey] = useState("");
  const [clientSecret, setClientSecret] = useState("");
  const [query, setQuery] = useState("react developer");
  const [savingCreds, startSaveCreds] = useTransition();
  const [syncing, startSync] = useTransition();
  const [origin, setOrigin] = useState("");

  useEffect(() => setOrigin(window.location.origin), []);
  const redirectUri = origin ? `${origin}/api/upwork/callback` : "";

  return (
    <SectionCard
      icon={<Plug />}
      title="Upwork API connection"
      description="Pull real job postings via the official Upwork GraphQL API."
    >
      <div className="mb-4 flex items-center gap-2">
        <span className="text-xs text-muted-foreground">Status:</span>
        {connected ? (
          <Badge tone="green">
            <Check className="size-3" /> Connected
          </Badge>
        ) : hasCredentials ? (
          <Badge tone="amber">Credentials saved · not authorized</Badge>
        ) : (
          <Badge tone="muted">Not connected</Badge>
        )}
        {lastSyncedAt && (
          <span className="text-xs text-muted-foreground">
            · last sync {lastSyncedAt}
          </span>
        )}
      </div>

      {/* credentials */}
      <div className="space-y-3 rounded-lg border border-border bg-muted/30 p-4">
        <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
          <KeyRound className="size-3.5" /> App credentials
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          <Input
            placeholder="Client ID"
            value={clientKey}
            onChange={(e) => setClientKey(e.target.value)}
          />
          <Input
            type="password"
            placeholder="Client Secret"
            value={clientSecret}
            onChange={(e) => setClientSecret(e.target.value)}
          />
        </div>
        {redirectUri && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Link2 className="size-3.5 shrink-0" />
            <span className="shrink-0">Redirect URI:</span>
            <code className="truncate rounded bg-card px-1.5 py-0.5 font-mono text-[11px]">
              {redirectUri}
            </code>
            <button
              onClick={() => {
                navigator.clipboard.writeText(redirectUri);
                toast.success("Redirect URI copied");
              }}
              className="text-muted-foreground hover:text-foreground"
            >
              <Copy className="size-3.5" />
            </button>
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="secondary"
            disabled={savingCreds}
            onClick={() =>
              startSaveCreds(async () => {
                const res = await saveCredentialsAction(clientKey, clientSecret);
                if (res.ok) toast.success("Credentials saved");
                else toast.error(res.error ?? "Failed to save");
              })
            }
          >
            {savingCreds ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <KeyRound className="size-4" />
            )}
            Save credentials
          </Button>
          <a href="/api/upwork/auth">
            <Button size="sm" disabled={!hasCredentials}>
              <Plug className="size-4" />
              {connected ? "Re-authorize" : "Connect Upwork"}
            </Button>
          </a>
          {connected && (
            <Button
              size="sm"
              variant="outline"
              onClick={async () => {
                await disconnectUpworkAction();
                toast.success("Disconnected");
              }}
            >
              Disconnect
            </Button>
          )}
        </div>
        <p className="text-[11px] text-muted-foreground">
          Create an app at{" "}
          <a
            href="https://www.upwork.com/developer"
            target="_blank"
            rel="noreferrer"
            className="text-primary hover:underline"
          >
            upwork.com/developer
          </a>{" "}
          and register the redirect URI above.
        </p>
      </div>

      {/* sync */}
      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder="Search query, e.g. 'next.js developer'"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={async () => {
              await saveSearchAction(query || "All jobs", query, "{}");
              toast.success("Search saved");
            }}
          >
            Save
          </Button>
          <Button
            disabled={syncing}
            onClick={() =>
              startSync(async () => {
                const res = await syncUpworkAction(query);
                if (res.ok)
                  toast.success("Sync complete", {
                    description: `${res.inserted} jobs imported of ${res.total} found`,
                  });
                else toast.error(res.error ?? "Sync failed");
              })
            }
          >
            {syncing ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <RefreshCw className="size-4" />
            )}
            Sync jobs
          </Button>
        </div>
      </div>
    </SectionCard>
  );
}

/* ------------------------- import ------------------------- */
function ImportSection() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [pending, start] = useTransition();

  async function handleFile(file: File) {
    const text = await file.text();
    let items;
    try {
      const trimmed = text.trim();
      if (trimmed.startsWith("[") || trimmed.startsWith("{")) {
        const json = JSON.parse(trimmed);
        const arr = Array.isArray(json) ? json : [json];
        items = arr.map(rowToImportedJob);
      } else {
        items = parseCsv(text).map(rowToImportedJob);
      }
    } catch {
      toast.error("Could not parse file");
      return;
    }
    const valid = items.filter((i) => i.title);
    if (!valid.length) {
      toast.error("No rows with a title found");
      return;
    }
    start(async () => {
      const res = await importJobsAction(valid);
      if (res.ok)
        toast.success(`Imported ${res.inserted} jobs`);
      else toast.error(res.error ?? "Import failed");
    });
  }

  return (
    <SectionCard
      icon={<Upload />}
      title="Import jobs"
      description="Bring in postings from a CSV or JSON export."
    >
      <input
        ref={inputRef}
        type="file"
        accept=".csv,.json,application/json,text/csv"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleFile(f);
          e.target.value = "";
        }}
      />
      <button
        onClick={() => inputRef.current?.click()}
        disabled={pending}
        className="grid-noise flex w-full flex-col items-center gap-2 rounded-xl border border-dashed border-border py-8 text-center transition-colors hover:border-primary/50 hover:bg-muted/40"
      >
        {pending ? (
          <Loader2 className="size-6 animate-spin text-primary" />
        ) : (
          <Upload className="size-6 text-muted-foreground" />
        )}
        <span className="text-sm font-medium">Choose CSV or JSON file</span>
        <span className="text-xs text-muted-foreground">
          Columns: title, jobType, hourlyBudgetMin/Max, category, skills…
        </span>
      </button>
    </SectionCard>
  );
}

/* ------------------------- data ------------------------- */
function DataSection({ jobCount }: { jobCount: number }) {
  return (
    <SectionCard
      icon={<Database />}
      title="Data"
      description="All jobs here are real, pulled from Upwork."
    >
      <p className="mb-4 text-sm text-muted-foreground">
        Currently tracking{" "}
        <span className="font-semibold text-foreground">{jobCount}</span> live
        jobs. Pull more with{" "}
        <code className="font-mono text-xs">npm run scrape:public -- &lt;skill&gt;</code>{" "}
        or <code className="font-mono text-xs">npm run scrape:search</code>.
      </p>
      <div className="flex flex-wrap gap-2">
        <ClearDataButton />
      </div>
    </SectionCard>
  );
}

/* ------------------------- saved searches ------------------------- */
function SavedSearchesSection({
  searches,
}: {
  searches: Props["savedSearches"];
}) {
  if (!searches.length) return null;
  return (
    <SectionCard
      icon={<Search />}
      title="Saved searches"
      description="Quick access to your Upwork search queries."
    >
      <ul className="flex flex-col gap-2">
        {searches.map((s) => (
          <li
            key={s.id}
            className="flex items-center justify-between rounded-lg border border-border bg-muted/30 px-3 py-2"
          >
            <div>
              <p className="text-sm font-medium">{s.label}</p>
              {s.query && (
                <p className="font-mono text-xs text-muted-foreground">
                  {s.query}
                </p>
              )}
            </div>
            <button
              onClick={async () => {
                await deleteSearchAction(s.id);
                toast.success("Search removed");
              }}
              className="text-muted-foreground transition-colors hover:text-destructive"
            >
              <Trash2 className="size-4" />
            </button>
          </li>
        ))}
      </ul>
    </SectionCard>
  );
}

/* ------------------------- appearance ------------------------- */
function AppearanceSection() {
  const { theme, setTheme } = useTheme();
  const { accent, setAccent } = useAccent();
  const modes = [
    { id: "light", icon: <Sun className="size-4" />, label: "Light" },
    { id: "dark", icon: <Moon className="size-4" />, label: "Dark" },
    { id: "system", icon: <Monitor className="size-4" />, label: "System" },
  ];

  return (
    <SectionCard
      icon={<Palette />}
      title="Appearance"
      description="Personalize the theme and accent color."
    >
      <div className="space-y-4">
        <div>
          <p className="mb-2 text-xs font-medium text-muted-foreground">Theme</p>
          <div className="flex gap-2">
            {modes.map((m) => (
              <button
                key={m.id}
                onClick={() => setTheme(m.id)}
                className={cn(
                  "flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm transition-colors",
                  theme === m.id
                    ? "border-primary/50 bg-primary-soft text-primary"
                    : "border-border text-muted-foreground hover:text-foreground",
                )}
              >
                {m.icon}
                {m.label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-2 text-xs font-medium text-muted-foreground">
            Accent
          </p>
          <div className="flex flex-wrap gap-2">
            {ACCENTS.map((a) => (
              <button
                key={a.id}
                onClick={() => setAccent(a.id)}
                aria-label={a.label}
                className={cn(
                  "size-9 rounded-full shadow-soft ring-offset-2 ring-offset-background transition-all",
                  accent === a.id
                    ? "ring-2 ring-primary"
                    : "hover:scale-110",
                )}
                style={{ background: a.color }}
              >
                {accent === a.id && (
                  <Check className="mx-auto size-4 text-white" />
                )}
              </button>
            ))}
          </div>
        </div>
      </div>
    </SectionCard>
  );
}
