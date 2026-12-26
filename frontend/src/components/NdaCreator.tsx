"use client";

import { useState, useSyncExternalStore } from "react";
import { buildDocument } from "@/lib/nda/buildDocument";
import { DEFAULT_FIELDS, toIsoDate } from "@/lib/nda/fields";
import type { NdaFields, StandardTerms } from "@/lib/nda/types";
import { DownloadPanel } from "./DownloadPanel";
import { NdaForm } from "./NdaForm";
import { NdaPreview } from "./NdaPreview";

const subscribeToNothing = () => () => {};

/** Today's date in the browser; empty in the static HTML, which was built on another day. */
function useToday(): string {
  return useSyncExternalStore(
    subscribeToNothing,
    () => toIsoDate(new Date()),
    () => "",
  );
}

export function NdaCreator({ terms }: { terms: StandardTerms }) {
  const today = useToday();
  const [edits, setEdits] = useState<Partial<NdaFields>>({});
  const fields: NdaFields = { ...DEFAULT_FIELDS, effectiveDate: today, ...edits };
  const nda = buildDocument(fields, terms);

  return (
    <div className="lg:grid lg:h-dvh lg:grid-cols-[minmax(24rem,30rem)_1fr]">
      <div className="flex flex-col bg-panel lg:min-h-0 lg:border-r lg:border-rule">
        <main className="px-5 py-8 sm:px-8 lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
          <h1 className="text-2xl font-bold tracking-tight">Create a Mutual NDA</h1>
          <p className="mt-2 text-muted">
            Fill in the details and the agreement updates as you type. What you enter stays in this
            browser tab.
          </p>
          <NdaForm
            fields={fields}
            onChange={(change) => setEdits((current) => ({ ...current, ...change }))}
          />
        </main>
        <DownloadPanel fields={fields} nda={nda} />
      </div>
      <section
        aria-label="Agreement preview"
        tabIndex={0}
        className="px-3 py-6 sm:px-8 sm:py-10 lg:min-h-0 lg:overflow-y-auto"
      >
        <NdaPreview nda={nda} />
      </section>
    </div>
  );
}
