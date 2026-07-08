import { getJobs, getSkillStatRows, getClientRows } from "@/db/queries";
import * as A from "@/lib/analytics";
import {
  AnalyticsView,
  type AnalyticsData,
} from "@/components/analytics/analytics-view";
import { EmptyState } from "@/components/data-actions";

export const dynamic = "force-dynamic";

export default function AnalyticsPage() {
  const jobs = getJobs();
  if (jobs.length === 0) return <EmptyState />;

  const skillRows = getSkillStatRows();
  const clients = getClientRows();
  const verified = A.paymentVerifiedStats(clients);

  const data: AnalyticsData = {
    budget: {
      histogram: A.hourlyRateHistogram(jobs),
      byCategory: A.budgetByCategory(jobs),
      trend: A.rateTrend(jobs),
      typeSplit: A.jobTypeSplit(jobs),
      experience: A.experienceDistribution(jobs),
    },
    skills: {
      top: A.topSkills(skillRows, 14),
      categoryMix: A.categoryBreakdown(jobs),
    },
    clients: {
      spend: A.clientSpendDistribution(clients),
      verifiedPct: verified.pct,
      hireRate: A.hireRateDistribution(clients),
      rating: A.ratingDistribution(clients),
      country: A.jobsByCountry(jobs, 10),
    },
  };

  return (
    <div className="mx-auto max-w-7xl">
      <AnalyticsView data={data} />
    </div>
  );
}
