/**
 * Rich job-detail parser. Takes a job DETAIL page's content and pulls the full
 * field set the logged-in Upwork page shows (activity, connects, client stats,
 * history, etc). Text-based + tolerant: every field is optional, and the caller
 * always stores the raw page text/JSON alongside so nothing is ever lost.
 */
import { parseTile, type ParsedJob, type ScrapedTile } from "./scrape-parse";

export type ClientHistoryItem = {
  title: string;
  feedback?: string;
  rating?: number;
  amount?: string;
};
export type OtherJob = { title: string; url?: string };

export type RichDetailInput = ScrapedTile & {
  descriptionText?: string | null;
  historyRaw?: ClientHistoryItem[];
  otherJobsRaw?: OtherJob[];
  rawJson?: string | null;
};

export type RichJob = ParsedJob & {
  projectType: string | null;
  connectsRequired: number | null;
  proposalsRange: string | null;
  lastViewedByClient: string | null;
  interviewing: number | null;
  invitesSent: number | null;
  unansweredInvites: number | null;
  jobUrl: string;
  // client
  clientCity: string | null;
  clientLocalTime: string | null;
  clientPhoneVerified: boolean | null;
  clientHireRate: number | null;
  clientTotalHires: number | null;
  clientOpenJobs: number | null;
  clientTotalJobsPosted: number | null;
  clientAvgHourlyPaid: number | null;
  clientRating: number | null;
  clientReviews: number | null;
  clientMemberSince: string | null;
  clientHistory: ClientHistoryItem[];
  otherOpenJobs: OtherJob[];
  rawJson: string | null;
};

const intOf = (s?: string): number | null => {
  if (!s) return null;
  const n = parseInt(s.replace(/,/g, ""), 10);
  return Number.isNaN(n) ? null : n;
};
const money = (s?: string): number | null => {
  if (!s) return null;
  const m = s.replace(/,/g, "").match(/([\d.]+)\s*([kKmM])?/);
  if (!m) return null;
  let n = parseFloat(m[1]);
  if (/k/i.test(m[2] ?? "")) n *= 1_000;
  if (/m/i.test(m[2] ?? "")) n *= 1_000_000;
  return Number.isNaN(n) ? null : n;
};
const grab = (re: RegExp, t: string): string | undefined => {
  const m = t.match(re);
  return m ? (m[1] ?? m[2] ?? "").trim() : undefined;
};

export function parseRichDetail(input: RichDetailInput): RichJob {
  const base = parseTile(input);
  const t = input.rawText.replace(/ /g, " ");
  const flat = t.replace(/\s+/g, " ");

  // location "City, Country" — prefer explicit location; else from text
  let clientCity: string | null = null;
  let country = base.clientCountry;
  if (input.location && input.location.includes(",")) {
    const [city, ...rest] = input.location.split(",");
    clientCity = city.trim() || null;
    country = rest.join(",").trim() || country;
  } else if (input.location) {
    country = input.location.trim();
  }

  return {
    ...base,
    description: input.descriptionText?.trim() || base.description,
    clientCountry: country,
    jobUrl: input.url,
    projectType:
      grab(/\b(ongoing project|one-time project|complex project)\b/i, flat) ?? null,
    connectsRequired:
      intOf(
        grab(
          /(?:requires?|for:?|submit(?:ting)? a proposal[^0-9]{0,20})\s*(\d+)\s*connects?/i,
          flat,
        ) ?? grab(/(\d+)\s*connects?\b/i, flat),
      ) ?? null,
    proposalsRange:
      grab(/proposals?\s*:?\s*(less than \d+|\d+\s*to\s*\d+|\d+\+?)/i, flat) ??
      (base.totalApplicants != null ? String(base.totalApplicants) : null),
    lastViewedByClient:
      grab(/last viewed by client\s*:?\s*([^\n]+?ago|[^\n]{1,30})/i, t) ?? null,
    interviewing: intOf(grab(/interviewing\s*:?\s*(\d+)/i, flat)),
    invitesSent: intOf(grab(/invites sent\s*:?\s*(\d+)/i, flat)),
    unansweredInvites: intOf(grab(/unanswered invites\s*:?\s*(\d+)/i, flat)),

    clientCity,
    clientLocalTime:
      grab(/(\d{1,2}:\d{2}\s*[ap]\.?m\.?)\b[^\n]{0,12}local time/i, flat) ??
      grab(/local time\s*:?\s*(\d{1,2}:\d{2}\s*[ap]\.?m\.?)/i, flat) ??
      null,
    clientPhoneVerified: /phone (?:number )?verified/i.test(flat) ? true : null,
    clientPaymentVerified: /payment (?:method )?verified/i.test(flat),
    clientHireRate: intOf(grab(/(\d+)\s*%\s*hire rate/i, flat)),
    clientTotalHires: intOf(grab(/(\d+)\s*hires?\b/i, flat)),
    clientOpenJobs: intOf(
      grab(/(\d+)\s*open jobs?/i, flat) ?? grab(/other open jobs[^0-9]{0,6}(\d+)/i, flat),
    ),
    clientTotalJobsPosted: intOf(grab(/(\d+)\s*jobs?\s*posted/i, flat)),
    clientAvgHourlyPaid: money(
      grab(/\$([\d.,]+)\s*\/?\s*hr[^$]{0,20}avg/i, flat) ??
        grab(/avg(?:\.|erage)? hourly rate[^$]*\$([\d.,]+)/i, flat),
    ),
    clientTotalSpent: base.clientTotalSpent ?? money(grab(/\$([\d.,]+\s*[kKmM]?)\+?\s*(?:total\s*)?spent/i, flat)),
    clientRating:
      Number(grab(/([\d.]+)\s*(?:of|\/)\s*5\b/i, flat)) ||
      Number(grab(/\b([\d.]{1,4})\s*stars?/i, flat)) ||
      null,
    clientReviews: intOf(grab(/([\d,]+)\s*reviews?\b/i, flat)),
    clientMemberSince:
      grab(/member since\s*:?\s*([A-Za-z]+\s*\d{1,2},?\s*\d{4}|[A-Za-z]+\s+\d{4})/i, flat) ??
      null,
    clientHistory: input.historyRaw ?? [],
    otherOpenJobs: input.otherJobsRaw ?? [],
    rawJson: input.rawJson ?? null,
  };
}
