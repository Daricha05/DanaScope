import type { Metadata } from "next";
import { BriefPause } from "@/components/brief/BriefPause";

export const metadata: Metadata = { title: "Progression enregistrée" };

/** « Quitter et reprendre plus tard ». L'envoi du lien par email arrive en M5. */
export default function PausePage() {
  return <BriefPause />;
}
