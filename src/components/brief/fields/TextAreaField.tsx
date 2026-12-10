"use client";

import { LIMITS } from "@/lib/brief/schema";
import { Textarea } from "@/components/ui/textarea";
import { type BaseFieldProps, controlProps, FieldShell, useField } from "./Field";

export interface TextAreaFieldProps extends BaseFieldProps {
  placeholder?: string;
  rows?: number;
  maxLength?: number;
}

/** Zone de texte avec compteur de caractères (QUESTIONNAIRE.md §Conventions). */
export function TextAreaField({
  path,
  label,
  optional,
  hint,
  className,
  placeholder,
  rows = 3,
  maxLength = LIMITS.textarea,
}: TextAreaFieldProps) {
  const { value, error, setValue, ids } = useField<string>(path);
  const length = (value ?? "").length;
  return (
    <FieldShell
      {...{ path, ids, label, optional, hint, error, className }}
      aside={
        length > 0
          ? `${length.toLocaleString("fr-FR")} / ${maxLength.toLocaleString("fr-FR")}`
          : null
      }
    >
      <Textarea
        {...controlProps(ids, { error, hint, optional })}
        name={path}
        rows={rows}
        placeholder={placeholder}
        maxLength={maxLength}
        value={value ?? ""}
        onChange={(e) => setValue(e.target.value)}
      />
    </FieldShell>
  );
}
