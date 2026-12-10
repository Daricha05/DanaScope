"use client";

import { CUSTOMER_KIND, SEGMENTS } from "@/lib/brief/options";
import { ChoiceField, MultiField, Reveal, TextAreaField, TextField } from "../fields";

/** Étape 3 — Vos clients cibles. */

function WhoAreThey() {
  return (
    <>
      <ChoiceField
        path="target_audience.customer_kind"
        label="Vos clients sont-ils des particuliers, des entreprises ou les deux ?"
        options={CUSTOMER_KIND}
      />
      <MultiField path="target_audience.segments" label="Types de clients" options={SEGMENTS} />
      <Reveal path="target_audience.segments_other">
        <TextField
          path="target_audience.segments_other"
          label="Précisez les autres types de clients"
        />
      </Reveal>
    </>
  );
}

function YourTarget() {
  return (
    <>
      <TextAreaField
        path="target_audience.who"
        label="Qui sont vos clients aujourd'hui ?"
        placeholder="Ex. Hôtels de catégorie moyenne, familles de la classe moyenne…"
        optional
      />
      <TextAreaField
        path="target_audience.target"
        label="À qui souhaitez-vous vous adresser avec ce site ?"
        optional
      />
      <TextAreaField
        path="target_audience.ideal_profile"
        label="Quel est le profil de votre client idéal ?"
        optional
      />
    </>
  );
}

function WhereAndWhy() {
  return (
    <>
      <TextField
        path="target_audience.regions"
        label="Dans quelles régions se trouvent vos clients ?"
        placeholder="Ex. Analamanga, Vakinankaratra, La Réunion"
        optional
      />
      <TextAreaField
        path="target_audience.needs"
        label="Quels sont leurs principaux besoins ?"
        optional
      />
    </>
  );
}

export const audienceGroups = [WhoAreThey, YourTarget, WhereAndWhy];
