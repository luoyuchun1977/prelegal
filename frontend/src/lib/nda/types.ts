export interface Party {
  name: string;
  title: string;
  company: string;
  noticeAddress: string;
}

export interface NdaFields {
  purpose: string;
  /** ISO date (YYYY-MM-DD), or empty. */
  effectiveDate: string;
  mndaTerm: "years" | "until-terminated";
  mndaTermYears: string;
  confidentialityTerm: "years" | "perpetuity";
  confidentialityYears: string;
  governingLaw: string;
  jurisdiction: string;
  modifications: string;
  parties: [Party, Party];
}

/** A piece of inline text. "filled" came from the user; "blank" is a placeholder for a missing value. */
export interface Run {
  text: string;
  kind?: "strong" | "filled" | "blank";
}

export interface Clause {
  number: number;
  heading: string;
  body: Run[];
}

export interface StandardTerms {
  version: string;
  clauses: Clause[];
}

export interface CoverItem {
  /** Set for checkbox items; undefined for plain paragraphs. */
  checked?: boolean;
  runs: Run[];
}

export interface CoverSection {
  heading: string;
  note?: string;
  items: CoverItem[];
}

export interface SignatureRow {
  label: string;
  note?: string;
  values: [string, string];
}

/** The completed agreement, independent of how it is rendered (web preview or PDF). */
export interface NdaDocument {
  title: string;
  introHeading: string;
  intro: Run[];
  sections: CoverSection[];
  agreement: string;
  signatureRows: SignatureRow[];
  clauses: Clause[];
  attribution: string;
}
