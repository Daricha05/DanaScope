"use client";

import { useMemo } from "react";
import { GOALS } from "@/lib/brief/options";
import { useBriefData } from "../BriefStoreProvider";
import { ChoiceField, MultiField, Reveal, TextField } from "../fields";

/** Étape 4 — Objectifs du site web. */

function Goals() {
  return (
    <>
      <MultiField
        path="objectives.goals"
        label="Sélectionnez vos objectifs"
        options={GOALS}
        variant="cards"
      />
      <Reveal path="objectives.goal_other">
        <TextField path="objectives.goal_other" label="Précisez votre autre objectif" />
      </Reveal>
    </>
  );
}

/**
 * Priorité : uniquement les objectifs cochés ; le libellé de « Autre » est remplacé par
 * la précision saisie (QUESTIONNAIRE.md, étape 4).
 */
function Priority() {
  const checked = useBriefData((d) => d.objectives.goals.join(","));
  const other = useBriefData((d) => d.objectives.goal_other.trim());
  const options = useMemo(() => {
    const codes = checked.split(",");
    return GOALS.filter((g) => codes.includes(g.code)).map((g) =>
      g.code === "other" && other ? { ...g, label: other } : g,
    );
  }, [checked, other]);
  return (
    <ChoiceField
      path="objectives.priority"
      label="Quelle est votre priorité principale ?"
      hint="Une seule réponse : elle guidera la structure de la page d'accueil."
      variant="rows"
      options={options}
      empty="Choisissez d'abord un ou plusieurs objectifs ci-dessus."
    />
  );
}

export const objectivesGroups = [Goals, Priority];
