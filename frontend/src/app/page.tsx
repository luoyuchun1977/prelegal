import { readFileSync } from "node:fs";
import { join } from "node:path";
import { NdaCreator } from "@/components/NdaCreator";
import { parseStandardTerms } from "@/lib/nda/parseStandardTerms";

// Runs at build time: the site is statically exported.
const terms = parseStandardTerms(
  readFileSync(join(process.cwd(), "..", "templates", "Mutual-NDA.md"), "utf8"),
);

export default function Home() {
  return <NdaCreator terms={terms} />;
}
