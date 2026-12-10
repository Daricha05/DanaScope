"use client";

import { SECTORS, ZONES } from "@/lib/brief/options";
import { useBriefData } from "../BriefStoreProvider";
import {
  ChoiceField,
  FileDropField,
  Notice,
  Reveal,
  SelectField,
  TextAreaField,
  TextField,
  YesNoField,
} from "../fields";
import { Row } from "./Row";

/** Étape 1 — Identité de l'entreprise (QUESTIONNAIRE.md). Un composant par partie. */

function YourCompany() {
  return (
    <>
      <Row>
        <TextField
          path="company.legal_name"
          label="Nom officiel de l'entreprise"
          placeholder="Ex. SARL Tanà Bois"
          autoComplete="organization"
          optional
        />
        <TextField
          path="company.brand_name"
          label="Nom commercial ou nom de marque"
          placeholder="Ex. Tanà Bois"
          optional
        />
      </Row>
      <Row>
        <SelectField path="company.sector" label="Secteur d'activité" options={SECTORS} />
        <TextField
          path="company.founded_year"
          label="Année de création"
          placeholder="Ex. 2015"
          inputMode="numeric"
          maxLength={4}
          optional
        />
      </Row>
      <Reveal path="company.sector_other">
        <TextField path="company.sector_other" label="Précisez votre secteur" />
      </Reveal>
      <TextAreaField
        path="company.short_description"
        label="Description courte de l'entreprise"
        hint="En une ou deux phrases : ce que vous faites, pour qui."
        placeholder="Ex. Menuiserie artisanale qui fabrique des meubles sur mesure en bois de palissandre pour les particuliers et les hôtels."
      />
    </>
  );
}

function Location() {
  return (
    <>
      <TextField
        path="company.address"
        label="Adresse du siège social"
        placeholder="Lot, rue, quartier"
        autoComplete="street-address"
        optional
      />
      <Row>
        <TextField
          path="company.city"
          label="Ville"
          placeholder="Ex. Antananarivo"
          autoComplete="address-level2"
        />
        <TextField path="company.country" label="Pays" autoComplete="country-name" />
      </Row>
      <ChoiceField path="company.activity_zone" label="Zone d'activité" options={ZONES} optional />
    </>
  );
}

function SiteAndLogo() {
  const noLogo = useBriefData((d) => d.company.has_logo === "no");
  return (
    <>
      <YesNoField path="company.has_website" label="Avez-vous déjà un site web ?" optional />
      <Reveal path="company.website_url">
        <TextField
          path="company.website_url"
          label="Adresse du site existant"
          placeholder="https://www.votre-site.mg"
          inputMode="url"
          autoComplete="url"
          optional
        />
      </Reveal>
      <YesNoField path="company.has_logo" label="Disposez-vous d'un logo ?" optional />
      <Reveal path="company.logo_files">
        <FileDropField
          path="company.logo_files"
          label="Importez votre logo"
          hint="De préférence en haute qualité : SVG, PNG transparent ou PDF."
          category="logo"
          accept="image/*,.pdf,.svg,.ai,.eps"
          optional
        />
      </Reveal>
      <Reveal when={noLogo}>
        <Notice>
          Nous pourrons vous proposer la création d&apos;un logo ou d&apos;un logotype simple.
        </Notice>
      </Reveal>
    </>
  );
}

export const companyGroups = [YourCompany, Location, SiteAndLogo];
