import type { ReactNode } from "react";
import { MAX_DATE, MIN_DATE } from "@/lib/nda/fields";
import type { NdaFields, Party } from "@/lib/nda/types";

const INPUT =
  "w-full rounded border border-rule bg-white px-3 py-2 text-ink placeholder:text-muted/70 hover:border-muted";

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="font-medium">{label}</span>
      {hint && <span className="block text-sm text-muted">{hint}</span>}
      <span className="mt-1 block">{children}</span>
    </label>
  );
}

function Group({ legend, children }: { legend: string; children: ReactNode }) {
  return (
    <fieldset className="mt-9">
      <legend className="text-lg font-bold">{legend}</legend>
      <div className="mt-3 space-y-5">{children}</div>
    </fieldset>
  );
}

interface TermChoiceProps<T extends string> {
  legend: string;
  hint: string;
  name: string;
  value: T | "years";
  years: string;
  yearsLabel: string;
  alternative: { value: T; label: string };
  onValue: (value: T | "years") => void;
  onYears: (years: string) => void;
}

/** A choice between a number of years and one open-ended alternative. */
function TermChoice<T extends string>(props: TermChoiceProps<T>) {
  const { legend, hint, name, value, years, yearsLabel, alternative, onValue, onYears } = props;
  return (
    <fieldset>
      <legend className="font-medium">{legend}</legend>
      <p className="text-sm text-muted">{hint}</p>
      <div className="mt-1 flex min-h-11 items-center gap-2">
        <label className="flex items-center gap-2">
          <input
            type="radio"
            name={name}
            className="size-4 accent-pen"
            checked={value === "years"}
            onChange={() => onValue("years")}
          />
          {yearsLabel}
        </label>
        <input
          type="number"
          min={1}
          max={999}
          step={1}
          aria-label={`${legend} in years`}
          className={`${INPUT} max-w-20 disabled:opacity-50`}
          disabled={value !== "years"}
          value={years}
          onChange={(e) => onYears(e.target.value)}
        />
        year(s)
      </div>
      <label className="flex min-h-9 items-center gap-2">
        <input
          type="radio"
          name={name}
          className="size-4 accent-pen"
          checked={value === alternative.value}
          onChange={() => onValue(alternative.value)}
        />
        {alternative.label}
      </label>
    </fieldset>
  );
}

function PartyGroup({
  legend,
  party,
  onChange,
}: {
  legend: string;
  party: Party;
  onChange: (change: Partial<Party>) => void;
}) {
  return (
    <Group legend={legend}>
      <Field label="Company">
        <input
          className={INPUT}
          value={party.company}
          onChange={(e) => onChange({ company: e.target.value })}
        />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Signer name">
          <input
            className={INPUT}
            value={party.name}
            onChange={(e) => onChange({ name: e.target.value })}
          />
        </Field>
        <Field label="Title">
          <input
            className={INPUT}
            value={party.title}
            onChange={(e) => onChange({ title: e.target.value })}
          />
        </Field>
      </div>
      <Field label="Notice address" hint="Email or postal address for formal notices">
        <textarea
          rows={2}
          className={INPUT}
          value={party.noticeAddress}
          onChange={(e) => onChange({ noticeAddress: e.target.value })}
        />
      </Field>
    </Group>
  );
}

interface NdaFormProps {
  fields: NdaFields;
  onChange: (change: Partial<NdaFields>) => void;
}

export function NdaForm({ fields, onChange }: NdaFormProps) {
  const [party1, party2] = fields.parties;

  return (
    <form onSubmit={(e) => e.preventDefault()}>
      <Group legend="The agreement">
        <Field label="Purpose" hint="How confidential information may be used">
          <textarea
            rows={3}
            className={INPUT}
            value={fields.purpose}
            onChange={(e) => onChange({ purpose: e.target.value })}
          />
        </Field>
        <Field label="Effective date">
          <input
            type="date"
            min={MIN_DATE}
            max={MAX_DATE}
            className={INPUT}
            value={fields.effectiveDate}
            onChange={(e) => onChange({ effectiveDate: e.target.value })}
          />
        </Field>
        <TermChoice
          legend="MNDA term"
          hint="The length of this agreement"
          name="mndaTerm"
          value={fields.mndaTerm}
          years={fields.mndaTermYears}
          yearsLabel="Expires after"
          alternative={{ value: "until-terminated", label: "Continues until terminated" }}
          onValue={(mndaTerm) => onChange({ mndaTerm })}
          onYears={(mndaTermYears) => onChange({ mndaTermYears })}
        />
        <TermChoice
          legend="Term of confidentiality"
          hint="How long confidential information is protected"
          name="confidentialityTerm"
          value={fields.confidentialityTerm}
          years={fields.confidentialityYears}
          yearsLabel="Protected for"
          alternative={{ value: "perpetuity", label: "In perpetuity" }}
          onValue={(confidentialityTerm) => onChange({ confidentialityTerm })}
          onYears={(confidentialityYears) => onChange({ confidentialityYears })}
        />
      </Group>

      <PartyGroup
        legend="Party 1"
        party={party1}
        onChange={(change) => onChange({ parties: [{ ...party1, ...change }, party2] })}
      />
      <PartyGroup
        legend="Party 2"
        party={party2}
        onChange={(change) => onChange({ parties: [party1, { ...party2, ...change }] })}
      />

      <Group legend="Legal details">
        <Field label="Governing law" hint="The US state whose laws apply">
          <input
            className={INPUT}
            placeholder="Delaware"
            value={fields.governingLaw}
            onChange={(e) => onChange({ governingLaw: e.target.value })}
          />
        </Field>
        <Field label="Jurisdiction" hint="City or county and state whose courts hear disputes">
          <input
            className={INPUT}
            placeholder="New Castle, DE"
            value={fields.jurisdiction}
            onChange={(e) => onChange({ jurisdiction: e.target.value })}
          />
        </Field>
        <Field label="Modifications (optional)" hint="Any changes to the standard terms">
          <textarea
            rows={3}
            className={INPUT}
            value={fields.modifications}
            onChange={(e) => onChange({ modifications: e.target.value })}
          />
        </Field>
      </Group>
    </form>
  );
}
