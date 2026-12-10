"use client";

import { Plus, Trash2 } from "lucide-react";
import { LIMITS } from "@/lib/brief/schema";
import type { Inspiration } from "@/lib/brief/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { type BaseFieldProps, FieldShell, useField } from "./Field";
import { newId } from "./ids";

/** Sites d'inspiration : lignes { lien, ce que vous aimez }, 6 maximum. */
export function InspirationsField({
  path,
  label,
  optional = true,
  hint,
  className,
}: BaseFieldProps) {
  const { value, error, setValue, ids } = useField<Inspiration[]>(path);
  const rows = value ?? [];
  const update = (index: number, patch: Partial<Inspiration>) =>
    setValue(rows.map((r, i) => (i === index ? { ...r, ...patch } : r)));

  return (
    <FieldShell {...{ path, ids, label, optional, hint, error, className }} as="fieldset">
      <ul id={ids.id} className="grid gap-3">
        {rows.map((row, i) => (
          <li key={row.id} className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
            <Input
              type="url"
              inputMode="url"
              aria-label={`Lien ${i + 1}`}
              placeholder="https://exemple.com"
              maxLength={LIMITS.text}
              value={row.url}
              aria-invalid={error && error.includes(`« ${row.url} »`) ? true : undefined}
              onChange={(e) => update(i, { url: e.target.value })}
            />
            <div className="flex gap-2">
              <Input
                aria-label={`Ce que vous aimez dans le lien ${i + 1}`}
                placeholder="Ce que vous aimez (couleurs, photos, menu…)"
                maxLength={LIMITS.text}
                value={row.note}
                onChange={(e) => update(i, { note: e.target.value })}
                className="flex-1"
              />
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Supprimer le lien ${i + 1}`}
                onClick={() => setValue(rows.filter((_, j) => j !== i))}
                className="sm:hidden"
              >
                <Trash2 />
              </Button>
            </div>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Supprimer le lien ${i + 1}`}
              onClick={() => setValue(rows.filter((_, j) => j !== i))}
              className="hidden sm:inline-flex"
            >
              <Trash2 />
            </Button>
          </li>
        ))}
      </ul>
      {rows.length < LIMITS.inspirations ? (
        <Button
          variant="ghost"
          size="sm"
          className="justify-self-start"
          onClick={() => setValue([...rows, { id: newId("insp"), url: "", note: "" }])}
        >
          <Plus /> Ajouter un lien
        </Button>
      ) : (
        <p className="text-sm text-ink-2">{LIMITS.inspirations} liens maximum.</p>
      )}
    </FieldShell>
  );
}
