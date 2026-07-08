"use client";

import {
  DollarSign,
  TrendingUp,
  BarChart3,
  PieChart,
  Award,
  Sparkles,
  Gauge,
  Users,
  ShieldCheck,
  Star,
  Globe,
  Wallet,
} from "lucide-react";
import { Tabs } from "@/components/ui/tabs";
import { ChartCard } from "@/components/charts/chart-card";
import {
  AreaTrendChart,
  BarSeriesChart,
  DonutChart,
  DonutLegend,
  HBarChart,
  RadialGauge,
} from "@/components/charts/charts";

export type AnalyticsData = {
  budget: {
    histogram: { label: string; count: number }[];
    byCategory: { category: string; avgHourly: number; avgFixed: number }[];
    trend: { month: string; avgRate: number }[];
    typeSplit: { name: string; value: number }[];
    experience: { level: string; count: number }[];
  };
  skills: {
    top: { skill: string; count: number; avgRate: number }[];
    categoryMix: { name: string; value: number }[];
  };
  clients: {
    spend: { label: string; count: number }[];
    verifiedPct: number;
    hireRate: { label: string; count: number }[];
    rating: { label: string; count: number }[];
    country: { country: string; count: number }[];
  };
};

export function AnalyticsView({ data }: { data: AnalyticsData }) {
  const topByRate = [...data.skills.top]
    .filter((s) => s.avgRate > 0)
    .sort((a, b) => b.avgRate - a.avgRate)
    .slice(0, 10);

  return (
    <Tabs
      tabs={[
        {
          id: "budget",
          label: "Budget & rate",
          icon: <DollarSign />,
        },
        { id: "skills", label: "Skills & demand", icon: <Sparkles /> },
        { id: "clients", label: "Client quality", icon: <Users /> },
      ]}
    >
      {(active) => {
        if (active === "budget") return <BudgetTab data={data.budget} />;
        if (active === "skills")
          return <SkillsTab data={data.skills} topByRate={topByRate} />;
        return <ClientsTab data={data.clients} />;
      }}
    </Tabs>
  );
}

function BudgetTab({ data }: { data: AnalyticsData["budget"] }) {
  return (
    <div className="space-y-4">
      <ChartCard
        title="Hourly rate trend"
        description="Average advertised hourly rate by month"
        icon={<TrendingUp />}
      >
        <AreaTrendChart
          data={data.trend}
          xKey="month"
          valueKey="avgRate"
          format="rate"
          yFormat="rate"
          height={280}
        />
      </ChartCard>
      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard
          title="Rate distribution"
          description="Number of roles in each hourly band"
          icon={<BarChart3 />}
        >
          <BarSeriesChart
            data={data.histogram}
            xKey="label"
            bars={[{ key: "count", name: "Jobs", color: "var(--chart-1)" }]}
            format="number"
            height={280}
          />
        </ChartCard>
        <ChartCard
          title="Avg budget by category"
          description="Hourly rate vs fixed budget per category"
          icon={<DollarSign />}
        >
          <HBarChart
            data={data.byCategory}
            categoryKey="category"
            valueKey="avgHourly"
            format="rate"
            color="var(--chart-2)"
            height={280}
          />
        </ChartCard>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard
          title="Contract type"
          description="Hourly vs fixed-price split"
          icon={<PieChart />}
        >
          <DonutChart data={data.typeSplit} height={240} />
          <DonutLegend data={data.typeSplit} />
        </ChartCard>
        <ChartCard
          title="Experience level demand"
          description="Seniority breakdown of postings"
          icon={<Award />}
        >
          <BarSeriesChart
            data={data.experience}
            xKey="level"
            bars={[{ key: "count", name: "Jobs", color: "var(--chart-3)" }]}
            format="number"
            height={240}
          />
        </ChartCard>
      </div>
    </div>
  );
}

function SkillsTab({
  data,
  topByRate,
}: {
  data: AnalyticsData["skills"];
  topByRate: { skill: string; avgRate: number }[];
}) {
  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard
          title="Most in-demand skills"
          description="Ranked by number of postings"
          icon={<Sparkles />}
        >
          <HBarChart
            data={data.top}
            categoryKey="skill"
            valueKey="count"
            format="number"
            colorful
            height={360}
          />
        </ChartCard>
        <ChartCard
          title="Highest-paying skills"
          description="Average hourly rate where the skill appears"
          icon={<DollarSign />}
        >
          <HBarChart
            data={topByRate}
            categoryKey="skill"
            valueKey="avgRate"
            format="rate"
            color="var(--chart-6)"
            height={360}
          />
        </ChartCard>
      </div>
      <ChartCard
        title="Category mix"
        description="Distribution of postings across categories"
        icon={<PieChart />}
      >
        <div className="grid items-center gap-4 sm:grid-cols-[240px_1fr]">
          <DonutChart data={data.categoryMix} height={240} />
          <DonutLegend data={data.categoryMix} />
        </div>
      </ChartCard>
    </div>
  );
}

function ClientsTab({ data }: { data: AnalyticsData["clients"] }) {
  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-3">
        <ChartCard
          title="Payment verified"
          description="Share of clients with verified billing"
          icon={<ShieldCheck />}
        >
          <RadialGauge value={data.verifiedPct} label="verified" height={220} />
        </ChartCard>
        <ChartCard
          title="Client spend distribution"
          description="Lifetime spend on Upwork"
          icon={<Wallet />}
          className="lg:col-span-2"
        >
          <BarSeriesChart
            data={data.spend}
            xKey="label"
            bars={[{ key: "count", name: "Clients", color: "var(--chart-6)" }]}
            format="number"
            height={220}
          />
        </ChartCard>
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <ChartCard
          title="Hire rate"
          description="How often clients hire"
          icon={<Gauge />}
        >
          <BarSeriesChart
            data={data.hireRate}
            xKey="label"
            bars={[{ key: "count", name: "Clients", color: "var(--chart-2)" }]}
            format="number"
            height={240}
          />
        </ChartCard>
        <ChartCard
          title="Rating distribution"
          description="Client star ratings"
          icon={<Star />}
        >
          <BarSeriesChart
            data={data.rating}
            xKey="label"
            bars={[{ key: "count", name: "Clients", color: "var(--chart-3)" }]}
            format="number"
            height={240}
          />
        </ChartCard>
        <ChartCard
          title="Jobs by country"
          description="Where demand comes from"
          icon={<Globe />}
        >
          <HBarChart
            data={data.country}
            categoryKey="country"
            valueKey="count"
            color="var(--chart-4)"
            format="number"
            height={240}
          />
        </ChartCard>
      </div>
    </div>
  );
}
