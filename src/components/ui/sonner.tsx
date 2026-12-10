"use client";

import { CircleAlert, CircleCheck } from "lucide-react";
import { Toaster as Sonner } from "sonner";

/**
 * Toasts (DESIGN_SYSTEM.md §6) : en bas au centre, 3 au maximum, 3,2 s ;
 * succès sur fond foncé avec icône verte, erreur sur fond rouge.
 * `offset` remonte les toasts au-dessus du pied fixe sur mobile.
 */
export function Toaster({ mobileOffset = 16 }: { mobileOffset?: number }) {
  return (
    <Sonner
      position="bottom-center"
      visibleToasts={3}
      duration={3200}
      mobileOffset={mobileOffset}
      icons={{
        success: <CircleCheck className="size-[18px] text-emerald-400" aria-hidden />,
        error: <CircleAlert className="size-[18px]" aria-hidden />,
      }}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast:
            "flex w-full items-center gap-2.5 rounded-md bg-secondary px-4 py-3 text-[15px] text-secondary-foreground shadow-card sm:w-auto",
          error: "bg-err! text-white!",
        },
      }}
    />
  );
}
