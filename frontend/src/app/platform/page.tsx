import type { Metadata } from "next";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { NdaCreator } from "@/components/NdaCreator";
import { parseStandardTerms } from "@/lib/nda/parseStandardTerms";

export const metadata: Metadata = {
  title: "Mutual NDA creator | Prelegal",
  description: "Fill in the key details and download a completed Mutual NDA as a PDF.",
};

// Runs at build time: the site is statically exported.
const terms = parseStandardTerms(
  readFileSync(join(process.cwd(), "..", "templates", "Mutual-NDA.md"), "utf8"),
);

export default function PlatformPage() {
  return <NdaCreator terms={terms} />;
}
