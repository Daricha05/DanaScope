"use client";

import { X } from "lucide-react";
import { useState } from "react";
import { LIMITS } from "@/lib/brief/schema";
import { inputClasses } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { type BaseFieldProps, controlProps, FieldShell, useField } from "./Field";

export interface TagsFieldProps extends BaseFieldProps {
  placeholder?: string;
  max?: number;
}

/**
 * Mots-clés : validés par Entrée ou virgule, retour arrière (champ vide) pour supprimer
 * le dernier. Les doublons sont ignorés.
 */
export function TagsField({
  path,
  label,
  optional,
  hint,
  className,
  placeholder = "Tapez puis Entrée",
  max = LIMITS.keywords,
}: TagsFieldProps) {
  const { value, error, setValue, ids } = useField<string[]>(path);
  const tags = value ?? [];
  const [draft, setDraft] = useState("");
  const full = tags.length >= max;

  const commit = (raw: string) => {
    const additions = raw
      .split(",")
      .map((t) => t.trim().slice(0, LIMITS.text))
      .filter(Boolean);
    const next = [...tags];
    for (const tag of additions) {
      if (next.length >= max) break;
      if (!next.some((t) => t.toLowerCase() === tag.toLowerCase())) next.push(tag);
    }
    if (next.length !== tags.length) setValue(next);
    setDraft("");
  };

  return (
    <FieldShell {...{ path, ids, label, optional, hint, error, className }}>
      <div
        className={cn(
          inputClasses,
          "flex min-h-11 flex-wrap items-center gap-1.5 px-2 py-1.5 focus-within:border-primary focus-within:ring-3 focus-within:ring-primary/20",
          error && "border-err",
        )}
      >
        {tags.map((tag, i) => (
          <span
            key={tag}
            className="inline-flex items-center gap-1 rounded-full bg-primary-soft py-1 pr-1 pl-3 text-sm font-medium text-ink"
          >
            {tag}
            <button
              type="button"
              aria-label={`Retirer « ${tag} »`}
              onClick={() => setValue(tags.filter((_, j) => j !== i))}
              className="grid size-7 cursor-pointer place-items-center rounded-full text-ink-2 hover:bg-primary-line hover:text-ink"
            >
              <X className="size-3.5" aria-hidden />
            </button>
          </span>
        ))}
        <input
          {...controlProps(ids, { error, hint, optional })}
          name={path}
          value={draft}
          disabled={full}
          placeholder={full ? `${max} mots-clés maximum` : placeholder}
          enterKeyHint="done"
          onChange={(e) => {
            const next = e.target.value;
            if (next.includes(",")) commit(next);
            else setDraft(next);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              commit(draft);
            } else if (e.key === "Backspace" && draft === "" && tags.length > 0) {
              setValue(tags.slice(0, -1));
            }
          }}
          onBlur={() => commit(draft)}
          className="h-8 min-w-32 flex-1 bg-transparent px-1.5 text-base outline-none placeholder:text-ink-2/80 disabled:cursor-not-allowed"
        />
      </div>
    </FieldShell>
  );
}
