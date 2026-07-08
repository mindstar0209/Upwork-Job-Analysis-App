import "server-only";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { clients, jobs, jobSkills, settings, skills } from "@/db/schema";
import {
  graphqlRequest,
  refreshAccessToken,
  type TokenSet,
} from "./client";

/**
 * marketplaceJobPostingsSearch — pulls public job postings.
 * NOTE: Upwork's GraphQL schema evolves; if a field name is rejected, adjust it
 * against the live schema explorer at
 * https://www.upwork.com/developer/documentation/graphql/api/docs/index.html
 */
const JOB_SEARCH_QUERY = /* GraphQL */ `
  query JobSearch($expr: String, $first: Int!) {
    marketplaceJobPostingsSearch(
      marketPlaceJobFilter: { titleExpression_eq: $expr }
      searchType: USER_JOBS_SEARCH
      sortAttributes: [{ field: RECENCY }]
    ) {
      totalCount
      edges {
        node {
          id
          title
          description
          duration
          experienceLevel
          totalApplicants
          category
          subcategory
          createdDateTime
          amount { rawValue currency }
          hourlyBudgetType
          hourlyBudgetMin { rawValue }
          hourlyBudgetMax { rawValue }
          skills { name }
          client {
            companyName
            location { country }
            totalSpent { rawValue }
            totalHires
            totalPostedJobs
            paymentVerificationStatus
            totalFeedback
            totalReviews
          }
        }
      }
    }
  }
`;

type SearchResult = {
  marketplaceJobPostingsSearch: {
    totalCount: number;
    edges: { node: RawJob }[];
  };
};

type RawMoney = { rawValue?: string | number | null } | null;
type RawJob = {
  id: string;
  title: string;
  description?: string;
  duration?: string;
  experienceLevel?: string;
  totalApplicants?: number;
  category?: string;
  subcategory?: string;
  createdDateTime?: string;
  amount?: RawMoney;
  hourlyBudgetType?: string;
  hourlyBudgetMin?: RawMoney;
  hourlyBudgetMax?: RawMoney;
  skills?: { name: string }[];
  client?: {
    companyName?: string;
    location?: { country?: string };
    totalSpent?: RawMoney;
    totalHires?: number;
    totalPostedJobs?: number;
    paymentVerificationStatus?: string;
    totalFeedback?: number;
    totalReviews?: number;
  };
};

const num = (m: RawMoney): number | null => {
  const v = m?.rawValue;
  if (v == null) return null;
  const n = typeof v === "string" ? parseFloat(v) : v;
  return Number.isNaN(n) ? null : n;
};

async function ensureFreshToken(): Promise<{
  accessToken: string;
  organizationId: string | null;
}> {
  const s = db.select().from(settings).where(eq(settings.id, 1)).get();
  if (!s?.accessToken) throw new Error("NOT_CONNECTED");

  const expired =
    !s.tokenExpiresAt || new Date(s.tokenExpiresAt).getTime() < Date.now();

  if (expired && s.refreshToken && s.clientKey && s.clientSecret) {
    const fresh: TokenSet = await refreshAccessToken({
      clientId: s.clientKey,
      clientSecret: s.clientSecret,
      refreshToken: s.refreshToken,
    });
    db.update(settings)
      .set({
        accessToken: fresh.accessToken,
        refreshToken: fresh.refreshToken,
        tokenExpiresAt: fresh.expiresAt,
      })
      .where(eq(settings.id, 1))
      .run();
    return { accessToken: fresh.accessToken, organizationId: s.organizationId };
  }

  return { accessToken: s.accessToken, organizationId: s.organizationId };
}

