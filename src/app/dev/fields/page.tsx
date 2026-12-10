import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DEMO_STATES, type DemoState } from "./demo-data";
import { FieldsGallery } from "./FieldsGallery";

export const metadata: Metadata = {
  title: "Champs — démonstration",
  robots: { index: false, follow: false },
};

/** Galerie des composants de champ : accessible uniquement en développement. */
export default async function DevFieldsPage({
  searchParams,
}: {
  searchParams: Promise<{ state?: string }>;
}) {
  if (process.env.NODE_ENV !== "development") notFound();
  const { state } = await searchParams;
  const current: DemoState = DEMO_STATES.some((s) => s.key === state)
    ? (state as DemoState)
    : "empty";
  return <FieldsGallery state={current} />;
}
