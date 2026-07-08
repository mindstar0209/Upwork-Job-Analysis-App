import "server-only";
import { sql } from "drizzle-orm";
import { db } from "./index";
import { clients, jobs, jobSkills, skills } from "./schema";

export function clearAllData() {
  db.run(sql`DELETE FROM job_skills`);
  db.run(sql`DELETE FROM jobs`);
  db.run(sql`DELETE FROM skills`);
  db.run(sql`DELETE FROM clients`);
}

/** Insert an array of imported jobs (from CSV/JSON). Returns inserted count. */
export type ImportedJob = {
  title: string;
  description?: string;
  jobType?: string;
  hourlyBudgetMin?: number | null;
  hourlyBudgetMax?: number | null;
  fixedBudget?: number | null;
  experienceLevel?: string | null;
  category?: string | null;
  subcategory?: string | null;
  status?: string;
  totalApplicants?: number | null;
  skills?: string[];
  clientName?: string | null;
  clientCountry?: string | null;
  clientTotalSpent?: number | null;
  clientPaymentVerified?: boolean;
  postedAt?: string | null;
};

export function importJobs(items: ImportedJob[]) {
  let inserted = 0;
  const skillCache = new Map<string, number>();

  const ensureSkill = (name: string): number => {
    const key = name.trim();
    if (skillCache.has(key)) return skillCache.get(key)!;
    const existing = db
      .select({ id: skills.id })
      .from(skills)
      .where(sql`${skills.name} = ${key}`)
      .get();
    if (existing) {
      skillCache.set(key, existing.id);
      return existing.id;
    }
    const res = db.insert(skills).values({ name: key }).run();
    const id = Number(res.lastInsertRowid);
    skillCache.set(key, id);
    return id;
  };

  for (const item of items) {
    if (!item.title) continue;
    let clientId: number | null = null;
    if (item.clientName) {
      const res = db
        .insert(clients)
        .values({
          name: item.clientName,
          country: item.clientCountry ?? null,
          totalSpent: item.clientTotalSpent ?? 0,
          paymentVerified: item.clientPaymentVerified ?? false,
        })
        .run();
      clientId = Number(res.lastInsertRowid);
    }

    const res = db
      .insert(jobs)
      .values({
        title: item.title,
        description: item.description ?? "",
        jobType: item.jobType === "fixed" ? "fixed" : "hourly",
        hourlyBudgetMin: item.hourlyBudgetMin ?? null,
        hourlyBudgetMax: item.hourlyBudgetMax ?? null,
        fixedBudget: item.fixedBudget ?? null,
        experienceLevel: item.experienceLevel ?? null,
        category: item.category ?? null,
        subcategory: item.subcategory ?? null,
        status: item.status ?? "saved",
        totalApplicants: item.totalApplicants ?? 0,
        clientId,
        postedAt: item.postedAt ? new Date(item.postedAt) : new Date(),
      })
      .run();
    const jobId = Number(res.lastInsertRowid);

    for (const s of item.skills ?? []) {
      if (!s?.trim()) continue;
      const skillId = ensureSkill(s);
      db.insert(jobSkills)
        .values({ jobId, skillId })
        .onConflictDoNothing()
        .run();
    }
    inserted++;
  }
  return inserted;
}
