"use client";

import type { OpeningHours } from "@/lib/brief/types";
import { inputClasses } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { type BaseFieldProps, FieldShell, useField } from "./Field";

/**
 * Horaires d'ouverture : 7 lignes (lundi → dimanche), case ouvert/fermé et deux heures.
 * Les jours fermés sont sur fond --soft.
 */
export function HoursField({ path, label, optional = true, hint, className }: BaseFieldProps) {
  const { value, error, setValue, ids } = useField<OpeningHours[]>(path);
  const hours = value ?? [];
  const update = (index: number, patch: Partial<OpeningHours>) =>
    setValue(hours.map((h, i) => (i === index ? { ...h, ...patch } : h)));
  const firstOpen = hours.find((h) => h.open);

  return (
    <FieldShell {...{ path, ids, label, optional, hint, error, className }} as="fieldset">
      <div id={ids.id} className="overflow-hidden rounded-lg border border-line">
        {hours.map((h, i) => (
          <div
            key={h.day}
            className={cn(
              "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 px-3 py-2 sm:grid-cols-[140px_minmax(0,1fr)]",
              i > 0 && "border-t border-line",
              !h.open && "bg-soft",
            )}
          >
            <label className="flex min-h-11 cursor-pointer items-center gap-2.5 font-medium">
              <input
                type="checkbox"
                checked={h.open}
                onChange={(e) => update(i, { open: e.target.checked })}
                className="size-5 cursor-pointer accent-primary"
              />
              {h.day}
            </label>
            {h.open ? (
              <div className="col-span-2 flex items-center gap-2 sm:col-span-1">
                <input
                  type="time"
                  aria-label={`${h.day} : ouverture`}
                  value={h.from}
                  onChange={(e) => update(i, { from: e.target.value || h.from })}
                  className={cn(inputClasses, "h-11 w-full max-w-36")}
                />
                <span aria-hidden className="text-ink-2">
                  –
                </span>
                <input
                  type="time"
                  aria-label={`${h.day} : fermeture`}
                  value={h.to}
                  onChange={(e) => update(i, { to: e.target.value || h.to })}
                  className={cn(inputClasses, "h-11 w-full max-w-36")}
                />
              </div>
            ) : (
              <span className="justify-self-end text-sm text-ink-2 sm:justify-self-start">
                Fermé
              </span>
            )}
          </div>
        ))}
      </div>
      {firstOpen ? (
        <Button
          variant="link"
          className="min-h-11 justify-self-start text-left text-sm whitespace-normal"
          onClick={() =>
            setValue(
              hours.map((h) => (h.open ? { ...h, from: firstOpen.from, to: firstOpen.to } : h)),
            )
          }
        >
          Appliquer les horaires du premier jour ouvert à tous les jours ouverts
        </Button>
      ) : null}
    </FieldShell>
  );
}
