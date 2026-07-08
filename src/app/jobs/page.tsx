import { getJobs, getSkillsForJobs, getFacets } from "@/db/queries";
import { JobsList, type JobWithSkills } from "@/components/jobs/jobs-list";
import { EmptyState } from "@/components/data-actions";

export const dynamic = "force-dynamic";

export default function JobsPage() {
  const jobs = getJobs();
  if (jobs.length === 0) return <EmptyState />;

  const skillsMap = getSkillsForJobs(jobs.map((j) => j.id));
  const { categories } = getFacets();

  const withSkills: JobWithSkills[] = jobs.map((j) => ({
    ...j,
    skills: skillsMap.get(j.id) ?? [],
  }));

  return (
    <div className="mx-auto max-w-7xl">
      <JobsList jobs={withSkills} categories={categories} />
    </div>
  );
}
