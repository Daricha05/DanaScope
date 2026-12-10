import type { ReactNode } from "react";

/** Deux champs côte à côte à partir de 640 px. */
export function Row({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-1 gap-[18px] sm:grid-cols-2">{children}</div>;
}
