import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/**
 * Style commun des champs de saisie : 16 px minimum (pas de zoom iOS), 44 px de haut,
 * bordure 3:1, état d'erreur piloté par aria-invalid.
 */
export const inputClasses =
  "w-full min-w-0 rounded-md border border-input bg-card px-3.5 text-base text-ink transition-[border-color,box-shadow] outline-none placeholder:text-ink-2/80 hover:border-ink-2 focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/20 focus-visible:outline-none disabled:cursor-not-allowed disabled:bg-soft disabled:opacity-70 aria-invalid:border-err aria-invalid:focus-visible:ring-err/20";

export function Input({ className, type = "text", ...props }: ComponentProps<"input">) {
  return (
    <input
      data-slot="input"
      type={type}
      className={cn(inputClasses, "h-11", className)}
      {...props}
    />
  );
}
