"use client";

import {
  CalendarDays,
  Download,
  FileText,
  Images,
  type LucideIcon,
  Package,
  UserRound,
} from "lucide-react";
import type { ReactNode } from "react";
import { BOOKING_METHODS, CATALOGUE_CTA, FEATURES, PAGES } from "@/lib/brief/options";
import { useBriefData } from "../BriefStoreProvider";
import {
  ChoiceField,
  MultiField,
  Notice,
  Reveal,
  TextAreaField,
  TextField,
  YesNoField,
} from "../fields";
import { Row } from "./Row";

/** Étape 5 — Pages et fonctionnalités souhaitées. */

/** Fonctionnalités qui ont un sous-bloc de précisions. */
const DETAILED = ["catalogue", "booking", "quote", "gallery", "downloads", "client_area"] as const;

const labelOf = (code: string) => FEATURES.find((f) => f.code === code)?.label ?? code;

function SitePages() {
  return (
    <>
      <MultiField path="pages.selected" label="Quelles pages souhaitez-vous ?" options={PAGES} />
      <Reveal path="pages.other">
        <TextField path="pages.other" label="Quelles autres pages ?" />
      </Reveal>
    </>
  );
}

/** Encadré « Développement spécifique possible » : options `warn` cochées, avec leur texte. */
function SpecificDevelopmentNotice() {
  const checked = useBriefData((d) => d.features.selected.join(","));
  const codes = checked.split(",");
  const warned = FEATURES.filter((f) => "warn" in f && codes.includes(f.code));
  return (
    <Reveal when={warned.length > 0}>
      <Notice tone="warn" title="Développement spécifique possible">
        <ul className="grid list-disc gap-1 pl-5">
          {warned.map((f) => (
            <li key={f.code}>
              <b className="font-semibold">{f.label}</b> : {"warn" in f ? f.warn : null}
            </li>
          ))}
        </ul>
      </Notice>
    </Reveal>
  );
}

function Features() {
  return (
    <>
      <MultiField
        path="features.selected"
        label="Quelles fonctionnalités souhaitez-vous ?"
        options={FEATURES}
        optional
      />
      <SpecificDevelopmentNotice />
      <Reveal path="features.other">
        <TextField path="features.other" label="Quelle autre fonctionnalité ?" />
      </Reveal>
      {/* Même champ que l'étape 9 : affiché ici seulement si le bouton WhatsApp est coché. */}
      <Reveal path="contact.whatsapp" step="pages">
        <TextField
          path="contact.whatsapp"
          label="Numéro WhatsApp à utiliser"
          placeholder="+261 34 00 000 00"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
        />
      </Reveal>
    </>
  );
}

function SubBlock({
  path,
  icon: Icon,
  code,
  children,
}: {
  path: string;
  icon: LucideIcon;
  code: string;
  children: ReactNode;
}) {
  return (
    <Reveal path={path}>
      <section
        aria-label={labelOf(code)}
        className="grid gap-[18px] rounded-lg border border-line bg-soft/50 p-4 sm:p-5"
      >
        <h3 className="flex items-center gap-2 text-[15px] font-semibold">
          <Icon className="size-4 text-primary" aria-hidden /> {labelOf(code)}
        </h3>
        {children}
      </section>
    </Reveal>
  );
}

function FeatureDetails() {
  const any = useBriefData((d) => DETAILED.some((c) => d.features.selected.includes(c)));
  if (!any) {
    return (
      <p className="rounded-lg bg-soft px-4 py-3 text-[15px] text-ink-2">
        Aucune précision nécessaire pour les fonctionnalités choisies.
      </p>
    );
  }
  return (
    <div className="grid gap-4">
      <SubBlock path="features.catalogue" icon={Package} code="catalogue">
        <Row>
          <TextField
            path="features.catalogue.product_count"
            label="Combien de produits environ ?"
            placeholder="Ex. 40"
            inputMode="numeric"
            optional
          />
          <TextField
            path="features.catalogue.categories"
            label="Quelles catégories ?"
            placeholder="Ex. Huiles, savons, épices"
            optional
          />
        </Row>
        <YesNoField
          path="features.catalogue.show_prices"
          label="Afficher les prix dans le catalogue ?"
          optional
        />
        <ChoiceField
          path="features.catalogue.cta"
          label="Que peut faire le visiteur sur une fiche produit ?"
          options={CATALOGUE_CTA}
          optional
        />
      </SubBlock>

      <SubBlock path="features.booking" icon={CalendarDays} code="booking">
        <ChoiceField
          path="features.booking.method"
          label="Comment souhaitez-vous gérer les rendez-vous ?"
          options={BOOKING_METHODS}
          variant="rows"
        />
        <TextAreaField
          path="features.booking.services"
          label="Pour quels types de rendez-vous ?"
          placeholder="Ex. Consultation (30 min), visite de chantier (1 h)"
          rows={2}
          optional
        />
        <TextAreaField
          path="features.booking.availability"
          label="Disponibilités habituelles"
          placeholder="Ex. Du lundi au vendredi, 9 h – 16 h"
          rows={2}
          optional
        />
      </SubBlock>

      <SubBlock path="features.quote" icon={FileText} code="quote">
        <TextAreaField
          path="features.quote.info_needed"
          label="Quelles informations demander au client pour établir un devis ?"
          placeholder="Ex. Type de travaux, surface, adresse du chantier, délai souhaité"
          rows={2}
          optional
        />
      </SubBlock>

      <SubBlock path="features.gallery" icon={Images} code="gallery">
        <TextField
          path="features.gallery.photo_count"
          label="Combien de photos environ ?"
          placeholder="Ex. 30"
          inputMode="numeric"
          optional
        />
      </SubBlock>

      <SubBlock path="features.documents" icon={Download} code="downloads">
        <TextAreaField
          path="features.documents.list"
          label="Quels documents rendre téléchargeables ?"
          placeholder="Ex. Catalogue, fiches techniques, conditions générales"
          rows={2}
          optional
        />
      </SubBlock>

      <SubBlock path="features.client_area" icon={UserRound} code="client_area">
        <TextAreaField
          path="features.client_area.needs"
          label="Que doivent pouvoir faire vos clients dans leur espace ?"
          placeholder="Ex. Consulter leurs factures, suivre une commande"
          rows={2}
          optional
        />
      </SubBlock>
    </div>
  );
}

export const pagesGroups = [SitePages, Features, FeatureDetails];
