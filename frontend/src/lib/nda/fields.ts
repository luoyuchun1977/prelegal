import { cleanText } from "./cleanText";
import type { NdaFields, Party } from "./types";

const EMPTY_PARTY: Party = { name: "", title: "", company: "", noticeAddress: "" };

export const DEFAULT_FIELDS: NdaFields = {
  purpose: "Evaluating whether to enter into a business relationship with the other party.",
  effectiveDate: "",
  mndaTerm: "years",
  mndaTermYears: "1",
  confidentialityTerm: "years",
  confidentialityYears: "1",
  governingLaw: "",
  jurisdiction: "",
  modifications: "",
  parties: [EMPTY_PARTY, EMPTY_PARTY],
};

/** Local calendar date as YYYY-MM-DD. */
export function toIsoDate(date: Date): string {
  const pad = (n: number, width = 2) => String(n).padStart(width, "0");
  return `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Dates outside this range are treated as typos: a year typed as "26" arrives as "0026". */
export const MIN_DATE = "1900-01-01";
export const MAX_DATE = "2199-12-31";

/** "2026-12-25" becomes "December 25, 2026"; anything invalid or implausible becomes "". */
export function formatDate(iso: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso) || iso < MIN_DATE || iso > MAX_DATE) return "";
  const date = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-US", { dateStyle: "long", timeZone: "UTC" });
}

/** "2" becomes "2 years"; anything but a positive whole number becomes "". */
export function formatYears(value: string): string {
  if (!/^\d{1,3}$/.test(value.trim())) return "";
  const years = Number(value);
  if (years < 1) return "";
  return `${years} ${years === 1 ? "year" : "years"}`;
}

/** Names of the fields that are still blank or invalid, in form order. */
export function findMissing(fields: NdaFields): string[] {
  const checks: [string, boolean][] = [
    ["Purpose", !!cleanText(fields.purpose)],
    ["Effective date", !!formatDate(fields.effectiveDate)],
    ["MNDA term", fields.mndaTerm !== "years" || !!formatYears(fields.mndaTermYears)],
    [
      "Term of confidentiality",
      fields.confidentialityTerm !== "years" || !!formatYears(fields.confidentialityYears),
    ],
    ["Governing law", !!cleanText(fields.governingLaw)],
    ["Jurisdiction", !!cleanText(fields.jurisdiction)],
    ...fields.parties.flatMap((party, i): [string, boolean][] => [
      [`Party ${i + 1} company`, !!cleanText(party.company)],
      [`Party ${i + 1} signer name`, !!cleanText(party.name)],
      [`Party ${i + 1} title`, !!cleanText(party.title)],
      [`Party ${i + 1} notice address`, !!cleanText(party.noticeAddress)],
    ]),
  ];
  return checks.filter(([, present]) => !present).map(([label]) => label);
}

export function pdfFilename(fields: NdaFields): string {
  const companies = fields.parties
    .map((party) => party.company.replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "").slice(0, 40))
    .filter(Boolean);
  return `${["Mutual-NDA", ...companies].join("-")}.pdf`;
}
