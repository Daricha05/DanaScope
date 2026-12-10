"use client";

import { Check } from "lucide-react";
import type { StyleOption } from "@/lib/brief/options";
import { cn } from "@/lib/utils";
import { useBriefValue } from "../BriefStoreProvider";
import { type BaseFieldProps, FieldShell, useField } from "./Field";

export interface StyleCardsFieldProps extends BaseFieldProps {
  options: readonly StyleOption[];
  /** Chemin du style principal : badge « Principal » sur sa carte (2 styles ou plus). */
  mainPath: string;
}

const FONTS = { sans: "var(--font-sans)", serif: "ui-serif, Georgia, 'Times New Roman', serif" };

/**
 * Cartes de style (DESIGN_SYSTEM.md §6, StyleCard) : aperçu de 96 px (bandeau, « Aa »
 * dans la police du style, 3 pastilles, faux bouton), titre et description. Choix multiple
 * (cases à cocher natives restylées).
 */
export function StyleCardsField({
  path,
  label,
  optional,
  hint,
  className,
  options,
  mainPath,
}: StyleCardsFieldProps) {
  const { value, error, setValue, ids } = useField<string[]>(path);
  const main = useBriefValue<string>(mainPath);
  const selected = value ?? [];
  const toggle = (code: string, on: boolean) =>
    setValue(on ? [...selected, code] : selected.filter((c) => c !== code));

  return (
    <FieldShell {...{ path, ids, label, optional, hint, error, className }} as="fieldset">
      <div id={ids.id} className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-3">
        {options.map((o) => {
          const checked = selected.includes(o.code);
          const isMain = checked && main === o.code && selected.length > 1;
          const [c0, c1, c2] = o.colors;
          return (
            <label
              key={o.code}
              className={cn(
                "relative grid cursor-pointer overflow-hidden rounded-lg border bg-card text-left transition-colors",
                "hover:border-primary-line has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring",
                checked ? "border-primary ring-1 ring-primary" : "border-line-strong",
              )}
            >
              <input
                type="checkbox"
                name={path}
                value={o.code}
                checked={checked}
                onChange={(e) => toggle(o.code, e.target.checked)}
                className="sr-only"
              />
              <span
                aria-hidden
                className="relative block h-24 border-b border-line"
                style={{ background: c1 }}
              >
                <span className="absolute inset-x-0 top-0 h-5" style={{ background: c0 }} />
                <span
                  className="absolute top-8 left-3 text-[26px] leading-none font-bold"
                  style={{ fontFamily: FONTS[o.font], color: c0 === "#FFFFFF" ? c2 : c0 }}
                >
                  Aa
                </span>
                <span className="absolute bottom-3 left-3 flex gap-1">
                  {o.colors.map((c) => (
                    <i
                      key={c}
                      className="size-3 rounded-full border border-black/10"
                      style={{ background: c }}
                    />
                  ))}
                </span>
                <span
                  className="absolute right-3 bottom-3 h-4 w-12 rounded-full"
                  style={{ background: c2 }}
                />
              </span>
              <span className="grid gap-0.5 p-3 pr-9">
                <strong className="text-[15px] font-semibold text-ink">{o.label}</strong>
                <small className="text-[13px] text-ink-2">{o.description}</small>
              </span>
              <span
                aria-hidden
                className={cn(
                  "absolute right-2.5 bottom-3 grid size-5 place-items-center rounded-full border-2",
                  checked
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-line-strong bg-card",
                )}
              >
                {checked ? <Check className="size-3" strokeWidth={3} /> : null}
              </span>
              {isMain ? (
                <span className="absolute top-7 right-2.5 rounded-full bg-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground">
                  Principal
                </span>
              ) : null}
            </label>
          );
        })}
      </div>
    </FieldShell>
  );
}
