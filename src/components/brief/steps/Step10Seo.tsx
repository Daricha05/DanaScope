"use client";

import { useMemo } from "react";
import { LANGUAGES } from "@/lib/brief/options";
import { useBriefData } from "../BriefStoreProvider";
import {
  ChoiceField,
  MultiField,
  Notice,
  Reveal,
  TagsField,
  TextField,
  YesNoField,
} from "../fields";

/** Étape 10 — Référencement et langues. */

function Languages() {
  const checked = useBriefData((d) => d.seo.languages.join(","));
  const other = useBriefData((d) => d.seo.language_other.trim());
  const several = checked.split(",").filter(Boolean).length >= 2;
  // Langue principale : parmi les langues cochées (« Autres » remplacé par la précision).
  const options = useMemo(() => {
    const codes = checked.split(",");
    return LANGUAGES.filter((l) => codes.includes(l.code)).map((l) =>
      l.code === "other" && other ? { ...l, label: other } : l,
    );
  }, [checked, other]);
  return (
    <>
      <MultiField
        path="seo.languages"
        label="En quelles langues souhaitez-vous présenter votre site ?"
        options={LANGUAGES}
      />
      <Reveal path="seo.language_other">
        <TextField path="seo.language_other" label="Quelles autres langues ?" />
      </Reveal>
      <Reveal path="seo.main_language">
        <ChoiceField
          path="seo.main_language"
          label="Quelle est la langue principale du site ?"
          hint="C'est la langue affichée par défaut à l'ouverture du site."
          options={options}
        />
      </Reveal>
      <Reveal when={several}>
        <Notice>
          Avec plusieurs langues, la fonctionnalité « Multilingue » est automatiquement incluse dans
          vos choix de l&apos;étape 5.
        </Notice>
      </Reveal>
    </>
  );
}

function GoogleVisibility() {
  return (
    <>
      <TagsField
        path="seo.keywords"
        label="Quels mots-clés vos clients utilisent-ils pour vous rechercher ?"
        placeholder="Ex. menuiserie Antananarivo"
        optional
      />
      <TextField
        path="seo.regions"
        label="Dans quelles villes ou régions souhaitez-vous être visible ?"
        optional
      />
      <YesNoField
        path="seo.has_gbp"
        label="Possédez-vous déjà une fiche Google Business Profile ?"
        withUnknown
        optional
      />
      <YesNoField
        path="seo.indexed"
        label="Avez-vous déjà un site référencé sur Google ?"
        withUnknown
        optional
      />
    </>
  );
}

export const seoGroups = [Languages, GoogleVisibility];
