"use client";

import { useMemo, useState } from "react";
import { STYLES } from "@/lib/brief/options";
import { useBriefData } from "../BriefStoreProvider";
import {
  ChoiceField,
  ColorListField,
  FileDropField,
  InspirationsField,
  Reveal,
  StyleCardsField,
  TextAreaField,
  YesNoField,
} from "../fields";

/** Étape 6 — Identité visuelle et design. */

function Existing() {
  const hasLogo = useBriefData((d) => d.company.has_logo === "yes");
  const logoCount = useBriefData((d) => d.company.logo_files.length);
  // Zone d'envoi seulement si aucun logo n'avait été envoyé (étape 1) en arrivant ici :
  // un logo ajouté sur cette étape reste visible (et supprimable) dans la zone.
  const [logosOnArrival] = useState(logoCount);
  return (
    <>
      {/* Même champ que l'étape 1. */}
      <YesNoField
        path="company.has_logo"
        label="Disposez-vous d'un logo ?"
        hint={
          logosOnArrival > 0
            ? `${logosOnArrival} fichier(s) de logo déjà ajouté(s) à l'étape 1.`
            : undefined
        }
        optional
      />
      <Reveal when={hasLogo && logosOnArrival === 0}>
        <FileDropField
          path="company.logo_files"
          label="Importez votre logo"
          hint="De préférence en haute qualité : SVG, PNG transparent ou PDF."
          category="logo"
          accept="image/*,.pdf,.svg,.ai,.eps"
          optional
        />
      </Reveal>
      <YesNoField path="design.has_brand_guide" label="Avez-vous une charte graphique ?" optional />
      <Reveal path="design.brand_guide_files">
        <FileDropField
          path="design.brand_guide_files"
          label="Importez votre charte graphique"
          category="brand_guide"
          accept="image/*,.pdf,.ai,.eps,.svg"
          optional
        />
      </Reveal>
    </>
  );
}

function Colors() {
  return (
    <>
      <ColorListField
        path="design.brand_colors"
        label="Quelles sont les couleurs de votre entreprise ?"
        optional
      />
      <ColorListField
        path="design.wanted_colors"
        label="Quelles couleurs souhaitez-vous utiliser sur le site ?"
        optional
      />
      <ColorListField
        path="design.avoided_colors"
        label="Quelles couleurs souhaitez-vous éviter ?"
        optional
      />
      <TextAreaField
        path="design.colors_note"
        label="Une remarque sur les couleurs ?"
        placeholder="Ex. Nous ne savons pas, faites-nous des propositions."
        rows={2}
        optional
      />
    </>
  );
}

function Style() {
  const checked = useBriefData((d) => d.design.styles.join(","));
  const options = useMemo(() => {
    const codes = checked.split(",");
    return STYLES.filter((s) => codes.includes(s.code));
  }, [checked]);
  return (
    <>
      <StyleCardsField
        path="design.styles"
        mainPath="design.main_style"
        label="Quels styles vous correspondent ?"
        hint="Plusieurs choix possibles. Si vous en choisissez plusieurs, indiquez ensuite le style principal."
        options={STYLES}
        optional
      />
      <Reveal path="design.main_style">
        <ChoiceField
          path="design.main_style"
          label="Quel est le style principal ?"
          options={options}
          optional
        />
      </Reveal>
    </>
  );
}

function Inspirations() {
  return (
    <>
      <InspirationsField path="design.inspirations" label="Sites web qui vous inspirent" optional />
      <TextAreaField
        path="design.inspiration_likes"
        label="Qu'appréciez-vous dans ces exemples ?"
        rows={2}
        optional
      />
    </>
  );
}

export const designGroups = [Existing, Colors, Style, Inspirations];
