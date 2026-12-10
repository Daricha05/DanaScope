"use client";

import { Plus, Trash2 } from "lucide-react";
import { LIMITS } from "@/lib/brief/schema";
import type { BusinessItem } from "@/lib/brief/types";
import { Button } from "@/components/ui/button";
import { useBriefSet, useBriefValue } from "../BriefStoreProvider";
import { CheckboxField } from "./CheckboxField";
import { FileDropField } from "./FileDropField";
import { newId } from "./ids";
import { Reveal } from "./Reveal";
import { TextAreaField } from "./TextAreaField";
import { TextField } from "./TextField";

const KIND_LABEL = { product: "Produit", service: "Service" } as const;

/**
 * Éditeur de la liste détaillée `business.items` (étape 2) : ajout de produits ou de
 * services, case « À mettre en avant », suppression. Le prix n'apparaît que si le
 * client affiche ses tarifs (règle de conditions.ts).
 */
export function ItemsEditor({ path = "business.items" }: { path?: string }) {
  const items = useBriefValue<BusinessItem[]>(path) ?? [];
  const set = useBriefSet();

  const add = (kind: BusinessItem["kind"]) =>
    set(path, [
      ...items,
      {
        id: newId("item"),
        kind,
        name: "",
        description: "",
        price: "",
        featured: false,
        photo: null,
      },
    ]);

  /** Numéro de l'élément parmi ceux de son type (Produit 1, Produit 2, Service 1…). */
  const numberOf = (index: number) =>
    items.slice(0, index + 1).filter((i) => i.kind === items[index]?.kind).length;

  return (
    <div data-path={path} className="grid gap-4">
      {items.length === 0 ? (
        <p className="rounded-lg bg-soft px-4 py-3 text-[15px] text-ink-2">
          Aucun élément pour l&apos;instant.
        </p>
      ) : (
        <ul className="grid gap-4">
          {items.map((item, i) => {
            const base = `${path}.${i}`;
            const title = `${KIND_LABEL[item.kind]} ${numberOf(i)}`;
            return (
              <li
                key={item.id}
                className="grid gap-4 rounded-lg border border-line bg-card p-4"
                aria-label={title}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full bg-primary-soft px-3 py-1 text-sm font-semibold text-primary">
                    {title}
                  </span>
                  <div className="flex items-center gap-1">
                    <CheckboxField path={`${base}.featured`} label="À mettre en avant" />
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Supprimer ${title}`}
                      onClick={() =>
                        set(
                          path,
                          items.filter((_, j) => j !== i),
                        )
                      }
                    >
                      <Trash2 />
                    </Button>
                  </div>
                </div>
                <TextField path={`${base}.name`} label="Nom" optional />
                <TextAreaField path={`${base}.description`} label="Description" optional rows={2} />
                <Reveal path={`${base}.price`}>
                  <TextField
                    path={`${base}.price`}
                    label="Prix"
                    optional
                    placeholder="Ex. 450 000 Ar"
                  />
                </Reveal>
                <FileDropField
                  path={`${base}.photo`}
                  label="Photo"
                  category="product_photo"
                  accept="image/*"
                  single
                />
              </li>
            );
          })}
        </ul>
      )}
      {items.length < LIMITS.items ? (
        <div className="flex flex-wrap gap-2">
          <Button variant="ghost" size="sm" onClick={() => add("product")}>
            <Plus /> Ajouter un produit
          </Button>
          <Button variant="ghost" size="sm" onClick={() => add("service")}>
            <Plus /> Ajouter un service
          </Button>
        </div>
      ) : null}
    </div>
  );
}
