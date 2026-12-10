import type { Metadata } from "next";
import { BriefPause } from "@/components/brief/BriefPause";

export const metadata: Metadata = { title: "Progression enregistrée" };

/** « Quitter et reprendre plus tard » : progression et envoi du lien par email. */
export default function PausePage() {
  return <BriefPause />;
}
