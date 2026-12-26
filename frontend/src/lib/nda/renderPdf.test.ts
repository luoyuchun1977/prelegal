import { readFileSync } from "node:fs";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import type { TextItem } from "pdfjs-dist/types/src/display/api";
import { describe, expect, it } from "vitest";
import { buildDocument } from "./buildDocument";
import { DEFAULT_FIELDS } from "./fields";
import { parseStandardTerms } from "./parseStandardTerms";
import { renderNdaPdf } from "./renderPdf";
import type { NdaFields, Party } from "./types";

const terms = parseStandardTerms(readFileSync("../templates/Mutual-NDA.md", "utf8"));
const PAGE_RIGHT_EDGE = 612 - 68;
const PARTY_2_LEFT_EDGE = 362;
const FOOTER_TOP = 792 - 738;

const party: Party = { name: "Ada Park", title: "CEO", company: "Acme", noticeAddress: "a@acme.test" };
const complete: NdaFields = {
  ...DEFAULT_FIELDS,
  effectiveDate: "2026-12-25",
  governingLaw: "Delaware",
  jurisdiction: "New Castle, DE",
  parties: [party, { ...party, name: "Sam Lee", company: "Globex" }],
};

interface Word {
  text: string;
  left: number;
  right: number;
  /** Distance of the baseline from the bottom of the page. */
  y: number;
}

async function render(fields: NdaFields) {
  const result = await renderNdaPdf(buildDocument(fields, terms), "public/fonts");
  if ("unsupported" in result) throw new Error(`Unsupported: ${result.unsupported}`);
  const data = new Uint8Array(await result.blob.arrayBuffer());
  const file = await getDocument({ data, verbosity: 0 }).promise;
  const pages: Word[][] = [];
  for (let n = 1; n <= file.numPages; n++) {
    const { items } = await (await file.getPage(n)).getTextContent();
    pages.push(
      items
        .filter((item): item is TextItem => "str" in item && item.str.trim() !== "")
        .map(({ str, transform, width }) => ({
          text: str,
          left: transform[4],
          right: transform[4] + width,
          y: transform[5],
        })),
    );
  }
  return pages;
}

const textOf = (words: Word[]) => words.map((word) => word.text).join(" ").replace(/\s+/g, " ");
const squash = (text: string) => text.replace(/\s/g, "");

describe("renderNdaPdf", () => {
  it("contains the filled values, all clauses, and a footer on every page", async () => {
    const pages = await render(complete);
    const all = squash(pages.map(textOf).join(""));
    for (const text of ["December 25, 2026", "Delaware", "New Castle, DE", "Ada Park", "Globex"]) {
      expect(all).toContain(squash(text));
    }
    for (const clause of terms.clauses) expect(all).toContain(squash(`${clause.number}. ${clause.heading}.`));
    pages.forEach((page, i) => {
      const footer = squash(textOf(page));
      expect(footer).toContain("CCBY4.0");
      expect(footer).toContain(`Page${i + 1}of${pages.length}`);
    });
  });

  it.each([
    "CHRISTOPHER.MONTGOMERY@ACME.CO",
    "WWWWWWWWWWWWWWWWWW@W.CO",
    "a.very.long.legal.notices.address@subsidiary.acme-example.com",
  ])("keeps %s inside its table cell, unaltered", async (noticeAddress) => {
    const pages = await render({
      ...complete,
      parties: [
        { ...party, noticeAddress },
        { ...party, noticeAddress },
      ],
    });
    const page = pages.find((words) => textOf(words).includes("Notice Address"))!;
    const row = (label: string) => page.find((word) => word.text.startsWith(label))!.y;
    const cells = page.filter((w) => w.left > 170 && w.y <= row("Notice") + 2 && w.y > row("Date") + 2);
    const [first, second] = [true, false].map((isFirst) =>
      cells.filter((w) => w.left < PARTY_2_LEFT_EDGE === isFirst),
    );
    for (const word of first) expect(word.right).toBeLessThanOrEqual(PARTY_2_LEFT_EDGE);
    for (const word of second) expect(word.right).toBeLessThanOrEqual(PAGE_RIGHT_EDGE);
    expect(first.map((w) => w.text).join("")).toBe(noticeAddress);
    expect(second.map((w) => w.text).join("")).toBe(noticeAddress);
  });

  it.each([12, 45, 150])("prints every line of a %i-line address without overlaps", async (count) => {
    const lines = Array.from({ length: count }, (_, i) => `Contact ${i + 1}.`);
    const pages = await render({
      ...complete,
      parties: [
        { ...party, noticeAddress: lines.join("\n") },
        { ...party, noticeAddress: "SHORT@ACME.CO" },
      ],
    });
    const all = squash(pages.map(textOf).join(""));
    for (const line of lines) expect(all).toContain(squash(line));

    // The other party's short address stays beside the start of the long one.
    const start = pages.find((page) => textOf(page).includes("Contact 1."))!;
    expect(squash(textOf(start))).toContain("SHORT@ACME.CO");

    for (const page of pages) {
      // Body text stays above the footer, and no two lines in the Party 1 column collide.
      const contacts = page.filter((w) => /^Contact/.test(w.text));
      for (const word of contacts) expect(word.y).toBeGreaterThan(FOOTER_TOP);
      for (const contact of contacts) {
        const colliding = page.filter(
          (w) =>
            w !== contact &&
            w.left < PARTY_2_LEFT_EDGE &&
            w.right > contact.left &&
            Math.abs(w.y - contact.y) < 8,
        );
        expect(colliding.map((w) => w.text)).toEqual([]);
      }
      expect(squash(textOf(page))).not.toMatch(/^CommonPaper.*Page\d+of\d+$/);
    }
  });

  it("reports characters the font can't draw", async () => {
    const nda = buildDocument({ ...complete, purpose: "Deal 罗玉" }, terms);
    expect(await renderNdaPdf(nda, "public/fonts")).toEqual({ unsupported: ["罗", "玉"] });
  });
});
