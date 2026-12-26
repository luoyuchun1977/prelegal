import { cleanText } from "./cleanText";
import { formatDate, formatYears } from "./fields";
import type { CoverItem, NdaDocument, NdaFields, Party, Run, StandardTerms } from "./types";

function value(text: string, placeholder: string): Run {
  const cleaned = cleanText(text);
  return cleaned ? { text: cleaned, kind: "filled" } : { text: `[${placeholder}]`, kind: "blank" };
}

/** The duration in a checkbox item: a ruled blank when the option isn't chosen. */
function duration(checked: boolean, years: string): Run {
  return checked ? value(formatYears(years), "Number of years") : { text: "____ year(s)" };
}

function mndaTermItems(fields: NdaFields): CoverItem[] {
  const expires = fields.mndaTerm === "years";
  return [
    {
      checked: expires,
      runs: [
        { text: "Expires " },
        duration(expires, fields.mndaTermYears),
        { text: " from Effective Date." },
      ],
    },
    {
      checked: !expires,
      runs: [{ text: "Continues until terminated in accordance with the terms of the MNDA." }],
    },
  ];
}

function confidentialityItems(fields: NdaFields): CoverItem[] {
  const limited = fields.confidentialityTerm === "years";
  return [
    {
      checked: limited,
      runs: [
        duration(limited, fields.confidentialityYears),
        {
          text: " from Effective Date, but in the case of trade secrets until Confidential Information is no longer considered a trade secret under applicable laws.",
        },
      ],
    },
    { checked: !limited, runs: [{ text: "In perpetuity." }] },
  ];
}

/**
 * Fills in the cover page (wording from templates/Mutual-NDA-coverpage.md) and attaches
 * the standard terms. The template cites Standard Terms 1.0; we cite the version that is
 * actually attached.
 */
export function buildDocument(fields: NdaFields, terms: StandardTerms): NdaDocument {
  const { version, clauses } = terms;
  const both = (key: keyof Party): [string, string] => [
    cleanText(fields.parties[0][key]),
    cleanText(fields.parties[1][key]),
  ];

  return {
    title: "Mutual Non-Disclosure Agreement",
    introHeading: "Using this Mutual Non-Disclosure Agreement",
    intro: [
      { text: "This Mutual Non-Disclosure Agreement (the “MNDA”) consists of: (1) this Cover Page (“" },
      { text: "Cover Page", kind: "strong" },
      { text: `”) and (2) the Common Paper Mutual NDA Standard Terms Version ${version} (“` },
      { text: "Standard Terms", kind: "strong" },
      {
        text: `”) identical to those posted at commonpaper.com/standards/mutual-nda/${version}. Any modifications of the Standard Terms should be made on the Cover Page, which will control over conflicts with the Standard Terms.`,
      },
    ],
    sections: [
      {
        heading: "Purpose",
        note: "How Confidential Information may be used",
        items: [{ runs: [value(fields.purpose, "Purpose")] }],
      },
      {
        heading: "Effective Date",
        items: [{ runs: [value(formatDate(fields.effectiveDate), "Effective date")] }],
      },
      { heading: "MNDA Term", note: "The length of this MNDA", items: mndaTermItems(fields) },
      {
        heading: "Term of Confidentiality",
        note: "How long Confidential Information is protected",
        items: confidentialityItems(fields),
      },
      {
        heading: "Governing Law & Jurisdiction",
        items: [
          { runs: [{ text: "Governing Law: " }, value(fields.governingLaw, "State")] },
          {
            runs: [
              { text: "Jurisdiction: " },
              value(fields.jurisdiction, "City or county and state"),
            ],
          },
        ],
      },
      {
        heading: "MNDA Modifications",
        items: [
          { runs: [cleanText(fields.modifications) ? value(fields.modifications, "") : { text: "None." }] },
        ],
      },
    ],
    agreement:
      "By signing this Cover Page, each party agrees to enter into this MNDA as of the Effective Date.",
    signatureRows: [
      { label: "Signature", values: ["", ""] },
      { label: "Print Name", values: both("name") },
      { label: "Title", values: both("title") },
      { label: "Company", values: both("company") },
      {
        label: "Notice Address",
        note: "Use either email or postal address",
        values: both("noticeAddress"),
      },
      { label: "Date", values: ["", ""] },
    ],
    clauses,
    attribution: `Common Paper Mutual Non-Disclosure Agreement (Version ${version}), completed with the parties’ details. Free to use under CC BY 4.0 (creativecommons.org/licenses/by/4.0).`,
  };
}
