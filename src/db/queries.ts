import "server-only";
import { and, desc, eq, inArray, like, or, sql } from "drizzle-orm";
import { db } from "./index";
import { clients, jobs, jobSkills, searches, settings, skills } from "./schema";

export type JobRow = {
  id: number;
  upworkId: string | null;
  title: string;
  description: string | null;
  jobType: string;
  hourlyBudgetMin: number | null;
  hourlyBudgetMax: number | null;
  fixedBudget: number | null;
  experienceLevel: string | null;
  duration: string | null;
  workload: string | null;
  category: string | null;
  subcategory: string | null;
  totalApplicants: number | null;
  status: string;
  postedAt: Date | null;
  clientId: number | null;
  clientName: string | null;
  clientCountry: string | null;
  clientTotalSpent: number | null;
  clientHireRate: number | null;
  clientPaymentVerified: boolean | null;
  clientRating: number | null;
  clientReviews: number | null;
};

const jobSelection = {
  id: jobs.id,
  upworkId: jobs.upworkId,
  title: jobs.title,
  description: jobs.description,
  jobType: jobs.jobType,
  hourlyBudgetMin: jobs.hourlyBudgetMin,
  hourlyBudgetMax: jobs.hourlyBudgetMax,
  fixedBudget: jobs.fixedBudget,
  experienceLevel: jobs.experienceLevel,
  duration: jobs.duration,
  workload: jobs.workload,
  category: jobs.category,
  subcategory: jobs.subcategory,
  totalApplicants: jobs.totalApplicants,
  status: jobs.status,
  postedAt: jobs.postedAt,
  clientId: jobs.clientId,
  clientName: clients.name,
  clientCountry: clients.country,
  clientTotalSpent: clients.totalSpent,
  clientHireRate: clients.hireRate,
  clientPaymentVerified: clients.paymentVerified,
  clientRating: clients.rating,
  clientReviews: clients.reviewsCount,
};

export type JobDetailRow = JobRow & {
  projectType: string | null;
  connectsRequired: number | null;
  proposalsRange: string | null;
  lastViewedByClient: string | null;
  interviewing: number | null;
  invitesSent: number | null;
  unansweredInvites: number | null;
  jobUrl: string | null;
  detailScraped: boolean | null;
  rawJson: string | null;
  clientCity: string | null;
  clientLocalTime: string | null;
  clientPhoneVerified: boolean | null;
  clientAvgHourlyPaid: number | null;
  clientOpenJobs: number | null;
  clientTotalHires: number | null;
  clientTotalJobsPosted: number | null;
  clientMemberSince: Date | null;
  clientHistoryJson: string | null;
  clientOtherJobsJson: string | null;
};

const detailSelection = {
  ...jobSelection,
  projectType: jobs.projectType,
  connectsRequired: jobs.connectsRequired,
  proposalsRange: jobs.proposalsRange,
  lastViewedByClient: jobs.lastViewedByClient,
  interviewing: jobs.interviewing,
  invitesSent: jobs.invitesSent,
  unansweredInvites: jobs.unansweredInvites,
  jobUrl: jobs.jobUrl,
  detailScraped: jobs.detailScraped,
  rawJson: jobs.rawJson,
  clientCity: clients.city,
  clientLocalTime: clients.localTime,
  clientPhoneVerified: clients.phoneVerified,
  clientAvgHourlyPaid: clients.avgHourlyPaid,
  clientOpenJobs: clients.openJobs,
  clientTotalHires: clients.totalHires,
  clientTotalJobsPosted: clients.totalJobsPosted,
  clientMemberSince: clients.memberSince,
  clientHistoryJson: clients.historyJson,
  clientOtherJobsJson: clients.otherJobsJson,
};

export function getJobDetail(id: number): JobDetailRow | undefined {
  return db
    .select(detailSelection)
    .from(jobs)
    .leftJoin(clients, eq(jobs.clientId, clients.id))
    .where(eq(jobs.id, id))
    .get() as JobDetailRow | undefined;
}

export type JobFilters = {
  q?: string;
  category?: string;
  jobType?: string;
  experience?: string;
  status?: string;
  verifiedOnly?: boolean;
  sort?: "recent" | "budget" | "applicants";
};

