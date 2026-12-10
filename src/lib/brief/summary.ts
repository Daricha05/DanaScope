import { visible } from "./conditions";
import {
  BOOKING_METHODS,
  BUDGETS,
  CATALOGUE_CTA,
  CREDIBILITY,
  CUSTOMER_KIND,
  DOC_TYPES,
  FEATURES,
  GOALS,
  HAS_TEXTS,
  HIGHLIGHT,
  labelOf,
  LANGUAGES,
  MANAGEMENT,
  PAGES,
  PRICE_DISPLAY,
  STYLES,
  WRITERS,
  YES_NO_UNKNOWN,
  ZONES,
} from "./options";
import type { BriefData, BriefFileInfo, Color, StepKey } from "./types";

/**
 * Lignes du récapitulatif d'une étape (docs/QUESTIONNAIRE.md §Récapitulatif), utilisées
 * par le récapitulatif client et par la fiche admin. Une valeur vide ("") s'affiche
 * « Non renseigné ».
 */
export interface SummaryRow {
  label: string;
  value: string;
}

const list = (values: readonly (string | false | null | undefined)[]) =>
  values.filter(Boolean).join(", ");
const yesNo = (code: string) => labelOf(YES_NO_UNKNOWN, code);
/** "AAAA-MM-JJ" → "JJ/MM/AAAA". */
const frDate = (iso: string) => {
  const [y, m, d] = iso.split("-");
  return iso ? `${d}/${m}/${y}` : "";
};
const colorList = (colors: readonly Color[]) =>
  list(colors.map((c) => `${c.name} ${c.hex.toUpperCase()}`.trim()));

/** Le libellé de l'option « Autre » est remplacé par la précision saisie. */
const withOther = (label: string, code: string, other: string, fallback: string) =>
  code === "other" ? other.trim() || fallback : label;

type Rows = [label: string, value: string][];

