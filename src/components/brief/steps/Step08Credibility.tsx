"use client";

import { BadgeCheck } from "lucide-react";
import { CREDIBILITY } from "@/lib/brief/options";
import { useBriefData } from "../BriefStoreProvider";
import { FileDropField, MultiField, TextAreaField } from "../fields";

/** Étape 8 — Crédibilité et éléments de confiance (aucun champ obligatoire). */

function Elements() {
  return (
    <MultiField
      path="credibility.selected"
      label="Sélectionnez les éléments dont vous disposez"
      options={CREDIBILITY}
      optional
    />
  );
}

/** Un bloc par élément coché : description + justificatif (catégorie = code). */
function Details() {
  const checked = useBriefData((d) => d.credibility.selected.join(","));
  const items = CREDIBILITY.filter((c) => checked.split(",").includes(c.code));
  if (items.length === 0) {
    return (
      <p className="rounded-lg bg-soft px-4 py-3 text-[15px] text-ink-2">
        Sélectionnez des éléments ci-dessus pour les détailler.
      </p>
    );
  }
  return (
    <div className="grid gap-4">
      {items.map((item) => (
        <section
          key={item.code}
          aria-label={item.label}
          className="grid animate-reveal gap-[18px] rounded-lg border border-line bg-soft/50 p-4 sm:p-5"
        >
          <h3 className="flex items-center gap-2 text-[15px] font-semibold">
            <BadgeCheck className="size-4 text-primary" aria-hidden /> {item.label}
          </h3>
          <TextAreaField
            path={`credibility.details.${item.code}.text`}
            label={`Précisions : ${item.label}`}
            placeholder={item.placeholder}
            rows={2}
            optional
          />
          <FileDropField
            path={`credibility.details.${item.code}.files`}
            label="Justificatif"
            category={item.code}
            optional
          />
        </section>
      ))}
    </div>
  );
}

export const credibilityGroups = [Elements, Details];
