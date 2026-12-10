"use client";

import type { ReactNode } from "react";
import type { Option } from "@/lib/brief/options";
import { cn } from "@/lib/utils";
import { type BaseFieldProps, FieldShell, useField } from "./Field";

export interface ChoiceFieldProps extends BaseFieldProps {
  options: readonly Option[];
  /** `pills` : pastilles en ligne ; `rows` : lignes pleine largeur. */
  variant?: "pills" | "rows";
  /** Affiché quand `options` est vide (ex. priorité sans objectif coché). */
  empty?: ReactNode;
}

/**
 * Choix unique (boutons radio natifs restylés : flèches du clavier, lecteurs d'écran).
 * Un choix facultatif se désélectionne en cliquant à nouveau sur l'option active.
 */
export function ChoiceField({
  path,
  label,
  optional,
  hint,
  className,
  options,
  variant = "pills",
  empty,
}: ChoiceFieldProps) {
  const { value, error, setValue, ids } = useField<string>(path);

  return (
    <FieldShell {...{ path, ids, label, optional, hint, error, className }} as="fieldset">
      {options.length === 0 && empty ? (
        <p className="rounded-lg bg-soft px-4 py-3 text-[15px] text-ink-2">{empty}</p>
      ) : (
        <div
          id={ids.id}
          className={cn(variant === "pills" ? "flex flex-wrap gap-2" : "grid gap-2")}
        >
          {options.map((o) => {
            const checked = value === o.code;
            return (
              <label
                key={o.code}
                className={cn(
                  "flex min-h-11 cursor-pointer items-center gap-2.5 border bg-card text-[15px] text-ink transition-colors",
                  "hover:border-primary-line has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring",
                  variant === "pills" ? "rounded-full px-4 py-2" : "rounded-lg px-4 py-3",
                  checked ? "border-primary bg-primary-soft font-medium" : "border-line-strong",
                  error && !checked && "border-err",
                )}
              >
                <input
                  type="radio"
                  name={ids.id}
                  value={o.code}
                  checked={checked}
                  onChange={() => setValue(o.code)}
                  onClick={() => {
                    if (checked && optional) setValue("");
                  }}
                  className="sr-only"
                />
                <span
                  aria-hidden
                  className={cn(
                    "grid size-[18px] shrink-0 place-items-center rounded-full border-2",
                    checked ? "border-primary" : "border-line-strong",
                  )}
                >
                  <span className={cn("size-2 rounded-full", checked && "bg-primary")} />
                </span>
                {o.label}
              </label>
            );
          })}
        </div>
      )}
    </FieldShell>
  );
}
