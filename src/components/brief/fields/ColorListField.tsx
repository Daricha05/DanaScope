"use client";

import { Plus, Trash2 } from "lucide-react";
import { LIMITS } from "@/lib/brief/schema";
import type { Color } from "@/lib/brief/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { type BaseFieldProps, FieldShell, useField } from "./Field";

/**
 * Liste de couleurs (6 maximum) : carré de 40 px qui ouvre le sélecteur natif, nom,
 * code hexadécimal, suppression.
 */
export function ColorListField({ path, label, optional, hint, className }: BaseFieldProps) {
  const { value, error, setValue, ids } = useField<Color[]>(path);
  const colors = value ?? [];
  const update = (index: number, patch: Partial<Color>) =>
    setValue(colors.map((c, i) => (i === index ? { ...c, ...patch } : c)));

  return (
    <FieldShell {...{ path, ids, label, optional, hint, error, className }} as="fieldset">
      <ul className="grid gap-2" id={ids.id}>
        {colors.map((color, i) => (
          <li key={i} className="flex items-center gap-2.5">
            <label className="relative size-11 shrink-0 cursor-pointer overflow-hidden rounded-md border border-line-strong has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring">
              <span className="sr-only">Couleur {i + 1}</span>
              <span className="absolute inset-1 rounded-[6px]" style={{ background: color.hex }} />
              <input
                type="color"
                value={color.hex.toLowerCase()}
                onChange={(e) => update(i, { hex: e.target.value.toUpperCase() })}
                className="absolute inset-0 size-full cursor-pointer opacity-0"
              />
            </label>
            <Input
              aria-label={`Nom de la couleur ${i + 1}`}
              placeholder="Nom (facultatif)"
              maxLength={LIMITS.text}
              value={color.name}
              onChange={(e) => update(i, { name: e.target.value })}
              className="flex-1"
            />
            <code className="hidden w-20 text-sm text-ink-2 sm:block">
              {color.hex.toUpperCase()}
            </code>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Supprimer la couleur ${i + 1}`}
              onClick={() => setValue(colors.filter((_, j) => j !== i))}
            >
              <Trash2 />
            </Button>
          </li>
        ))}
      </ul>
      {colors.length < LIMITS.colors ? (
        <Button
          variant="ghost"
          size="sm"
          className="justify-self-start"
          onClick={() => setValue([...colors, { hex: "#7C3AED", name: "" }])}
        >
          <Plus /> Ajouter une couleur
        </Button>
      ) : (
        <p className="text-sm text-ink-2">{LIMITS.colors} couleurs maximum.</p>
      )}
    </FieldShell>
  );
}
