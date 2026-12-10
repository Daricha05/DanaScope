"use client";

import { MANAGEMENT } from "@/lib/brief/options";
import { useBriefData } from "../BriefStoreProvider";
import { ChoiceField, Reveal, TextField, YesNoField } from "../fields";

/** Étape 11 — Domaine, hébergement et gestion future. */

function DomainAndHosting() {
  return (
    <>
      <YesNoField
        path="technical.has_domain"
        label="Possédez-vous déjà un nom de domaine ?"
        withUnknown
        optional
      />
      <Reveal path="technical.domain">
        <TextField path="technical.domain" label="Lequel ?" placeholder="votre-entreprise.mg" />
      </Reveal>
      <YesNoField
        path="technical.has_hosting"
        label="Possédez-vous un hébergement web ?"
        withUnknown
        optional
      />
      <Reveal path="technical.hosting_provider">
        <TextField
          path="technical.hosting_provider"
          label="Chez quel hébergeur ?"
          placeholder="Ex. OVH, o2switch, Hostinger…"
          optional
        />
      </Reveal>
    </>
  );
}

function ExistingAndEmails() {
  const currentSite = useBriefData((d) => d.company.website_url.trim());
  return (
    <>
      <YesNoField
        path="technical.replace_site"
        label="Avez-vous un site existant à remplacer ?"
        optional
      />
      <Reveal path="technical.replace_url">
        <TextField
          path="technical.replace_url"
          label="Adresse du site à remplacer"
          placeholder={currentSite || "https://…"}
          inputMode="url"
          optional
        />
      </Reveal>
      <YesNoField
        path="technical.wants_email"
        label="Souhaitez-vous une adresse email professionnelle ?"
        withUnknown
        optional
      />
      <Reveal path="technical.email_count">
        <TextField
          path="technical.email_count"
          label="Combien d'adresses ?"
          placeholder="Ex. 3 (contact, direction, commercial)"
          optional
        />
      </Reveal>
    </>
  );
}

function AfterLaunch() {
  return (
    <ChoiceField
      path="technical.management"
      label="Comment souhaitez-vous gérer le site après sa mise en ligne ?"
      options={MANAGEMENT}
      variant="rows"
      optional
    />
  );
}

export const technicalGroups = [DomainAndHosting, ExistingAndEmails, AfterLaunch];
