/** Tiny CSV parser supporting quoted fields and commas/newlines inside quotes. */
export function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let field = "";
  let row: string[] = [];
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else inQuotes = false;
      } else field += c;
    } else if (c === '"') {
      inQuotes = true;
    } else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      field = "";
      if (row.some((f) => f.length)) rows.push(row);
      row = [];
    } else field += c;
  }
  if (field.length || row.length) {
    row.push(field);
    if (row.some((f) => f.length)) rows.push(row);
  }

  if (!rows.length) return [];
  const headers = rows[0].map((h) => h.trim());
  return rows.slice(1).map((r) => {
    const obj: Record<string, string> = {};
    headers.forEach((h, i) => (obj[h] = (r[i] ?? "").trim()));
    return obj;
  });
}

const numOrNull = (v?: string) => {
  if (v == null || v === "") return null;
  const n = parseFloat(v);
  return Number.isNaN(n) ? null : n;
};

/** Map a loosely-typed CSV/JSON row into the ImportedJob shape. */
export function rowToImportedJob(r: Record<string, unknown>) {
  const get = (k: string) => {
    const v = r[k];
    return v == null ? undefined : String(v);
  };
  const skillsRaw = get("skills") ?? "";
  return {
    title: get("title") ?? "",
    description: get("description"),
    jobType: (get("jobType") ?? get("job_type") ?? "hourly").toLowerCase(),
    hourlyBudgetMin: numOrNull(get("hourlyBudgetMin") ?? get("hourly_min")),
    hourlyBudgetMax: numOrNull(get("hourlyBudgetMax") ?? get("hourly_max")),
    fixedBudget: numOrNull(get("fixedBudget") ?? get("fixed_budget")),
    experienceLevel: get("experienceLevel") ?? get("experience") ?? null,
    category: get("category") ?? null,
    subcategory: get("subcategory") ?? null,
    status: get("status") ?? "saved",
    totalApplicants: numOrNull(get("totalApplicants") ?? get("applicants")),
    skills: skillsRaw
      ? skillsRaw
          .split(/[;|]/)
          .map((s) => s.trim())
          .filter(Boolean)
      : [],
    clientName: get("clientName") ?? get("client") ?? null,
    clientCountry: get("clientCountry") ?? get("country") ?? null,
    clientTotalSpent: numOrNull(get("clientTotalSpent") ?? get("total_spent")),
    clientPaymentVerified:
      (get("clientPaymentVerified") ?? "").toLowerCase() === "true",
    postedAt: get("postedAt") ?? get("posted_at") ?? null,
  };
}
