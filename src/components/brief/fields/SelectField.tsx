"use client";

import { ChevronDown } from "lucide-react";
import type { Option } from "@/lib/brief/options";
import { inputClasses } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { type BaseFieldProps, controlProps, FieldShell, useField } from "./Field";

export interface SelectFieldProps extends BaseFieldProps {
  options: readonly Option[];
  placeholder?: string;
}

/**
 * Liste déroulante native : légère, accessible, et adaptée aux sélecteurs natifs
 * des téléphones.
 */
export function SelectField({
  path,
  label,
  optional,
  hint,
  className,
  options,
  placeholder = "Choisissez…",
}: SelectFieldProps) {
  const { value, error, setValue, ids } = useField<string>(path);
  return (
    <FieldShell {...{ path, ids, label, optional, hint, error, className }}>
      <div className="relative">
        <select
          {...controlProps(ids, { error, hint, optional })}
          name={path}
          value={value ?? ""}
          onChange={(e) => setValue(e.target.value)}
          className={cn(
            inputClasses,
            "h-11 cursor-pointer appearance-none pr-10",
            !value && "text-ink-2",
          )}
        >
          <option value="">{placeholder}</option>
          {options.map((o) => (
            <option key={o.code} value={o.code} className="text-ink">
              {o.label}
            </option>
          ))}
        </select>
        <ChevronDown
          className="pointer-events-none absolute top-1/2 right-3 size-[18px] -translate-y-1/2 text-ink-2"
          aria-hidden
        />
      </div>
    </FieldShell>
  );
}
