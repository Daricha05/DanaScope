"use client";

import { PRICE_DISPLAY } from "@/lib/brief/options";
import { ChoiceField, ItemsEditor, Reveal, TextAreaField, YesNoField } from "../fields";

/** Étape 2 — Activité et produits/services. */

function YourActivity() {
  return (
    <>
      <TextAreaField
        path="business.main_activity"
        label="Décrivez votre activité principale"
        rows={4}
      />
      <TextAreaField
        path="business.products"
        label="Quels produits proposez-vous ?"
        placeholder="Listez-les simplement, un par ligne si vous le souhaitez."
        optional
      />
      <TextAreaField path="business.services" label="Quels services proposez-vous ?" optional />
      <TextAreaField
        path="business.key_offers"
        label="Quels sont vos produits ou services les plus importants ?"
        hint="Ceux qui rapportent le plus ou que vous voulez développer."
        optional
      />
    </>
  );
}

function Differentiators() {
  return (
    <>
      <TextAreaField
        path="business.differentiators"
        label="Qu'est-ce qui différencie votre entreprise de vos concurrents ?"
        placeholder="Qualité, délais, prix, savoir-faire, garantie, service après-vente…"
        optional
      />
      <YesNoField path="business.has_prices" label="Avez-vous des tarifs à afficher ?" optional />
      <Reveal path="business.price_display">
        <ChoiceField
          path="business.price_display"
          label="Comment souhaitez-vous afficher vos prix ?"
          options={PRICE_DISPLAY}
          optional
        />
      </Reveal>
    </>
  );
}

function DetailedList() {
  return <ItemsEditor />;
}

export const businessGroups = [YourActivity, Differentiators, DetailedList];