export function summary(
  step: StepKey,
  data: BriefData,
  files: readonly BriefFileInfo[] = [],
): SummaryRow[] {
  const names = (ids: readonly string[]) =>
    list(ids.map((id) => files.find((f) => f.id === id)?.originalName));
  const { company: c, business: b, target_audience: t, features: f, design: g } = data;
  const { contact: ct, seo: s, technical: tc, timeline: tl, project_contact: pc } = data;

  const rows: Rows = (() => {
    switch (step) {
      case "company":
        return [
          ["Nom officiel", c.legal_name],
          ["Nom commercial", c.brand_name],
          ["Secteur", c.sector === "Autre" ? c.sector_other.trim() || "Autre" : c.sector],
          ["Description", c.short_description],
          ["Année de création", c.founded_year],
          ["Adresse", list([c.address, c.city, c.country])],
          ["Zone d'activité", labelOf(ZONES, c.activity_zone)],
          [
            "Site existant",
            c.has_website === "yes" ? c.website_url.trim() || "Oui" : yesNo(c.has_website),
          ],
          [
            "Logo",
            c.has_logo === "yes"
              ? names(c.logo_files) || "Oui (fichier à envoyer)"
              : yesNo(c.has_logo),
          ],
        ];

      case "business": {
        const showPrices = b.has_prices === "yes";
        const named = b.items.filter((i) => i.name.trim());
        return [
          ["Activité principale", b.main_activity],
          ["Produits", b.products],
          ["Services", b.services],
          ["Offres principales", b.key_offers],
          ["Différenciation", b.differentiators],
          [
            "Tarifs affichés",
            showPrices
              ? `Oui${b.price_display ? ` · ${labelOf(PRICE_DISPLAY, b.price_display)}` : ""}`
              : yesNo(b.has_prices),
          ],
          [
            "Éléments détaillés",
            list(
              named.map(
                (i) =>
                  `${i.name}${showPrices && i.price.trim() ? ` (${i.price})` : ""}${i.featured ? " ★" : ""}`,
              ),
            ),
          ],
        ];
      }

      case "target_audience":
        return [
          ["Type de clientèle", labelOf(CUSTOMER_KIND, t.customer_kind)],
          [
            "Types de clients",
            list(
              t.segments.map((seg) =>
                seg === "Autres" && t.segments_other.trim() ? `Autres (${t.segments_other})` : seg,
              ),
            ),
          ],
          ["Clients actuels", t.who],
          ["Cible souhaitée", t.target],
          ["Client idéal", t.ideal_profile],
          ["Régions", t.regions],
          ["Besoins", t.needs],
        ];

      case "objectives": {
        const o = data.objectives;
        const goal = (code: string) => withOther(labelOf(GOALS, code), code, o.goal_other, "Autre");
        return [
          ["Objectifs", list(o.goals.map(goal))],
          ["Priorité principale", o.priority ? goal(o.priority) : ""],
        ];
      }

      case "pages": {
        const has = (code: string) => (f.selected as readonly string[]).includes(code);
        const rows: Rows = [
          [
            "Pages",
            list(
              data.pages.selected.map((p) =>
                withOther(labelOf(PAGES, p), p, data.pages.other, "Autre"),
              ),
            ),
          ],
          [
            "Fonctionnalités",
            list(f.selected.map((x) => withOther(labelOf(FEATURES, x), x, f.other, "Autre"))),
          ],
        ];
        if (has("whatsapp")) rows.push(["Numéro WhatsApp", ct.whatsapp]);
        if (has("catalogue")) {
          rows.push([
            "Catalogue",
            list([
              f.catalogue.product_count.trim() && `${f.catalogue.product_count} produits`,
              f.catalogue.categories,
              f.catalogue.show_prices && `prix : ${yesNo(f.catalogue.show_prices).toLowerCase()}`,
              labelOf(CATALOGUE_CTA, f.catalogue.cta),
            ]),
          ]);
        }
        if (has("booking")) {
          rows.push([
            "Rendez-vous",
            list([
              labelOf(BOOKING_METHODS, f.booking.method),
              f.booking.services,
              f.booking.availability,
            ]),
          ]);
        }
        if (has("quote")) rows.push(["Infos pour devis", f.quote.info_needed]);
        if (has("gallery")) {
          rows.push([
            "Galerie",
            f.gallery.photo_count.trim() ? `${f.gallery.photo_count} photos environ` : "",
          ]);
        }
        if (has("downloads")) rows.push(["Documents téléchargeables", f.documents.list]);
        if (has("client_area")) rows.push(["Espace client", f.client_area.needs]);
        return rows;
      }

      case "design":
        return [
          ["Logo", yesNo(c.has_logo)],
          [
            "Charte graphique",
            g.has_brand_guide === "yes"
              ? names(g.brand_guide_files) || "Oui"
              : yesNo(g.has_brand_guide),
          ],
          ["Couleurs de l'entreprise", colorList(g.brand_colors)],
          ["Couleurs souhaitées", colorList(g.wanted_colors)],
          ["Couleurs à éviter", colorList(g.avoided_colors)],
          ["Remarque couleurs", g.colors_note],
          ["Styles", list(g.styles.map((x) => labelOf(STYLES, x)))],
          ["Style principal", labelOf(STYLES, g.main_style)],
          ["Inspirations", list(g.inspirations.map((i) => i.url.trim()))],
          ["Ce qui plaît", g.inspiration_likes],
        ];

      case "contents": {
        const n = data.contents.files.length;
        return [
          ["Textes disponibles", labelOf(HAS_TEXTS, data.contents.has_texts)],
          ["Rédaction", labelOf(WRITERS, data.contents.writer)],
          [
            "Documents disponibles",
            list(data.contents.available_docs.map((x) => labelOf(DOC_TYPES, x))),
          ],
          ["Fichiers importés", n ? `${n} fichier(s) : ${names(data.contents.files)}` : ""],
          ["Remarques", data.contents.notes],
        ];
      }

      case "credibility": {
        const cr = data.credibility;
        if (!cr.selected.length) return [["Éléments de confiance", ""]];
        return cr.selected.map((code) => {
          const detail = cr.details[code];
          return [
            labelOf(CREDIBILITY, code),
            list([detail?.text.trim(), names(detail?.files ?? [])]) || "Sélectionné",
          ];
        });
      }

      case "contact": {
        const open = ct.hours.filter((h) => h.open);
        return [
          ["Téléphone principal", ct.phone_main],
          ["Téléphone secondaire", ct.phone_secondary],
          ["WhatsApp", ct.whatsapp],
          ["Email", ct.email],
          [
            "Adresse",
            visible("contact.address", data) ? ct.address : list([c.address, c.city, c.country]),
          ],
          [
            "Horaires",
            open.length
              ? open.map((h) => `${h.day.slice(0, 3)}. ${h.from}–${h.to}`).join(" · ") +
                (ct.hours_note.trim() ? ` (${ct.hours_note})` : "")
              : "Aucun jour ouvert indiqué",
          ],
          [
            "Réseaux sociaux",
            list(
              Object.entries(ct.socials)
                .filter(([, url]) => url.trim())
                .map(([network, url]) => `${network} : ${url}`),
            ),
          ],
          ["Contact mis en avant", labelOf(HIGHLIGHT, ct.highlight)],
        ];
      }

      case "seo":
        return [
          [
            "Langues",
            list(
              s.languages.map((x) =>
                withOther(labelOf(LANGUAGES, x), x, s.language_other, "Autres"),
              ),
            ),
          ],
          ["Langue principale", labelOf(LANGUAGES, s.main_language)],
          ["Mots-clés", list(s.keywords)],
          ["Zones visées", s.regions],
          ["Fiche Google Business", yesNo(s.has_gbp)],
          ["Déjà référencé", yesNo(s.indexed)],
        ];

      case "technical":
        return [
          [
            "Nom de domaine",
            tc.has_domain === "yes" ? tc.domain.trim() || "Oui" : yesNo(tc.has_domain),
          ],
          [
            "Hébergement",
            tc.has_hosting === "yes" ? tc.hosting_provider.trim() || "Oui" : yesNo(tc.has_hosting),
          ],
          [
            "Site à remplacer",
            tc.replace_site === "yes"
              ? tc.replace_url.trim() || c.website_url.trim() || "Oui"
              : yesNo(tc.replace_site),
          ],
          [
            "Email professionnel",
            tc.wants_email === "yes"
              ? `Oui${tc.email_count.trim() ? ` · ${tc.email_count}` : ""}`
              : yesNo(tc.wants_email),
          ],
          ["Gestion après lancement", labelOf(MANAGEMENT, tc.management)],
        ];

      case "budget":
        return [
          ["Budget", labelOf(BUDGETS[data.budget.currency], data.budget.range)],
          ["Remarque budget", data.budget.note],
          ["Lancement souhaité", frDate(tl.launch_date)],
          [
            "Date limite",
            tl.has_deadline === "yes"
              ? list([frDate(tl.deadline), tl.deadline_reason])
              : yesNo(tl.has_deadline),
          ],
          ["Informations complémentaires", tl.additional_info],
          ["Responsable", list([pc.full_name, pc.role])],
          ["Email", pc.email],
          ["Téléphone", pc.phone],
          ["Exactitude confirmée", pc.confirmed ? "Oui" : "Non"],
        ];
    }
  })();

  return rows.map(([label, value]) => ({ label, value: value.trim() }));
}

/** « X réponses sur Y » : nombre de lignes renseignées sur le total. */
export function summaryCount(rows: readonly SummaryRow[]): { answered: number; total: number } {
  return { answered: rows.filter((r) => r.value !== "").length, total: rows.length };
}
