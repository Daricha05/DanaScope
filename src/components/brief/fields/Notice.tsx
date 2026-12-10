import { Info, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Encadré d'information (violet clair) ou d'avertissement (ambre). */
export function Notice({
  tone = "info",
  title,
  children,
  className,
}: {
  tone?: "info" | "warn";
  title?: string;
  children: ReactNode;
  className?: string;
}) {
  const Icon = tone === "warn" ? TriangleAlert : Info;
  return (
    <div
      role="note"
      className={cn(
        "flex gap-3 rounded-lg px-4 py-3 text-[15px] text-ink",
        tone === "warn" ? "bg-warn-soft" : "bg-primary-soft",
        className,
      )}
    >
      <Icon
        className={cn(
          "mt-0.5 size-[18px] shrink-0",
          tone === "warn" ? "text-warn" : "text-primary",
        )}
        aria-hidden
      />
      <div className="grid gap-1">
        {title ? <p className="font-semibold">{title}</p> : null}
        <div>{children}</div>
      </div>
    </div>
  );
}
