"use client";

import { Check, TriangleAlert } from "lucide-react";
import type { Option } from "@/lib/brief/options";
import { cn } from "@/lib/utils";
import { iconByName } from "../icons";
import { type BaseFieldProps, FieldShell, useField } from "./Field";

type MultiOption = Option & { icon?: string; warn?: string };

export interface MultiFieldProps extends BaseFieldProps {
  options: readonly MultiOption[];
  /** `chips` : puces arrondies ; `cards` : cartes avec icône. */
  variant?: "chips" | "cards";
}

/** Choix multiples (cases à cocher natives restylées). */
export function MultiField({
  path,
  label,
  optional,
  hint,
  className,
  options,
  variant = "chips",
}: MultiFieldProps) {
  const { value, error, setValue, ids } = useField<string[]>(path);
  const selected = value ?? [];
  const toggle = (code: string, on: boolean) =>
    setValue(on ? [...selected, code] : selected.filter((c) => c !== code));
  const count = selected.length;

  return (
    <FieldShell
      {...{ path, ids, label, optional, hint, error, className }}
      as="fieldset"
      aside={
        count > 0 ? `${count} sélectionné${count > 1 ? "s" : ""}` : "Plusieurs choix possibles"
      }
    >
      <div
        id={ids.id}
        className={cn(
          variant === "chips"
            ? "flex flex-wrap gap-2"
            : "grid grid-cols-2 gap-2.5 sm:grid-cols-[repeat(auto-fill,minmax(190px,1fr))]",
        )}
      >
        {options.map((o) => {
          const checked = selected.includes(o.code);
          const Icon = o.icon ? iconByName(o.icon) : null;
          const box = (
            <span
              aria-hidden
              className={cn(
                "grid size-[18px] shrink-0 place-items-center rounded-full border-2",
                checked ? "border-primary bg-primary" : "border-line-strong",
              )}
            >
              {checked ? <Check className="size-3 stroke-3 text-primary-foreground" /> : null}
            </span>
          );
          return (
            <label
              key={o.code}
              className={cn(
                "relative flex cursor-pointer border bg-card text-[15px] text-ink transition-colors",
                "hover:border-primary-line has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring",
                variant === "chips"
                  ? "min-h-11 items-center gap-2.5 rounded-full px-4 py-2"
                  : "min-h-24 flex-col items-start gap-3 rounded-lg p-4 pr-10",
                checked ? "border-primary bg-primary-soft font-medium" : "border-line-strong",
                error && !checked && "border-err",
              )}
            >
              <input
                type="checkbox"
                name={ids.id}
                value={o.code}
                checked={checked}
                onChange={(e) => toggle(o.code, e.target.checked)}
                className="sr-only"
              />
              {variant === "chips" ? box : <span className="absolute top-3 right-3">{box}</span>}
              {variant === "cards" && Icon ? (
                <span
                  aria-hidden
                  className={cn(
                    "grid size-[38px] place-items-center rounded-md",
                    checked ? "bg-primary text-primary-foreground" : "bg-soft text-primary",
                  )}
                >
                  <Icon className="size-5" />
                </span>
              ) : null}
              <span className="leading-snug">{o.label}</span>
              {o.warn ? (
                <span className="inline-flex items-center text-warn">
                  <TriangleAlert className="size-4" aria-hidden />
                  <span className="sr-only">(développement spécifique)</span>
                </span>
              ) : null}
            </label>
          );
        })}
      </div>
    </FieldShell>
  );
}
