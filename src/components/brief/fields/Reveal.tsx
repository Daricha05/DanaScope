"use client";

import type { ReactNode } from "react";
import { visible } from "@/lib/brief/conditions";
import type { StepKey } from "@/lib/brief/types";
import { useBriefData } from "../BriefStoreProvider";

type RevealProps = { children: ReactNode; className?: string } & (
  | {
      /** Affiche le contenu si le champ `path` est visible (règle de conditions.ts). */
      path: string;
      step?: StepKey;
      when?: never;
    }
  | {
      /** Condition explicite (contenus non liés à un champ, ex. une note). */
      when: boolean;
      path?: never;
      step?: never;
    }
);

/**
 * Apparition d'un contenu conditionnel : fondu + translation de 8 px, 300 ms
 * (désactivé avec prefers-reduced-motion). Un contenu masqué n'est pas rendu.
 */
export function Reveal(props: RevealProps) {
  const shownByRule = useBriefData((data) =>
    props.path === undefined ? true : visible(props.path, data, props.step),
  );
  const shown = props.path === undefined ? props.when : shownByRule;
  if (!shown) return null;
  return <div className={props.className ?? "animate-reveal"}>{props.children}</div>;
}