export function getJobs(filters: JobFilters = {}): JobRow[] {
  const where = [];
  if (filters.q)
    where.push(
      or(
        like(jobs.title, `%${filters.q}%`),
        like(jobs.description, `%${filters.q}%`),
      ),
    );
  if (filters.category) where.push(eq(jobs.category, filters.category));
  if (filters.jobType) where.push(eq(jobs.jobType, filters.jobType));
  if (filters.experience)
    where.push(eq(jobs.experienceLevel, filters.experience));
  if (filters.status) where.push(eq(jobs.status, filters.status));
  if (filters.verifiedOnly) where.push(eq(clients.paymentVerified, true));

  const order =
    filters.sort === "applicants"
      ? desc(jobs.totalApplicants)
      : filters.sort === "budget"
        ? desc(
            sql`coalesce(${jobs.fixedBudget}, ${jobs.hourlyBudgetMax}, ${jobs.hourlyBudgetMin}, 0)`,
          )
        : desc(jobs.postedAt);

  return db
    .select(jobSelection)
    .from(jobs)
    .leftJoin(clients, eq(jobs.clientId, clients.id))
    .where(where.length ? and(...where) : undefined)
    .orderBy(order)
    .all() as JobRow[];
}

export function getJobById(id: number): JobRow | undefined {
  const row = db
    .select(jobSelection)
    .from(jobs)
    .leftJoin(clients, eq(jobs.clientId, clients.id))
    .where(eq(jobs.id, id))
    .get();
  return row as JobRow | undefined;
}

export function getJobFullDescription(id: number): string {
  const row = db
    .select({ description: jobs.description })
    .from(jobs)
    .where(eq(jobs.id, id))
    .get();
  return row?.description ?? "";
}

export function getSkillsForJob(jobId: number): string[] {
  return db
    .select({ name: skills.name })
    .from(jobSkills)
    .innerJoin(skills, eq(jobSkills.skillId, skills.id))
    .where(eq(jobSkills.jobId, jobId))
    .all()
    .map((r) => r.name);
}

export function getSkillsForJobs(
  jobIds: number[],
): Map<number, string[]> {
  const map = new Map<number, string[]>();
  if (!jobIds.length) return map;
  const rows = db
    .select({ jobId: jobSkills.jobId, name: skills.name })
    .from(jobSkills)
    .innerJoin(skills, eq(jobSkills.skillId, skills.id))
    .where(inArray(jobSkills.jobId, jobIds))
    .all();
  for (const r of rows) {
    const arr = map.get(r.jobId) ?? [];
    arr.push(r.name);
    map.set(r.jobId, arr);
  }
  return map;
}

/** job-skill rows joined with the owning job's rate/category for skill analytics */
export type SkillStatRow = {
  skill: string;
  jobId: number;
  category: string | null;
  jobType: string;
  rate: number | null;
  postedAt: Date | null;
};

export function getSkillStatRows(): SkillStatRow[] {
  return db
    .select({
      skill: skills.name,
      jobId: jobSkills.jobId,
      category: jobs.category,
      jobType: jobs.jobType,
      rate: sql<number | null>`coalesce(${jobs.hourlyBudgetMax}, ${jobs.hourlyBudgetMin})`,
      postedAt: jobs.postedAt,
    })
    .from(jobSkills)
    .innerJoin(skills, eq(jobSkills.skillId, skills.id))
    .innerJoin(jobs, eq(jobSkills.jobId, jobs.id))
    .all() as SkillStatRow[];
}

export function getClientRows() {
  return db.select().from(clients).all();
}

export function getFacets() {
  const cats = db
    .selectDistinct({ category: jobs.category })
    .from(jobs)
    .all()
    .map((r) => r.category)
    .filter(Boolean) as string[];
  return { categories: cats.sort() };
}

export function countJobs(): number {
  const r = db.select({ n: sql<number>`count(*)` }).from(jobs).get();
  return r?.n ?? 0;
}

// ---------- mutations ----------
export function updateJobStatus(id: number, status: string) {
  db.update(jobs).set({ status }).where(eq(jobs.id, id)).run();
}

// ---------- settings ----------
export function getSettings() {
  return db.select().from(settings).where(eq(settings.id, 1)).get();
}

export function upsertSettings(values: Partial<typeof settings.$inferInsert>) {
  const existing = getSettings();
  if (existing) {
    db.update(settings).set(values).where(eq(settings.id, 1)).run();
  } else {
    db.insert(settings).values({ id: 1, ...values }).run();
  }
}

// ---------- saved searches ----------
export function getSavedSearches() {
  return db.select().from(searches).orderBy(desc(searches.createdAt)).all();
}

export function addSavedSearch(label: string, query: string, filters: string) {
  db.insert(searches).values({ label, query, filtersJson: filters }).run();
}

export function deleteSavedSearch(id: number) {
  db.delete(searches).where(eq(searches.id, id)).run();
}
