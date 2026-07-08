import {
  Briefcase,
  DollarSign,
  Layers,
  ShieldCheck,
  TrendingUp,
  Sparkles,
  Users,
  Globe,
  Award,
  PieChart,
  BarChart3,
} from "lucide-react";
import { getJobs, getSkillStatRows, getClientRows } from "@/db/queries";
import * as A from "@/lib/analytics";
import { StatCard } from "@/components/kpi/stat-card";
import { ChartCard } from "@/components/charts/chart-card";
import {
  AreaTrendChart,
  BarSeriesChart,
  DonutChart,
  DonutLegend,
  HBarChart,
  RadialGauge,
} from "@/components/charts/charts";
import { EmptyState } from "@/components/data-actions";
import { RecentJobs } from "@/components/jobs/recent-jobs";

export const dynamic = "force-dynamic";

export default function DashboardPage() {
  const jobs = getJobs();
  if (jobs.length === 0) return <EmptyState />;

  const skillRows = getSkillStatRows();
  const clients = getClientRows();

  const o = A.overviewStats(jobs);
  const trend = A.rateTrend(jobs);
  const histogram = A.hourlyRateHistogram(jobs);
  const typeSplit = A.jobTypeSplit(jobs);
  const byCategory = A.budgetByCategory(jobs);
  const skills = A.topSkills(skillRows, 10);
  const spend = A.clientSpendDistribution(clients);
  const verified = A.paymentVerifiedStats(clients);
  const country = A.jobsByCountry(jobs);
  const catMix = A.categoryBreakdown(jobs);
  const experience = A.experienceDistribution(jobs);

  const stats = [
    {
      label: "Jobs tracked",
      value: o.totalJobs,
      format: "number" as const,
      icon: <Briefcase className="size-4" />,
      hint: `${o.newThisWeek} new this week`,
      accent: "var(--chart-1)",
    },
    {
      label: "Avg hourly rate",
      value: Math.round(o.avgHourlyRate),
      format: "rate" as const,
      icon: <DollarSign className="size-4" />,
      hint: `${o.hourlyCount} hourly roles`,
      accent: "var(--chart-2)",
    },
    {
      label: "Median fixed budget",
      value: Math.round(o.medianFixedBudget),
      format: "currency" as const,
      icon: <Layers className="size-4" />,
      hint: `${o.fixedCount} fixed-price`,
      accent: "var(--chart-3)",
    },
    {
      label: "Verified clients",
      value: Math.round(o.verifiedPct),
      format: "percent" as const,
      icon: <ShieldCheck className="size-4" />,
      hint: "payment verified",
      accent: "var(--chart-6)",
    },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* KPI row */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((s, i) => (
          <StatCard key={s.label} stat={s} index={i} />
        ))}
      </div>

      {/* rate trend */}
      <ChartCard
        title="Hourly rate trend"
        description="Average advertised hourly rate over time"
        icon={<TrendingUp className="size-4" />}
      >
        <AreaTrendChart
          data={trend}
          xKey="month"
          valueKey="avgRate"
          format="rate"
          yFormat="rate"
          height={260}
        />
      </ChartCard>

      {/* histogram + type split */}
      <div className="grid gap-4 lg:grid-cols-3">
        <ChartCard
          title="Hourly rate distribution"
          description="How many roles fall in each rate band"
          icon={<BarChart3 className="size-4" />}
          className="lg:col-span-2"
        >
          <BarSeriesChart
            data={histogram}
            xKey="label"
            bars={[{ key: "count", name: "Jobs", color: "var(--chart-1)" }]}
            format="number"
          />
        </ChartCard>
        <ChartCard
          title="Contract type"
          description="Hourly vs fixed-price"
          icon={<PieChart className="size-4" />}
        >
          <DonutChart
            data={typeSplit}
            centerValue={`${o.totalJobs}`}
            centerLabel="jobs"
            height={200}
          />
          <DonutLegend data={typeSplit} />
        </ChartCard>
      </div>

      {/* budget by category + top skills */}
      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard
          title="Avg hourly rate by category"
          description="Where the best-paying work is"
          icon={<DollarSign className="size-4" />}
        >
          <HBarChart
            data={byCategory}
            categoryKey="category"
            valueKey="avgHourly"
            format="rate"
            color="var(--chart-2)"
            height={300}
          />
        </ChartCard>
        <ChartCard
          title="Most in-demand skills"
          description="Top skills across tracked postings"
          icon={<Sparkles className="size-4" />}
        >
          <HBarChart
            data={skills}
            categoryKey="skill"
            valueKey="count"
            format="number"
            colorful
            height={300}
          />
        </ChartCard>
      </div>

      {/* client quality */}
      <div className="grid gap-4 lg:grid-cols-3">
        <ChartCard
          title="Payment verified"
          description="Share of clients with verified billing"
          icon={<ShieldCheck className="size-4" />}
        >
          <RadialGauge value={verified.pct} label="verified" height={200} />
        </ChartCard>
        <ChartCard
          title="Client spend distribution"
          description="Lifetime spend across clients"
          icon={<Users className="size-4" />}
          className="lg:col-span-2"
        >
          <BarSeriesChart
            data={spend}
            xKey="label"
            bars={[{ key: "count", name: "Clients", color: "var(--chart-6)" }]}
            format="number"
          />
        </ChartCard>
      </div>

      {/* country + category mix + experience */}
      <div className="grid gap-4 lg:grid-cols-3">
        <ChartCard
          title="Jobs by client country"
          description="Where demand comes from"
          icon={<Globe className="size-4" />}
        >
          <HBarChart
            data={country}
            categoryKey="country"
            valueKey="count"
            color="var(--chart-4)"
            format="number"
            height={260}
          />
        </ChartCard>
        <ChartCard
          title="Category mix"
          description="Postings by category"
          icon={<PieChart className="size-4" />}
        >
          <DonutChart data={catMix} height={220} />
          <DonutLegend data={catMix} />
        </ChartCard>
        <ChartCard
          title="Experience level"
          description="Seniority demand"
          icon={<Award className="size-4" />}
        >
          <BarSeriesChart
            data={experience}
            xKey="level"
            bars={[{ key: "count", name: "Jobs", color: "var(--chart-3)" }]}
            format="number"
            height={260}
          />
        </ChartCard>
      </div>

      {/* recent jobs */}
      <RecentJobs jobs={jobs.slice(0, 6)} />
    </div>
  );
}
