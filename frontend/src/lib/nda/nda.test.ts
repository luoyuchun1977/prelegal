import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildDocument } from "./buildDocument";
import { DEFAULT_FIELDS, findMissing, formatDate, formatYears, pdfFilename, toIsoDate } from "./fields";
import { parseStandardTerms } from "./parseStandardTerms";
import type { NdaFields, Run } from "./types";

const template = readFileSync("../templates/Mutual-NDA.md", "utf8");
const terms = parseStandardTerms(template);
const plain = (runs: Run[]) => runs.map((run) => run.text).join("");

const complete: NdaFields = {
  ...DEFAULT_FIELDS,
  effectiveDate: "2026-12-25",
  governingLaw: "Delaware",
  jurisdiction: "New Castle, DE",
  parties: [
    { name: "Ada Park", title: "CEO", company: "Acme, Inc.", noticeAddress: "legal@acme.test" },
    { name: "Sam Lee", title: "COO", company: "Globex / West", noticeAddress: "1 Main St" },
  ],
};

const section = (fields: NdaFields, heading: string) =>
  buildDocument(fields, terms).sections.find((s) => s.heading === heading)!;

describe("parseStandardTerms", () => {
  it("keeps every word of the real template", () => {
    const expected = template
      .replace(/<[^>]+>|\*\*/g, "")
      .split(/\r?\n/)
      .filter((line) => /^\d+\. /.test(line));
    const actual = terms.clauses.map((c) => `${c.number}. ${c.heading}. ${plain(c.body)}`);
    expect(actual).toHaveLength(11);
    expect(actual).toEqual(expected);
    expect(terms.version).toBe("1.1");
  });

  it("accepts Windows line endings", () => {
    expect(parseStandardTerms(template.replace(/\r?\n/g, "\r\n"))).toEqual(terms);
  });

  it("rejects missing clauses, unknown markup and a missing version", () => {
    expect(() => parseStandardTerms(template.replace(/^3\. .*$/m, ""))).toThrow(/clause 3/);
    expect(() => parseStandardTerms(template.replace("solely", "<b>solely</b>"))).toThrow(/markup/);
    expect(() => parseStandardTerms(template.replace("[Version 1.1]", ""))).toThrow(/attribution/);
  });
});

describe("buildDocument", () => {
  it("fills in the cover page", () => {
    expect(section(complete, "Effective Date").items[0].runs).toEqual([
      { text: "December 25, 2026", kind: "filled" },
    ]);
    expect(section(complete, "Governing Law & Jurisdiction").items.map((i) => plain(i.runs))).toEqual([
      "Governing Law: Delaware",
      "Jurisdiction: New Castle, DE",
    ]);
    const company = buildDocument(complete, terms).signatureRows.find((r) => r.label === "Company");
    expect(company?.values).toEqual(["Acme, Inc.", "Globex / West"]);
  });

  it("cites the version of the attached standard terms", () => {
    const doc = buildDocument(complete, terms);
    expect(plain(doc.intro)).toContain("Standard Terms Version 1.1");
    expect(plain(doc.intro)).not.toContain("1.0");
  });

  it("checks only the chosen term options", () => {
    const fields: NdaFields = {
      ...complete,
      mndaTermYears: "3",
      confidentialityTerm: "perpetuity",
    };
    const [expires, continues] = section(fields, "MNDA Term").items;
    expect([expires.checked, continues.checked]).toEqual([true, false]);
    expect(plain(expires.runs)).toBe("Expires 3 years from Effective Date.");
    const [limited, forever] = section(fields, "Term of Confidentiality").items;
    expect([limited.checked, forever.checked]).toEqual([false, true]);
  });

  it("marks blank values and defaults modifications to none", () => {
    const fields = { ...complete, governingLaw: "  " };
    expect(section(fields, "Governing Law & Jurisdiction").items[0].runs[1]).toEqual({
      text: "[State]",
      kind: "blank",
    });
    expect(plain(section(fields, "MNDA Modifications").items[0].runs)).toBe("None.");
  });
});

describe("pasted text", () => {
  const purpose = (text: string) =>
    plain(section({ ...complete, purpose: text }, "Purpose").items[0].runs);

  it("turns tabs and unusual spaces into spaces but keeps line breaks", () => {
    expect(purpose("Section 5\tis\u3000deleted\u00a0now\r\nLine 2")).toBe("Section 5 is deleted now\nLine 2");
  });

  it("removes invisible characters and normalises hyphens and accents", () => {
    expect(purpose("\u202aa@b.test\u202c x\u2060y\u200e\ufe0f non\u2011profit e\u0301")).toBe(
      "a@b.test xy non-profit \u00e9",
    );
  });
});

describe("field helpers", () => {
  it("formats dates without shifting the day", () => {
    expect(formatDate("2026-01-01")).toBe("January 1, 2026");
    expect(formatDate("")).toBe("");
    expect(toIsoDate(new Date(2026, 0, 5, 23, 59))).toBe("2026-01-05");
  });

  it("rejects implausible years, such as a year typed as 26", () => {
    expect(["0026-12-25", "0202-12-25", "1899-12-31", "2200-01-01"].map(formatDate)).toEqual(["", "", "", ""]);
    expect(findMissing({ ...complete, effectiveDate: "0026-12-25" })).toEqual(["Effective date"]);
  });

  it("treats values made only of invisible characters as missing", () => {
    expect(findMissing({ ...complete, governingLaw: "\u200b\u202a" })).toEqual(["Governing law"]);
  });

  it("accepts only positive whole years", () => {
    expect(["1", "2", "0", "-1", "1.5", ""].map(formatYears)).toEqual(["1 year", "2 years", "", "", "", ""]);
  });

  it("lists missing fields, ignoring years that don't apply", () => {
    expect(findMissing(complete)).toEqual([]);
    expect(findMissing({ ...complete, jurisdiction: "", mndaTermYears: "0" })).toEqual([
      "MNDA term",
      "Jurisdiction",
    ]);
    expect(findMissing({ ...complete, mndaTerm: "until-terminated", mndaTermYears: "" })).toEqual([]);
  });

  it("builds a safe filename", () => {
    expect(pdfFilename(complete)).toBe("Mutual-NDA-Acme-Inc-Globex-West.pdf");
    expect(pdfFilename(DEFAULT_FIELDS)).toBe("Mutual-NDA.pdf");
  });
});
