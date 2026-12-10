"use client";

import { useMemo } from "react";
import { DOC_TYPES, HAS_TEXTS, WRITERS } from "@/lib/brief/options";
import { useBriefData } from "../BriefStoreProvider";
import { ChoiceField, FileDropField, MultiField, TextAreaField } from "../fields";

/** Étape 7 — Contenus et documents disponibles. */

function Texts() {
  return (
    <>
      <ChoiceField
        path="contents.has_texts"
        label="Disposez-vous déjà des textes de présentation ?"
        options={HAS_TEXTS}
        optional
      />
      <ChoiceField
        path="contents.writer"
        label="Qui rédigera les textes du site ?"
        options={WRITERS}
        variant="rows"
      />
    </>
  );
}

function Documents() {
  // « Type de document » : les types cochés, ou tous si aucun ne l'est.
  const checked = useBriefData((d) => d.contents.available_docs.join(","));
  const categories = useMemo(() => {
    const codes = checked.split(",");
    const picked = DOC_TYPES.filter((t) => codes.includes(t.code));
    return picked.length > 0 ? picked : DOC_TYPES;
  }, [checked]);
  return (
    <>
      <MultiField
        path="contents.available_docs"
        label="Quels documents pouvez-vous fournir ?"
        options={DOC_TYPES}
        optional
      />
      <FileDropField
        path="contents.files"
        label="Importez vos documents"
        category="other"
        categories={categories}
        showQuota
        optional
      />
      <TextAreaField
        path="contents.notes"
        label="Remarques sur vos contenus"
        placeholder="Ex. Les photos des produits seront prises la semaine prochaine."
        rows={2}
        optional
      />
    </>
  );
}

export const contentsGroups = [Texts, Documents];
