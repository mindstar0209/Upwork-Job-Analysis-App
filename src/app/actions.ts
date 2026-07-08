"use server";

import { revalidatePath } from "next/cache";
import { JOB_STATUSES } from "@/lib/constants";
import { clearAllData, importJobs, type ImportedJob } from "@/db/seed-db";
import {
  updateJobStatus,
  addSavedSearch,
  deleteSavedSearch,
  upsertSettings,
} from "@/db/queries";
import { syncUpworkJobs } from "@/lib/upwork/sync";

function revalidateAll() {
  revalidatePath("/");
  revalidatePath("/jobs");
  revalidatePath("/analytics");
  revalidatePath("/settings");
}

export async function clearDataAction() {
  clearAllData();
  revalidateAll();
  return { ok: true };
}

export async function updateStatusAction(id: number, status: string) {
  if (!JOB_STATUSES.includes(status as (typeof JOB_STATUSES)[number]))
    return { ok: false, error: "Invalid status" };
  updateJobStatus(id, status);
  revalidatePath("/jobs");
  revalidatePath(`/jobs/${id}`);
  revalidatePath("/");
  return { ok: true };
}

export async function importJobsAction(items: ImportedJob[]) {
  if (!Array.isArray(items) || !items.length)
    return { ok: false, error: "No rows found" };
  const inserted = importJobs(items);
  revalidateAll();
  return { ok: true, inserted };
}

export async function saveSearchAction(
  label: string,
  query: string,
  filters: string,
) {
  addSavedSearch(label, query, filters);
  revalidatePath("/settings");
  return { ok: true };
}

export async function deleteSearchAction(id: number) {
  deleteSavedSearch(id);
  revalidatePath("/settings");
  return { ok: true };
}

export async function saveCredentialsAction(
  clientKey: string,
  clientSecret: string,
) {
  if (!clientKey.trim() || !clientSecret.trim())
    return { ok: false, error: "Both Client ID and Secret are required" };
  upsertSettings({
    clientKey: clientKey.trim(),
    clientSecret: clientSecret.trim(),
  });
  revalidatePath("/settings");
  return { ok: true };
}

export async function disconnectUpworkAction() {
  upsertSettings({
    accessToken: null,
    refreshToken: null,
    tokenExpiresAt: null,
  });
  revalidatePath("/settings");
  return { ok: true };
}

export async function syncUpworkAction(query: string) {
  try {
    const result = await syncUpworkJobs(query, 50);
    revalidateAll();
    return { ok: true as const, ...result };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Sync failed";
    if (message === "NOT_CONNECTED")
      return { ok: false as const, error: "Connect your Upwork account first." };
    return { ok: false as const, error: message };
  }
}
