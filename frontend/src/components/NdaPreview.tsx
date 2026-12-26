import type { CoverItem, NdaDocument, Run } from "@/lib/nda/types";

function Runs({ runs }: { runs: Run[] }) {
  return runs.map((run, i) => {
    switch (run.kind) {
      case "strong":
        return <strong key={i} className="font-semibold">{run.text}</strong>;
      case "filled":
        return <span key={i} className="whitespace-pre-line text-pen">{run.text}</span>;
      case "blank":
        return <mark key={i} className="bg-highlight px-0.5 text-ink">{run.text}</mark>;
      default:
        return run.text;
    }
  });
}

function Item({ item }: { item: CoverItem }) {
  if (item.checked === undefined) {
    return <p className="mt-1"><Runs runs={item.runs} /></p>;
  }
  return (
    <p className="mt-1 flex gap-2.5">
      <span role="img" aria-label={item.checked ? "Selected:" : "Not selected:"}>
        {item.checked ? "☒" : "☐"}
      </span>
      <span className="min-w-0"><Runs runs={item.runs} /></span>
    </p>
  );
}

export function NdaPreview({ nda }: { nda: NdaDocument }) {
  return (
    <article className="mx-auto max-w-[50rem] bg-white px-5 py-10 font-serif leading-relaxed wrap-anywhere shadow-[0_2px_0_var(--color-rule)] sm:px-16 sm:py-16">
      <h2 className="text-center text-2xl font-semibold">{nda.title}</h2>

      <h3 className="mt-8 font-semibold">{nda.introHeading}</h3>
      <p className="mt-1"><Runs runs={nda.intro} /></p>

      {nda.sections.map((section) => (
        <section key={section.heading} className="mt-6">
          <h3 className="font-semibold">{section.heading}</h3>
          {section.note && <p className="text-sm text-muted">{section.note}</p>}
          {section.items.map((item, i) => <Item key={i} item={item} />)}
        </section>
      ))}

      <p className="mt-8">{nda.agreement}</p>
      <table className="mt-4 w-full table-fixed border-collapse text-left text-[0.95rem]">
        <thead>
          <tr>
            <td className="w-1/4 border border-rule p-2" />
            <th scope="col" className="border border-rule p-2 font-semibold">Party 1</th>
            <th scope="col" className="border border-rule p-2 font-semibold">Party 2</th>
          </tr>
        </thead>
        <tbody>
          {nda.signatureRows.map((row) => (
            <tr key={row.label} className="h-12">
              <th scope="row" className="border border-rule p-2 font-semibold">
                {row.label}
                {row.note && <span className="block text-sm font-normal text-muted">{row.note}</span>}
              </th>
              {row.values.map((value, i) => (
                <td key={i} className="border border-rule p-2 whitespace-pre-line text-pen">{value}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>

      <h2 className="mt-16 text-center text-2xl font-semibold">Standard Terms</h2>
      {nda.clauses.map((clause) => (
        <p key={clause.number} className="mt-4">
          {clause.number}. <strong className="font-semibold">{clause.heading}.</strong>{" "}
          <Runs runs={clause.body} />
        </p>
      ))}

      <p className="mt-10 text-sm text-muted">{nda.attribution}</p>
    </article>
  );
}
