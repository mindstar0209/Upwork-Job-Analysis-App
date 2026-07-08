export const JOB_STATUSES = [
  "saved",
  "applied",
  "interviewing",
  "won",
  "lost",
  "archived",
] as const;
export type JobStatus = (typeof JOB_STATUSES)[number];

export const STATUS_META: Record<
  JobStatus,
  { label: string; tone: string }
> = {
  saved: { label: "Saved", tone: "muted" },
  applied: { label: "Applied", tone: "blue" },
  interviewing: { label: "Interviewing", tone: "amber" },
  won: { label: "Won", tone: "green" },
  lost: { label: "Lost", tone: "red" },
  archived: { label: "Archived", tone: "muted" },
};

export const EXPERIENCE_LEVELS = ["Entry", "Intermediate", "Expert"] as const;
export type ExperienceLevel = (typeof EXPERIENCE_LEVELS)[number];

export const JOB_TYPES = ["hourly", "fixed"] as const;
export type JobType = (typeof JOB_TYPES)[number];

export const CATEGORIES = [
  "Web, Mobile & Software Dev",
  "Data Science & Analytics",
  "Design & Creative",
  "Writing",
  "Sales & Marketing",
  "Admin Support",
  "Customer Service",
  "IT & Networking",
  "Engineering & Architecture",
  "AI & Machine Learning",
] as const;

export const ACCENTS = [
  { id: "green", label: "Upwork", color: "#14a800" },
  { id: "blue", label: "Ocean", color: "#2f6fed" },
  { id: "violet", label: "Violet", color: "#7c53e6" },
  { id: "orange", label: "Sunset", color: "#ec6f2b" },
  { id: "rose", label: "Rose", color: "#e5397a" },
  { id: "teal", label: "Teal", color: "#0ca394" },
] as const;

export const CHART_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
  "var(--chart-6)",
  "var(--chart-7)",
  "var(--chart-8)",
];
