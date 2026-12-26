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
import type { CoverItem, NdaDocument, Run, SignatureRow } from "./types";

const FAMILY = "Source Serif 4";
const FONT_SIZE = 10.5;
const LINE_HEIGHT = 1.4;
const PAGE_MARGIN = 68;
const LABEL_WIDTH = 112;
const CELL_PADDING = 5;
const ROW_HEIGHT = 32;

/** Narrowest text widths, in points, that a word has to fit in. */
const BODY_WIDTH = 612 - 2 * PAGE_MARGIN - 20;
const CELL_WIDTH = (612 - 2 * PAGE_MARGIN - LABEL_WIDTH) / 2 - 2 * CELL_PADDING - 2;

/** Blocks estimated to be taller than this (just under a page) are allowed to split. */
const MAX_UNSPLIT_HEIGHT = 600;

function registerFonts(directory: string) {
  if (Font.getRegisteredFontFamilies().includes(FAMILY)) return;
  Font.register({
    family: FAMILY,
    fonts: [
      { src: `${directory}/SourceSerif4-Regular.ttf`, fontWeight: 400 },
      { src: `${directory}/SourceSerif4-SemiBold.ttf`, fontWeight: 600 },
    ],
  });
}

function loadedFont() {
  const font = Font.getFont({ fontFamily: FAMILY, fontWeight: 400 })?.data;
  if (!font) throw new Error("PDF font failed to load");
  return font;
}

/**
 * Never hyphenates legal text. A word too wide for its line (a URL or email) may break
 * anywhere, but without a hyphen, which would change what it says.
 */
function breakWordsWiderThan(maxWidth: number) {
  return (word: string) => {
    const font = loadedFont();
    const width = (font.layout(word).advanceWidth / font.unitsPerEm) * FONT_SIZE;
    return width > maxWidth ? [...word].map((string) => ({ string, hyphen: null })) : [word];
  };
}

const breakInBody = breakWordsWiderThan(BODY_WIDTH);
const breakInCell = breakWordsWiderThan(CELL_WIDTH);

/** Upper estimate of a signature row's height, assuming the widest letters. */
function estimateRowHeight(row: SignatureRow): number {
  const charsPerLine = Math.floor(CELL_WIDTH / FONT_SIZE);
  const lines = row.values.map((value) =>
    value
      .split("\n")
      .reduce((total, line) => total + Math.max(1, Math.ceil(line.length / charsPerLine)), 0),
  );
  return Math.max(ROW_HEIGHT, Math.max(...lines) * FONT_SIZE * LINE_HEIGHT + 2 * CELL_PADDING);
}

const styles = StyleSheet.create({
  page: {
    fontFamily: FAMILY,
    fontSize: FONT_SIZE,
    lineHeight: LINE_HEIGHT,
    paddingTop: 60,
    paddingBottom: 72,
    paddingHorizontal: PAGE_MARGIN,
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
  row: { flexDirection: "row", minHeight: ROW_HEIGHT },
  cell: {
    flex: 1,
    padding: CELL_PADDING,
    borderRightWidth: 0.75,
    borderBottomWidth: 0.75,
    borderColor: "#555",
  },
  labelCell: { flex: 0, flexBasis: LABEL_WIDTH },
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
  const signatureHeight = nda.signatureRows.reduce((sum, row) => sum + estimateRowHeight(row), 0);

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

        <View wrap={signatureHeight > MAX_UNSPLIT_HEIGHT} style={styles.section}>
          <Text>{nda.agreement}</Text>
          <View style={styles.table}>
            <View style={styles.row}>
              <Text style={[styles.cell, styles.labelCell]} />
              <Text style={[styles.cell, styles.strong]}>Party 1</Text>
              <Text style={[styles.cell, styles.strong]}>Party 2</Text>
            </View>
            {nda.signatureRows.map((row) => (
              <View
                key={row.label}
                wrap={estimateRowHeight(row) > MAX_UNSPLIT_HEIGHT}
                style={styles.row}
              >
                <View style={[styles.cell, styles.labelCell]}>
                  <Text style={styles.strong}>{row.label}</Text>
                  {row.note && <Text style={styles.note}>{row.note}</Text>}
                </View>
                {row.values.map((value, i) => (
                  <View key={i} style={styles.cell}>
                    <Text hyphenationCallback={breakInCell}>{value}</Text>
                  </View>
                ))}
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
function findUnsupported(nda: NdaDocument): string[] {
  const font = loadedFont();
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
  fontDirectory = "/fonts",
): Promise<{ blob: Blob } | { unsupported: string[] }> {
  registerFonts(fontDirectory);
  await Font.load({ fontFamily: FAMILY, fontWeight: 400 });
  Font.registerHyphenationCallback(breakInBody);

  const unsupported = findUnsupported(nda);
  if (unsupported.length > 0) return { unsupported };
  return { blob: await pdf(<NdaPdf nda={nda} />).toBlob() };
}
