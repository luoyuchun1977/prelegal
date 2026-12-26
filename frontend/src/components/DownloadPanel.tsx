"use client";

import { useState } from "react";
import { findMissing, pdfFilename } from "@/lib/nda/fields";
import type { NdaDocument, NdaFields } from "@/lib/nda/types";

function saveFile(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  // Give the browser time to start reading the blob before releasing it.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** Includes the code point, because some characters are invisible or look like others. */
function describeCharacter(char: string): string {
  const code = char.codePointAt(0)!.toString(16).toUpperCase().padStart(4, "0");
  return `${char} (U+${code})`;
}

export function DownloadPanel({ fields, nda }: { fields: NdaFields; nda: NdaDocument }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const missing = findMissing(fields);

  async function download() {
    setBusy(true);
    setError("");
    try {
      // Loaded on demand: the PDF library is much larger than the rest of the page.
      const { renderNdaPdf } = await import("@/lib/nda/renderPdf");
      const result = await renderNdaPdf(nda);
      if ("unsupported" in result) {
        const characters = result.unsupported.map(describeCharacter).join(", ");
        setError(
          `The PDF font doesn’t include these characters: ${characters}. Replace them and download again.`,
        );
      } else {
        saveFile(result.blob, pdfFilename(fields));
      }
    } catch (cause) {
      console.error(cause);
      setError("The PDF couldn’t be created. Check your connection and download again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="sticky bottom-0 border-t border-rule bg-panel px-5 py-4 sm:px-8">
      {missing.length > 0 && (
        <details className="mb-3 text-sm">
          <summary className="cursor-pointer">
            <span className="bg-highlight px-1">
              {missing.length} {missing.length === 1 ? "detail" : "details"} still blank
            </span>
          </summary>
          <p className="mt-2 text-muted">{missing.join(", ")}</p>
        </details>
      )}
      <button
        type="button"
        onClick={download}
        disabled={busy}
        className="w-full rounded bg-pen px-4 py-3 font-semibold text-white hover:bg-pen-dark disabled:opacity-60"
      >
        {busy ? "Creating PDF…" : "Download PDF"}
      </button>
      <p role="alert" className="text-sm text-alert not-empty:mt-2">{error}</p>
    </div>
  );
}
