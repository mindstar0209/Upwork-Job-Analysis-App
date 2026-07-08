import { Suspense } from "react";
import { getSettings, getSavedSearches, countJobs } from "@/db/queries";
import { SettingsView } from "@/components/settings/settings-view";
import { formatDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export default function SettingsPage() {
  const settings = getSettings();
  const searches = getSavedSearches();

  return (
    <Suspense>
      <SettingsView
        connected={!!settings?.accessToken}
        hasCredentials={!!settings?.clientKey && !!settings?.clientSecret}
        lastSyncedAt={
          settings?.lastSyncedAt ? formatDate(settings.lastSyncedAt) : null
        }
        jobCount={countJobs()}
        savedSearches={searches.map((s) => ({
          id: s.id,
          label: s.label,
          query: s.query,
        }))}
      />
    </Suspense>
  );
}
