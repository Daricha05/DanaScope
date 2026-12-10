"use client";

import { TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useBriefError, useBriefSet, useBriefValue } from "../BriefStoreProvider";

/** Identifiants DOM d'un champ, dérivés de son chemin. */
export function fieldIds(path: string) {
  const id = `f-${path.replace(/[^\w-]/g, "-")}`;
  return { id, hint: `${id}-hint`, error: `${id}-error` };
}

export type FieldIds = ReturnType<typeof fieldIds>;

/** Props communes à tous les champs. */
export interface BaseFieldProps {
  path: string;
  label: string;
  /** Champ facultatif : badge « Facultatif » au lieu de l'astérisque. */
  optional?: boolean;
  hint?: string;
  className?: string;
}

/** Valeur, erreur et setter d'un champ lié au store. */
export function useField<T>(path: string) {
  const value = useBriefValue<T>(path);
  const error = useBriefError(path);
  const set = useBriefSet();
  return { value, error, setValue: (next: T) => set(path, next), ids: fieldIds(path) };
}

/** Attributs ARIA d'un contrôle de saisie. */
export function controlProps(
  ids: FieldIds,
  { error, hint, optional }: { error?: string; hint?: string; optional?: boolean },
) {
  const describedBy = [hint && ids.hint, error && ids.error].filter(Boolean).join(" ");
  return {
    id: ids.id,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": describedBy || undefined,
    "aria-required": optional ? undefined : true,
  } as const;
}

export function OptionalBadge() {
  return (
    <span className="rounded-full bg-soft px-2 py-0.5 text-[13px] font-medium text-ink-2">
      Facultatif
    </span>
  );
}

function LabelText({ label, optional }: { label: string; optional?: boolean }) {
  return (
    <>
      <span>{label}</span>
      {optional ? (
        <OptionalBadge />
      ) : (
        <>
          <span aria-hidden className="text-primary">
            *
          </span>
          <span className="sr-only">(obligatoire)</span>
        </>
      )}
    </>
  );
}

export function FieldError({ id, error }: { id: string; error?: string }) {
  if (!error) return null;
  return (
    <p id={id} className="flex items-start gap-1.5 text-sm font-medium text-err">
      <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
      <span>{error}</span>
    </p>
  );
}

interface FieldShellProps extends Omit<BaseFieldProps, "path"> {
  path: string;
  ids: FieldIds;
  error?: string;
  /**
   * `label` : un seul contrôle, relié par htmlFor. `fieldset` : groupe de contrôles
   * (choix, cases) annoncé par sa légende.
   */
  as?: "label" | "fieldset";
  /** Élément affiché à droite du libellé (compteur…). */
  aside?: ReactNode;
  children: ReactNode;
}

/**
 * Habillage commun d'un champ (DESIGN_SYSTEM.md §6) : libellé + astérisque violet ou
 * badge « Facultatif », aide, contrôle, erreur avec icône triangle.
 * `data-path` sert au défilement vers la première erreur.
 */
export function FieldShell({
  path,
  ids,
  label,
  optional,
  hint,
  error,
  as = "label",
  aside,
  className,
  children,
}: FieldShellProps) {
  const headClass =
    "flex w-full flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-[15px] font-semibold text-ink";
  const labelText = (
    <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
      <LabelText label={label} optional={optional} />
    </span>
  );
  const asideEl = aside ? (
    <span aria-hidden className="text-[13px] font-normal text-ink-2">
      {aside}
    </span>
  ) : null;
  const rest = (
    <div className="mt-1.5 grid grid-cols-1 gap-1.5">
      {hint ? (
        <p id={ids.hint} className="text-sm text-ink-2">
          {hint}
        </p>
      ) : null}
      {children}
      <FieldError id={ids.error} error={error} />
    </div>
  );

  if (as === "fieldset") {
    // La légende doit être le premier enfant du fieldset pour nommer le groupe.
    return (
      <fieldset
        data-path={path}
        aria-describedby={
          [hint && ids.hint, error && ids.error].filter(Boolean).join(" ") || undefined
        }
        className={cn("min-w-0", className)}
      >
        <legend className={cn(headClass, "p-0")}>
          {labelText}
          {asideEl}
        </legend>
        {rest}
      </fieldset>
    );
  }

  return (
    <div data-path={path} className={cn("min-w-0", className)}>
      <div className={headClass}>
        <label htmlFor={ids.id}>{labelText}</label>
        {asideEl}
      </div>
      {rest}
    </div>
  );
}
