/**
 * Scraped job descriptions from the Upwork DOM come with a fixed metadata
 * header glued to the front of the real project text, e.g.:
 *
 *   Job Feedback
 *   Save Job
 *   Verified
 *   Rating is 5.0 out of 5.
 *   5.0
 *   spent
 *   Location
 *   United States
 *   <the actual project summary starts here...>
 *
 * This splits that header off so the UI can show the project summary on its own
 * and surface the metadata (verification, rating, location) in a proper section.
 */
export type ParsedDescription = {
  /** The clean project summary with the scraped header stripped off. */
  summary: string;
  /** Whether the scraped header was detected and removed. */
  hasHeader: boolean;
  clientVerified: boolean | null;
  clientRating: number | null;
  clientSpent: string | null;
  clientLocation: string | null;
};

const DURATION_RE = /\bhrs?\/week\b|^\s*\d+\s+to\s+\d+\s+months?\b/i;

export function parseScrapedDescription(raw: string | null | undefined): ParsedDescription {
  const text = raw ?? "";
  const empty: ParsedDescription = {
    summary: text.trim(),
    hasHeader: false,
    clientVerified: null,
    clientRating: null,
    clientSpent: null,
    clientLocation: null,
  };

  const lines = text.split("\n");
  const at = (i: number) => (lines[i] ?? "").trim();

  // The header always leads with these two DOM button labels.
  if (at(0) !== "Job Feedback" || at(1) !== "Save Job") return empty;

  let i = 2;
  let clientVerified: boolean | null = null;
  let clientRating: number | null = null;
  let clientSpent: string | null = null;
  let clientLocation: string | null = null;

  if (at(i) === "Verified") {
    clientVerified = true;
    i++;
  } else if (at(i) === "Unverified") {
    clientVerified = false;
    i++;
  }

  const ratingMatch = at(i).match(/^Rating is ([\d.]+) out of 5/i);
  if (ratingMatch) {
    clientRating = Number(ratingMatch[1]);
    i++;
    // Some rows repeat the score on its own line right after.
    if (/^\d+(\.\d+)?$/.test(at(i))) i++;
  }

  // "spent" is scraped as a bare label (the amount lives on the client record).
  const spentMatch = at(i).match(/([$€£][\d.,]+[KMB]?\+?)\s*spent/i);
  if (at(i) === "spent" || spentMatch) {
    if (spentMatch) clientSpent = spentMatch[1];
    i++;
  }

  if (at(i) === "Location") {
    i++;
    clientLocation = at(i) || null;
    i++;
  } else if (DURATION_RE.test(at(i))) {
    // A few rows have no Location and instead carry a duration/workload line
    // before the summary — skip it so it doesn't leak into the description.
    i++;
  }

  const summary = lines.slice(i).join("\n").trim();

  return {
    summary,
    hasHeader: true,
    clientVerified,
    // Keep the rating as scraped (including 0 = "no reviews yet"); never drop it.
    clientRating,
    clientSpent,
    clientLocation,
  };
}
