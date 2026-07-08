/** Shared DB upsert used by both scraper scripts (login + public). */
import type { BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import { eq } from "drizzle-orm";
import * as schema from "../src/db/schema";
import type { ParsedJob } from "../src/lib/scrape-parse";
import type { RichJob } from "../src/lib/rich-parse";

const { jobs, clients, skills, jobSkills } = schema;

function parseMonthYear(s: string | null): Date | null {
  if (!s) return null;
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function createJobImporter(db: BetterSQLite3Database<typeof schema>) {
  const skillCache = new Map<string, number>();

  function ensureSkill(name: string): number {
    const key = name.trim();
    if (skillCache.has(key)) return skillCache.get(key)!;
    db.insert(skills).values({ name: key }).onConflictDoNothing().run();
    const row = db
      .select({ id: skills.id })
      .from(skills)
      .where(eq(skills.name, key))
      .get();
    skillCache.set(key, row!.id);
    return row!.id;
  }

  function importParsed(p: ParsedJob): "inserted" | "updated" | "skipped" {
    if (!p.upworkId || !p.title) return "skipped";

    const existing = db
      .select({ id: jobs.id, clientId: jobs.clientId })
      .from(jobs)
      .where(eq(jobs.upworkId, p.upworkId))
      .get();

    let clientId = existing?.clientId ?? null;
    if (p.clientCountry || p.clientPaymentVerified || p.clientTotalSpent != null) {
      const cv = {
        country: p.clientCountry,
        paymentVerified: p.clientPaymentVerified,
        totalSpent: p.clientTotalSpent ?? 0,
      };
      if (clientId) db.update(clients).set(cv).where(eq(clients.id, clientId)).run();
      else clientId = Number(db.insert(clients).values(cv).run().lastInsertRowid);
    }

    const values = {
      upworkId: p.upworkId,
      title: p.title,
      description: p.description,
      jobType: p.jobType,
      hourlyBudgetMin: p.hourlyBudgetMin,
      hourlyBudgetMax: p.hourlyBudgetMax,
      fixedBudget: p.fixedBudget,
      currency: "USD",
      experienceLevel: p.experienceLevel,
      category: p.category,
      status: p.status,
      totalApplicants: p.totalApplicants ?? 0,
      clientId,
      rawJson: null,
      postedAt: new Date(p.postedAt),
    };
    db.insert(jobs)
      .values(values)
      .onConflictDoUpdate({ target: jobs.upworkId, set: values })
      .run();

    const jobId =
      existing?.id ??
      db.select({ id: jobs.id }).from(jobs).where(eq(jobs.upworkId, p.upworkId)).get()!
        .id;

    for (const s of p.skills) {
      if (!s) continue;
      db.insert(jobSkills)
        .values({ jobId, skillId: ensureSkill(s) })
        .onConflictDoNothing()
        .run();
    }
    return existing ? "updated" : "inserted";
  }

  /** Import a full rich detail record (logged-in job page). */
  function importRich(p: RichJob): "inserted" | "updated" | "skipped" {
    if (!p.upworkId || !p.title) return "skipped";

    const existing = db
      .select({ id: jobs.id, clientId: jobs.clientId })
      .from(jobs)
      .where(eq(jobs.upworkId, p.upworkId))
      .get();

    // one client row per job, updated in place on re-scrape
    let clientId = existing?.clientId ?? null;
    const clientValues = {
      country: p.clientCountry,
      city: p.clientCity,
      localTime: p.clientLocalTime,
      totalSpent: p.clientTotalSpent ?? 0,
      totalHires: p.clientTotalHires ?? 0,
      openJobs: p.clientOpenJobs,
      totalJobsPosted: p.clientTotalJobsPosted ?? 0,
      hireRate: p.clientHireRate ?? 0,
      avgHourlyPaid: p.clientAvgHourlyPaid,
      paymentVerified: p.clientPaymentVerified,
      phoneVerified: p.clientPhoneVerified,
      rating: p.clientRating ?? 0,
      reviewsCount: p.clientReviews ?? 0,
      memberSince: parseMonthYear(p.clientMemberSince),
      historyJson: p.clientHistory.length ? JSON.stringify(p.clientHistory) : null,
      otherJobsJson: p.otherOpenJobs.length ? JSON.stringify(p.otherOpenJobs) : null,
    };
    if (clientId) db.update(clients).set(clientValues).where(eq(clients.id, clientId)).run();
    else clientId = Number(db.insert(clients).values(clientValues).run().lastInsertRowid);

    const values = {
      upworkId: p.upworkId,
      title: p.title,
      description: p.description,
      jobType: p.jobType,
      hourlyBudgetMin: p.hourlyBudgetMin,
      hourlyBudgetMax: p.hourlyBudgetMax,
      fixedBudget: p.fixedBudget,
      currency: "USD",
      experienceLevel: p.experienceLevel,
      category: p.category,
      status: p.status,
      totalApplicants: p.totalApplicants ?? 0,
      projectType: p.projectType,
      connectsRequired: p.connectsRequired,
      proposalsRange: p.proposalsRange,
      lastViewedByClient: p.lastViewedByClient,
      interviewing: p.interviewing,
      invitesSent: p.invitesSent,
      unansweredInvites: p.unansweredInvites,
      jobUrl: p.jobUrl,
      detailScraped: true,
      clientId,
      rawJson: p.rawJson,
      postedAt: new Date(p.postedAt),
    };
    db.insert(jobs)
      .values(values)
      .onConflictDoUpdate({ target: jobs.upworkId, set: values })
      .run();

    const jobId =
      existing?.id ??
      db.select({ id: jobs.id }).from(jobs).where(eq(jobs.upworkId, p.upworkId)).get()!
        .id;

    for (const s of p.skills) {
      if (!s) continue;
      db.insert(jobSkills)
        .values({ jobId, skillId: ensureSkill(s) })
        .onConflictDoNothing()
        .run();
    }
    return existing ? "updated" : "inserted";
  }

  return { importParsed, importRich };
}
