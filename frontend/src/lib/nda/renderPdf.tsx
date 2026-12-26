import {
  Document,
  Font,
  Page,
  Path,
  Rect,
  StyleSheet,
  Svg,
  Text,
  View,
  pdf,
} from "@react-pdf/renderer";
import type { CoverItem, NdaDocument, Run } from "./types";

const FAMILY = "Source Serif 4";
const LONG_WORD = 30;

Font.register({
  family: FAMILY,
  fonts: [
    { src: "/fonts/SourceSerif4-Regular.ttf", fontWeight: 400 },
    { src: "/fonts/SourceSerif4-SemiBold.ttf", fontWeight: 600 },
  ],
});
// Never hyphenate legal text. Very long words (URLs, emails) may break anywhere, but
// without a hyphen, which would change what they say.
Font.registerHyphenationCallback((word) =>
  word.length > LONG_WORD ? [...word].map((string) => ({ string, hyphen: null })) : [word],
);

const styles = StyleSheet.create({
  page: {
    fontFamily: FAMILY,
    fontSize: 10.5,
    lineHeight: 1.4,
    paddingTop: 60,
    paddingBottom: 72,
    paddingHorizontal: 68,
  },
  title: { fontSize: 18, fontWeight: 600, textAlign: "center", marginBottom: 14 },
  heading: { fontWeight: 600 },
  strong: { fontWeight: 600 },
  note: { fontSize: 9, color: "#51605b" },
  section: { marginTop: 11 },
  choice: { flexDirection: "row", marginTop: 2 },
  checkbox: { width: 10, height: 10, marginTop: 2.5, marginRight: 7 },
  choiceText: { flex: 1 },
  table: { marginTop: 8, borderTopWidth: 0.75, borderLeftWidth: 0.75, borderColor: "#555" },
  row: { flexDirection: "row", minHeight: 32 },
  cell: {
    flex: 1,
    padding: 5,
    borderRightWidth: 0.75,
    borderBottomWidth: 0.75,
    borderColor: "#555",
  },
  labelCell: { flex: 0, flexBasis: 112 },
  clause: { marginBottom: 8 },
  // Two separately positioned pieces, anchored from the top: react-pdf mismeasures dynamic
  // text (the page number) inside rows and drops it when it is anchored from the bottom.
  attribution: {
    position: "absolute",
    top: 738,
    left: 68,
    right: 150,
    fontSize: 8,
    color: "#51605b",
  },
  pageNumber: {
    position: "absolute",
    top: 738,
    left: 480,
    right: 68,
    fontSize: 8,
    color: "#51605b",
    textAlign: "right",
  },
});

function Runs({ runs }: { runs: Run[] }) {
  return runs.map((run, i) => (
    <Text key={i} style={run.kind === "strong" ? styles.strong : {}}>
      {run.text}
    </Text>
  ));
}

function Item({ item }: { item: CoverItem }) {
  const text = <Text style={styles.choiceText}><Runs runs={item.runs} /></Text>;
  if (item.checked === undefined) return <View style={styles.choice}>{text}</View>;
  return (
    <View style={styles.choice}>
      <Svg viewBox="0 0 10 10" style={styles.checkbox}>
        <Rect x="0.5" y="0.5" width="9" height="9" stroke="#000" strokeWidth={0.8} fill="none" />
        {item.checked && <Path d="M2.3 2.3 L7.7 7.7 M7.7 2.3 L2.3 7.7" stroke="#000" strokeWidth={1.2} />}
      </Svg>
      {text}
    </View>
  );
}

function NdaPdf({ nda }: { nda: NdaDocument }) {
  return (
    <Document title={nda.title} language="en-US">
      <Page size="LETTER" style={styles.page}>
        <Text style={styles.title}>{nda.title}</Text>
        <Text style={styles.heading}>{nda.introHeading}</Text>
        <Text><Runs runs={nda.intro} /></Text>

        {nda.sections.map((section) => (
          <View key={section.heading} style={styles.section}>
            <Text style={styles.heading} minPresenceAhead={30}>{section.heading}</Text>
            {section.note && <Text style={styles.note}>{section.note}</Text>}
            {section.items.map((item, i) => <Item key={i} item={item} />)}
          </View>
        ))}

        <View wrap={false} style={styles.section}>
          <Text>{nda.agreement}</Text>
          <View style={styles.table}>
            <View style={styles.row}>
              <Text style={[styles.cell, styles.labelCell]} />
              <Text style={[styles.cell, styles.strong]}>Party 1</Text>
              <Text style={[styles.cell, styles.strong]}>Party 2</Text>
            </View>
            {nda.signatureRows.map((row) => (
              <View key={row.label} style={styles.row}>
                <View style={[styles.cell, styles.labelCell]}>
                  <Text style={styles.strong}>{row.label}</Text>
                  {row.note && <Text style={styles.note}>{row.note}</Text>}
                </View>
                {row.values.map((value, i) => <Text key={i} style={styles.cell}>{value}</Text>)}
              </View>
            ))}
          </View>
        </View>

        <Text break style={styles.title}>Standard Terms</Text>
        {nda.clauses.map((clause) => (
          <Text key={clause.number} style={styles.clause}>
            {clause.number}. <Text style={styles.strong}>{clause.heading}.</Text>{" "}
            <Runs runs={clause.body} />
          </Text>
        ))}

        <Text fixed style={styles.attribution}>{nda.attribution}</Text>
        <Text
          fixed
          style={styles.pageNumber}
          render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`}
        />
      </Page>
    </Document>
  );
}

/** Characters the user typed that the PDF font can't draw (they would silently vanish). */
async function findUnsupported(nda: NdaDocument): Promise<string[]> {
  const descriptor = { fontFamily: FAMILY, fontWeight: 400 };
  await Font.load(descriptor);
  const font = Font.getFont(descriptor)?.data;
  if (!font) throw new Error("PDF font failed to load");

  const text = [
    ...nda.sections.flatMap((section) => section.items.flatMap((item) => item.runs)).map((r) => r.text),
    ...nda.signatureRows.flatMap((row) => row.values),
  ].join("");
  return [...new Set(text.replace(/\s/g, ""))].filter(
    (char) => !font.hasGlyphForCodePoint(char.codePointAt(0)!),
  );
}

export async function renderNdaPdf(
  nda: NdaDocument,
): Promise<{ blob: Blob } | { unsupported: string[] }> {
  const unsupported = await findUnsupported(nda);
  if (unsupported.length > 0) return { unsupported };
  return { blob: await pdf(<NdaPdf nda={nda} />).toBlob() };
}
