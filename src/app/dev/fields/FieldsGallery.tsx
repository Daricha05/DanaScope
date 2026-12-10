"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { toast } from "sonner";
import { visible } from "@/lib/brief/conditions";
import { emptyBriefData } from "@/lib/brief/defaults";
import { DOC_TYPES, FEATURES, GOALS, SECTORS, WRITERS, ZONES } from "@/lib/brief/options";
import { cn } from "@/lib/utils";
import { BriefStoreProvider, useBriefData } from "@/components/brief/BriefStoreProvider";
import {
  CheckboxField,
  ChoiceField,
  ColorListField,
  FileDropField,
  HoursField,
  InspirationsField,
  ItemsEditor,
  MultiField,
  Notice,
  Reveal,
  SelectField,
  TagsField,
  TextAreaField,
  TextField,
  YesNoField,
} from "@/components/brief/fields";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Toaster } from "@/components/ui/sonner";
import { DEMO_FILES, DEMO_STATES, type DemoState, demoErrors, filledData } from "./demo-data";

function initFor(state: DemoState) {
  if (state === "empty") return { data: emptyBriefData() };
  if (state === "errors") return demoErrors();
  return { data: filledData(), files: DEMO_FILES };
}

export function FieldsGallery({ state }: { state: DemoState }) {
  return (
    <main className="mx-auto grid max-w-[860px] grid-cols-1 gap-6 px-4 py-8 sm:px-6">
      <header className="grid gap-3">
        <h1 className="text-[clamp(22px,2.4vw,28px)] font-bold tracking-tight text-balance">
          Composants de champ
        </h1>
        <p className="text-ink-2">
          Page de développement : chaque champ dans ses états, et les révélations conditionnelles.
        </p>
        <nav aria-label="État affiché" className="flex flex-wrap gap-2">
          {DEMO_STATES.map((s) => (
            <Link
              key={s.key}
              href={`?state=${s.key}`}
              aria-current={s.key === state ? "page" : undefined}
              className={cn(
                "inline-flex h-10 items-center rounded-full border px-4 text-sm font-semibold",
                s.key === state
                  ? "border-primary bg-primary-soft text-ink"
                  : "border-line-strong bg-card text-ink hover:bg-soft",
              )}
            >
              {s.label}
            </Link>
          ))}
        </nav>
      </header>

      <BriefStoreProvider key={state} {...initFor(state)}>
        <fieldset disabled={state === "disabled"} className="min-w-0">
          <legend className="sr-only">Champs ({state})</legend>
          <div className="rounded-xl border bg-card p-5 shadow-card sm:p-8">
            <Gallery />
          </div>
        </fieldset>
      </BriefStoreProvider>

      <Primitives />
      <Toaster />
    </main>
  );
}

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid grid-cols-1 gap-[18px] border-t border-dashed border-line py-[22px] first:border-t-0 first:pt-0 last:pb-0">
      <h2 className="text-lg font-bold tracking-tight">{title}</h2>
      {children}
    </section>
  );
}

/** Encadré « développement spécifique » de l'étape 5, piloté par les options cochées. */
function SpecificDevelopmentNotice() {
  const warned = useBriefData((d) => d.features.selected.join(","));
  const items = FEATURES.filter((f) => "warn" in f && warned.split(",").includes(f.code));
  return (
    <Reveal when={items.length > 0}>
      <Notice tone="warn" title="Développement spécifique possible">
        <ul className="list-disc pl-5">
          {items.map((f) => (
            <li key={f.code}>
              <strong className="font-semibold">{f.label}</strong> : {"warn" in f ? f.warn : ""}
            </li>
          ))}
        </ul>
      </Notice>
    </Reveal>
  );
}

