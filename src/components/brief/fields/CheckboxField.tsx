"use client";

import { Check } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { FieldError, useField } from "./Field";

export interface CheckboxFieldProps {
  path: string;
  /** Texte de la case (peut être long : confirmation finale). */
  label: ReactNode;
  /** La case doit être cochée (astérisque). */
  required?: boolean;
  className?: string;
}

/** Case à cocher seule, liée à un booléen (ex. contact.address_same_as_hq). */
export function CheckboxField({ path, label, required, className }: CheckboxFieldProps) {
  const { value, error, setValue, ids } = useField<boolean>(path);
  return (
    <div data-path={path} className={cn("grid gap-1.5", className)}>
      <label
        htmlFor={ids.id}
        className="flex min-h-11 cursor-pointer items-start gap-3 py-2 text-[15px] text-ink"
      >
        <span className="relative mt-0.5 grid size-5 shrink-0 place-items-center">
          <input
            id={ids.id}
            name={path}
            type="checkbox"
            checked={!!value}
            onChange={(e) => setValue(e.target.checked)}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? ids.error : undefined}
            aria-required={required || undefined}
            className="peer size-5 cursor-pointer appearance-none rounded-[5px] border border-line-strong bg-card checked:border-primary checked:bg-primary disabled:cursor-not-allowed disabled:opacity-60 aria-invalid:border-err"
          />
          <Check
            className="pointer-events-none absolute size-3.5 stroke-3 text-primary-foreground opacity-0 peer-checked:opacity-100"
            aria-hidden
          />
        </span>
        <span>
          {label}
          {required ? (
            <span aria-hidden className="ml-1 text-primary">
              *
            </span>
          ) : null}
        </span>
      </label>
      <FieldError id={ids.error} error={error} />
    </div>
  );
}
