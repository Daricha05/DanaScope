"use client";

import { HIGHLIGHT } from "@/lib/brief/options";
import { useBriefData } from "../BriefStoreProvider";
import { CheckboxField, ChoiceField, HoursField, Reveal, TextField } from "../fields";
import { Row } from "./Row";

/** Étape 9 — Coordonnées et moyens de contact. */

function PhonesAndEmail() {
  // Même champ que l'étape 5 : obligatoire si le bouton WhatsApp est coché.
  const whatsappRequired = useBriefData((d) => d.features.selected.includes("whatsapp"));
  return (
    <>
      <Row>
        <TextField
          path="contact.phone_main"
          label="Téléphone principal"
          placeholder="+261 20 22 000 00"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          optional
        />
        <TextField
          path="contact.phone_secondary"
          label="Téléphone secondaire"
          type="tel"
          inputMode="tel"
          optional
        />
      </Row>
      <Row>
        <TextField
          path="contact.whatsapp"
          label="WhatsApp"
          placeholder="+261 34 00 000 00"
          type="tel"
          inputMode="tel"
          optional={!whatsappRequired}
        />
        <TextField
          path="contact.email"
          label="Email professionnel"
          placeholder="contact@entreprise.mg"
          type="email"
          inputMode="email"
          autoComplete="email"
          optional
        />
      </Row>
    </>
  );
}

function AddressAndHours() {
  return (
    <>
      <CheckboxField
        path="contact.address_same_as_hq"
        label="L'adresse à afficher est celle du siège (adresse, ville, pays)"
      />
      <Reveal path="contact.address">
        <TextField path="contact.address" label="Adresse physique à afficher" optional />
      </Reveal>
      <HoursField path="contact.hours" label="Horaires d'ouverture" optional />
      <TextField
        path="contact.hours_note"
        label="Précision sur les horaires"
        placeholder="Ex. Fermé les jours fériés, sur rendez-vous le samedi"
        optional
      />
    </>
  );
}

const SOCIALS = [
  { key: "facebook", label: "Facebook", placeholder: "facebook.com/…" },
  { key: "instagram", label: "Instagram", placeholder: "instagram.com/…" },
  { key: "linkedin", label: "LinkedIn", placeholder: "linkedin.com/company/…" },
  { key: "tiktok", label: "TikTok", placeholder: "tiktok.com/@…" },
  { key: "youtube", label: "YouTube", placeholder: "youtube.com/@…" },
] as const;

function Socials() {
  return (
    <div className="grid grid-cols-1 gap-[18px] sm:grid-cols-2">
      {SOCIALS.map((s) => (
        <TextField
          key={s.key}
          path={`contact.socials.${s.key}`}
          label={s.label}
          placeholder={s.placeholder}
          inputMode="url"
          optional
        />
      ))}
      <TextField path="contact.socials.other" label="Autres réseaux sociaux" optional />
    </div>
  );
}

function Highlight() {
  return (
    <ChoiceField
      path="contact.highlight"
      label="Quel moyen de contact souhaitez-vous mettre en avant sur votre site ?"
      options={HIGHLIGHT}
    />
  );
}

export const contactGroups = [PhonesAndEmail, AddressAndHours, Socials, Highlight];