function upsertClient(raw: RawJob["client"]): number | null {
  if (!raw) return null;
  const upworkClientId = raw.companyName
    ? `~${raw.companyName}`
    : null;
  const values = {
    upworkClientId,
    name: raw.companyName ?? null,
    country: raw.location?.country ?? null,
    totalSpent: num(raw.totalSpent ?? null) ?? 0,
    totalHires: raw.totalHires ?? 0,
    totalJobsPosted: raw.totalPostedJobs ?? 0,
    paymentVerified:
      (raw.paymentVerificationStatus ?? "").toUpperCase() === "VERIFIED",
    rating: raw.totalFeedback ?? 0,
    reviewsCount: raw.totalReviews ?? 0,
  };
  if (upworkClientId) {
    const res = db
      .insert(clients)
      .values(values)
      .onConflictDoUpdate({ target: clients.upworkClientId, set: values })
      .run();
    if (res.lastInsertRowid) return Number(res.lastInsertRowid);
    const existing = db
      .select({ id: clients.id })
      .from(clients)
      .where(eq(clients.upworkClientId, upworkClientId))
      .get();
    return existing?.id ?? null;
  }
  const res = db.insert(clients).values(values).run();
  return Number(res.lastInsertRowid);
}

function ensureSkill(name: string, cache: Map<string, number>): number {
  const key = name.trim();
  if (cache.has(key)) return cache.get(key)!;
  db.insert(skills).values({ name: key }).onConflictDoNothing().run();
  const row = db
    .select({ id: skills.id })
    .from(skills)
    .where(eq(skills.name, key))
    .get();
  cache.set(key, row!.id);
  return row!.id;
}

export async function syncUpworkJobs(
  searchExpr: string,
  first = 50,
): Promise<{ total: number; inserted: number; skills: number }> {
  const { accessToken, organizationId } = await ensureFreshToken();

  const data = await graphqlRequest<SearchResult>({
    accessToken,
    organizationId,
    query: JOB_SEARCH_QUERY,
    variables: { expr: searchExpr || null, first },
  });

  const edges = data.marketplaceJobPostingsSearch?.edges ?? [];
  const skillCache = new Map<string, number>();
  let inserted = 0;

  for (const { node } of edges) {
    const clientId = upsertClient(node.client);
    const isHourly = !!(node.hourlyBudgetMin || node.hourlyBudgetMax);

    const values = {
      upworkId: node.id,
      title: node.title,
      description: node.description ?? "",
      jobType: isHourly ? "hourly" : "fixed",
      hourlyBudgetMin: num(node.hourlyBudgetMin ?? null),
      hourlyBudgetMax: num(node.hourlyBudgetMax ?? null),
      fixedBudget: isHourly ? null : num(node.amount ?? null),
      currency: "USD",
      experienceLevel: node.experienceLevel ?? null,
      duration: node.duration ?? null,
      category: node.category ?? null,
      subcategory: node.subcategory ?? null,
      totalApplicants: node.totalApplicants ?? 0,
      clientId,
      rawJson: JSON.stringify(node),
      postedAt: node.createdDateTime ? new Date(node.createdDateTime) : new Date(),
    };

    const res = db
      .insert(jobs)
      .values(values)
      .onConflictDoUpdate({ target: jobs.upworkId, set: values })
      .run();
    const jobId = res.lastInsertRowid
      ? Number(res.lastInsertRowid)
      : db
          .select({ id: jobs.id })
          .from(jobs)
          .where(eq(jobs.upworkId, node.id))
          .get()?.id;

    if (jobId) {
      for (const s of node.skills ?? []) {
        if (!s?.name) continue;
        const skillId = ensureSkill(s.name, skillCache);
        db.insert(jobSkills)
          .values({ jobId, skillId })
          .onConflictDoNothing()
          .run();
      }
    }
    inserted++;
  }

  db.update(settings)
    .set({ lastSyncedAt: sql`(unixepoch())` as unknown as Date })
    .where(eq(settings.id, 1))
    .run();

  return {
    total: data.marketplaceJobPostingsSearch?.totalCount ?? edges.length,
    inserted,
    skills: skillCache.size,
  };
}
