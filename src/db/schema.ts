import { sql } from "drizzle-orm";
import {
  integer,
  real,
  sqliteTable,
  text,
  primaryKey,
  index,
} from "drizzle-orm/sqlite-core";

export const clients = sqliteTable("clients", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  upworkClientId: text("upwork_client_id").unique(),
  name: text("name"),
  country: text("country"),
  city: text("city"),
  totalSpent: real("total_spent").default(0),
  totalHires: integer("total_hires").default(0),
  totalJobsPosted: integer("total_jobs_posted").default(0),
  hireRate: real("hire_rate").default(0), // 0..100
  paymentVerified: integer("payment_verified", { mode: "boolean" }).default(
    false,
  ),
  rating: real("rating").default(0), // 0..5
  reviewsCount: integer("reviews_count").default(0),
  memberSince: integer("member_since", { mode: "timestamp" }),
  // --- rich detail fields ---
  localTime: text("local_time"),
  phoneVerified: integer("phone_verified", { mode: "boolean" }),
  avgHourlyPaid: real("avg_hourly_paid"),
  openJobs: integer("open_jobs"),
  historyJson: text("history_json"), // recent contracts [{title, feedback, rating, ...}]
  otherJobsJson: text("other_jobs_json"), // other open jobs by client [{title, url}]
});

export const jobs = sqliteTable(
  "jobs",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    upworkId: text("upwork_id").unique(),
    title: text("title").notNull(),
    description: text("description").default(""),
    jobType: text("job_type").notNull().default("hourly"), // hourly | fixed
    hourlyBudgetMin: real("hourly_budget_min"),
    hourlyBudgetMax: real("hourly_budget_max"),
    fixedBudget: real("fixed_budget"),
    currency: text("currency").default("USD"),
    experienceLevel: text("experience_level"), // Entry | Intermediate | Expert
    duration: text("duration"),
    workload: text("workload"),
    category: text("category"),
    subcategory: text("subcategory"),
    totalApplicants: integer("total_applicants").default(0),
    status: text("status").notNull().default("saved"),
    clientId: integer("client_id").references(() => clients.id),
    rawJson: text("raw_json"),
    // --- rich detail fields (mostly logged-in job page) ---
    projectType: text("project_type"),
    connectsRequired: integer("connects_required"),
    proposalsRange: text("proposals_range"), // e.g. "5 to 10"
    lastViewedByClient: text("last_viewed_by_client"),
    interviewing: integer("interviewing"),
    invitesSent: integer("invites_sent"),
    unansweredInvites: integer("unanswered_invites"),
    jobUrl: text("job_url"),
    detailScraped: integer("detail_scraped", { mode: "boolean" }).default(false),
    postedAt: integer("posted_at", { mode: "timestamp" }),
    savedAt: integer("saved_at", { mode: "timestamp" }).default(
      sql`(unixepoch())`,
    ),
  },
  (t) => [
    index("jobs_category_idx").on(t.category),
    index("jobs_status_idx").on(t.status),
    index("jobs_posted_idx").on(t.postedAt),
  ],
);

export const skills = sqliteTable("skills", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull().unique(),
});

export const jobSkills = sqliteTable(
  "job_skills",
  {
    jobId: integer("job_id")
      .notNull()
      .references(() => jobs.id, { onDelete: "cascade" }),
    skillId: integer("skill_id")
      .notNull()
      .references(() => skills.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.jobId, t.skillId] })],
);

export const searches = sqliteTable("searches", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  label: text("label").notNull(),
  query: text("query"),
  filtersJson: text("filters_json"),
  lastRunAt: integer("last_run_at", { mode: "timestamp" }),
  createdAt: integer("created_at", { mode: "timestamp" }).default(
    sql`(unixepoch())`,
  ),
});

export const settings = sqliteTable("settings", {
  id: integer("id").primaryKey().default(1),
  clientKey: text("client_key"),
  clientSecret: text("client_secret"),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  tokenExpiresAt: integer("token_expires_at", { mode: "timestamp" }),
  organizationId: text("organization_id"),
  lastSyncedAt: integer("last_synced_at", { mode: "timestamp" }),
});

export type Client = typeof clients.$inferSelect;
export type Job = typeof jobs.$inferSelect;
export type NewJob = typeof jobs.$inferInsert;
export type Skill = typeof skills.$inferSelect;
export type SavedSearch = typeof searches.$inferSelect;
export type AppSettings = typeof settings.$inferSelect;
