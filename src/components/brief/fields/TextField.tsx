"use client";

import type { HTMLInputTypeAttribute } from "react";
import { LIMITS } from "@/lib/brief/schema";
import { Input } from "@/components/ui/input";
import { type BaseFieldProps, controlProps, FieldShell, useField } from "./Field";

export interface TextFieldProps extends BaseFieldProps {
  placeholder?: string;
  type?: HTMLInputTypeAttribute;
  inputMode?: "text" | "numeric" | "tel" | "email" | "url" | "search";
  autoComplete?: string;
  maxLength?: number;
}

export function TextField({
  path,
  label,
  optional,
  hint,
  className,
  placeholder,
  type = "text",
  inputMode,
  autoComplete,
  maxLength = LIMITS.text,
}: TextFieldProps) {
  const { value, error, setValue, ids } = useField<string>(path);
  return (
    <FieldShell {...{ path, ids, label, optional, hint, error, className }}>
      <Input
        {...controlProps(ids, { error, hint, optional })}
        name={path}
        type={type}
        inputMode={inputMode}
        autoComplete={autoComplete}
        placeholder={placeholder}
        maxLength={maxLength}
        value={value ?? ""}
        onChange={(e) => setValue(e.target.value)}
      />
    </FieldShell>
  );
}