function Gallery() {
  const noLogo = useBriefData((d) => d.company.has_logo === "no");
  const priorityOptions = useBriefData((d) => d.objectives.goals.join(","));
  return (
    <div className="grid grid-cols-1">
      <Part title="Texte">
        <div className="grid gap-[18px] sm:grid-cols-2">
          <TextField
            path="company.legal_name"
            label="Nom officiel de l'entreprise"
            placeholder="Ex. SARL Tanà Bois"
            optional
          />
          <TextField
            path="company.city"
            label="Ville"
            placeholder="Ex. Antananarivo"
            autoComplete="address-level2"
          />
        </div>
        <TextField
          path="contact.email"
          label="Email professionnel"
          type="email"
          inputMode="email"
          placeholder="contact@entreprise.mg"
          optional
        />
        <TextAreaField
          path="company.short_description"
          label="Description courte de l'entreprise"
          hint="En une ou deux phrases : ce que vous faites, pour qui."
        />
      </Part>

      <Part title="Liste et révélation">
        <SelectField path="company.sector" label="Secteur d'activité" options={SECTORS} />
        <Reveal path="company.sector_other">
          <TextField path="company.sector_other" label="Précisez votre secteur" />
        </Reveal>
      </Part>

      <Part title="Choix unique">
        <ChoiceField
          path="company.activity_zone"
          label="Zone d'activité"
          options={ZONES}
          optional
        />
        <ChoiceField
          path="contents.writer"
          label="Qui rédigera les textes du site ?"
          options={WRITERS}
          variant="rows"
        />
        <YesNoField path="company.has_website" label="Avez-vous déjà un site web ?" optional />
        <Reveal path="company.website_url">
          <TextField
            path="company.website_url"
            label="Adresse du site existant"
            inputMode="url"
            placeholder="https://www.votre-site.mg"
            optional
          />
        </Reveal>
        <YesNoField
          path="technical.has_domain"
          label="Possédez-vous déjà un nom de domaine ?"
          withUnknown
          optional
        />
        <Reveal path="technical.domain">
          <TextField path="technical.domain" label="Lequel ?" />
        </Reveal>
        <ChoiceField
          path="objectives.priority"
          label="Quelle est votre priorité principale ?"
          hint="Une seule réponse : elle guidera la structure de la page d'accueil."
          variant="rows"
          options={GOALS.filter((g) => priorityOptions.split(",").includes(g.code))}
          empty="Choisissez d'abord un ou plusieurs objectifs ci-dessous."
        />
      </Part>

      <Part title="Choix multiples">
        <MultiField
          path="features.selected"
          label="Quelles fonctionnalités souhaitez-vous ?"
          options={FEATURES}
          optional
        />
        <SpecificDevelopmentNotice />
        <MultiField
          path="objectives.goals"
          label="Sélectionnez vos objectifs"
          options={GOALS}
          variant="cards"
        />
      </Part>

      <Part title="Cases à cocher">
        <CheckboxField
          path="contact.address_same_as_hq"
          label="L'adresse à afficher est celle du siège (adresse, ville, pays)"
        />
        <Reveal path="contact.address">
          <TextField path="contact.address" label="Adresse physique à afficher" optional />
        </Reveal>
        <CheckboxField
          path="project_contact.confirmed"
          required
          label="Je confirme que les informations communiquées sont exactes et peuvent être utilisées pour préparer mon projet de création de site web."
        />
      </Part>

      <Part title="Couleurs, mots-clés, horaires, inspirations">
        <ColorListField
          path="design.brand_colors"
          label="Quelles sont les couleurs de votre entreprise ?"
          optional
        />
        <TagsField
          path="seo.keywords"
          label="Quels mots-clés vos clients utilisent-ils pour vous rechercher ?"
          optional
        />
        <HoursField path="contact.hours" label="Horaires d'ouverture" />
        <InspirationsField path="design.inspirations" label="Sites qui vous inspirent" />
      </Part>

      <Part title="Liste détaillée (produits et services)">
        <YesNoField path="business.has_prices" label="Avez-vous des tarifs à afficher ?" optional />
        <ItemsEditor />
      </Part>

      <Part title="Fichiers (envoi simulé)">
        <YesNoField path="company.has_logo" label="Disposez-vous d'un logo ?" optional />
        <Reveal path="company.logo_files">
          <FileDropField
            path="company.logo_files"
            label="Importez votre logo"
            hint="De préférence en haute qualité : SVG, PNG transparent ou PDF."
            category="logo"
            accept="image/*,.pdf,.svg,.ai,.eps"
          />
        </Reveal>
        <Reveal when={noLogo}>
          <Notice>
            Nous pourrons vous proposer la création d&apos;un logo ou d&apos;un logotype simple.
          </Notice>
        </Reveal>
        <FileDropField
          path="contents.files"
          label="Importez vos documents"
          category="other"
          categories={DOC_TYPES}
          showQuota
        />
      </Part>
    </div>
  );
}

/** Boutons, fenêtre, tiroir, toasts, encadrés (hors store). */
function Primitives() {
  return (
    <section className="grid grid-cols-1 gap-5 rounded-xl border bg-card p-5 shadow-card sm:p-8">
      <h2 className="text-lg font-bold tracking-tight">Composants d&apos;interface</h2>
      <div className="flex flex-wrap items-center gap-2">
        <Button>Enregistrer et continuer</Button>
        <Button variant="ghost">Précédent</Button>
        <Button variant="secondary">Secondaire</Button>
        <Button variant="danger">Supprimer</Button>
        <Button variant="link">Lien</Button>
        <Button disabled>Désactivé</Button>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm">Petit (40 px)</Button>
        <Button size="md">Moyen (44 px)</Button>
        <Button size="lg">Grand (52 px)</Button>
      </div>
      <div className="flex flex-wrap gap-2">
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="ghost">Ouvrir une fenêtre</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Quelques informations manquent</DialogTitle>
              <DialogDescription>
                Complétez les étapes suivantes avant d&apos;envoyer votre brief.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="ghost">Fermer</Button>
              </DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="ghost">Ouvrir le tiroir</Button>
          </SheetTrigger>
          <SheetContent>
            <SheetTitle className="text-lg font-bold">Étapes</SheetTitle>
            <SheetDescription className="text-ink-2">
              La navigation des étapes s&apos;affichera ici.
            </SheetDescription>
          </SheetContent>
        </Sheet>
        <Button variant="ghost" onClick={() => toast.success("Étape 3 enregistrée")}>
          Toast succès
        </Button>
        <Button
          variant="ghost"
          onClick={() => toast.error("2 informations à compléter avant de continuer")}
        >
          Toast erreur
        </Button>
      </div>
      <Notice>
        Avec plusieurs langues, la fonctionnalité « Multilingue » est automatiquement incluse.
      </Notice>
      <Notice tone="warn" title="Développement spécifique possible">
        Chaque langue ajoute de la traduction et de la maintenance.
      </Notice>
      <p className="text-sm text-ink-2">
        Conditions vérifiées par <code>visible()</code> :{" "}
        {String(visible("company.website_url", emptyBriefData()))} pour un brief vide.
      </p>
    </section>
  );
}
