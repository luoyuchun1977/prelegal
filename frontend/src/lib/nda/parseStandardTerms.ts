import type { Clause, Run, StandardTerms } from "./types";

const CLAUSE = /^(\d+)\. \*\*(.+?)\*\*\. (.+)$/;
const INLINE = /\*\*(.+?)\*\*|<span class="coverpage_link">(.+?)<\/span>/g;

function parseInline(markdown: string): Run[] {
  const runs: Run[] = [];
  let end = 0;
  for (const match of markdown.matchAll(INLINE)) {
    if (match.index > end) runs.push({ text: markdown.slice(end, match.index) });
    const [whole, strong, coverPageTerm] = match;
    runs.push(strong ? { text: strong, kind: "strong" } : { text: coverPageTerm });
    end = match.index + whole.length;
  }
  if (end < markdown.length) runs.push({ text: markdown.slice(end) });

  if (runs.some((run) => /\*\*|[<>]/.test(run.text))) {
    throw new Error(`Unsupported markup in standard terms: ${markdown.slice(0, 80)}`);
  }
  return runs;
}

/**
 * Parses templates/Mutual-NDA.md. Throws on anything unrecognised, so a changed
 * template fails the build instead of silently losing legal text.
 */
export function parseStandardTerms(markdown: string): StandardTerms {
  const blocks = markdown.trim().split(/(?:\r?\n){2,}/);
  const title = blocks.shift();
  const attribution = blocks.pop();

  if (title !== "# Standard Terms") {
    throw new Error("Standard terms must start with '# Standard Terms'");
  }
  const version = attribution?.match(/^Common Paper .*\[Version (\d+\.\d+)\]/)?.[1];
  if (!version) throw new Error("Standard terms must end with a versioned attribution");

  const clauses = blocks.map((block, index): Clause => {
    const match = block.match(CLAUSE);
    if (!match || Number(match[1]) !== index + 1) {
      throw new Error(`Expected clause ${index + 1}, found: ${block.slice(0, 80)}`);
    }
    return { number: index + 1, heading: match[2], body: parseInline(match[3]) };
  });
  if (clauses.length === 0) throw new Error("Standard terms contain no clauses");

  return { version, clauses };
}
