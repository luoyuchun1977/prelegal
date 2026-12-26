/**
 * Tidies text the user typed or pasted, so the preview and PDF show the same thing.
 * The PDF font has no glyph for tabs, unusual spaces or invisible formatting marks.
 */
export function cleanText(text: string): string {
  return text
    .normalize("NFC")
    .replace(/\r\n?|[\u2028\u2029]/g, "\n")
    .replace(/[\p{Cf}\u{fe00}-\u{fe0f}]/gu, "") // Invisible: direction marks, joiners, soft hyphens.
    .replace(/[^\S\n]/g, " ")
    .replace(/[^\P{Cc}\n]/gu, "") // Remaining control characters.
    .replace(/\u2011/g, "-") // Non-breaking hyphen.
    .trim();
}
