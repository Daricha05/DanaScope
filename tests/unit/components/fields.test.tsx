// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { emptyBriefData } from "@/lib/brief/defaults";
import { FEATURES, ZONES } from "@/lib/brief/options";
import type { FieldErrors } from "@/lib/brief/types";
import { BriefStoreProvider, useBriefStoreApi } from "@/components/brief/BriefStoreProvider";
import {
  ChoiceField,
  MultiField,
  Reveal,
  TagsField,
  TextField,
  YesNoField,
} from "@/components/brief/fields";
import { createBriefStore } from "@/stores/briefStore";

afterEach(cleanup);

let api: ReturnType<typeof useBriefStoreApi> | null = null;
function Spy() {
  api = useBriefStoreApi();
  return null;
}
const state = () => api!.getState();

function setup(ui: React.ReactNode, errors?: FieldErrors) {
  return render(
    <BriefStoreProvider data={emptyBriefData()} errors={errors}>
      {ui}
      <Spy />
    </BriefStoreProvider>,
  );
}

describe("briefStore", () => {
  it("set normalise et efface les erreurs liées", () => {
    const store = createBriefStore({
      data: emptyBriefData(),
      errors: { "company.city": "x", "company.website_url": "y", "contact.email": "z" },
    });
    store.getState().set("company.has_website", "no");
    expect(store.getState().errors).toEqual({
      "company.city": "x",
      "company.website_url": "y",
      "contact.email": "z",
    });
    store.getState().set("company.city", "Tana");
    expect(store.getState().data.company.city).toBe("Tana");
    expect(store.getState().errors["company.city"]).toBeUndefined();
    store.getState().set("company", { ...store.getState().data.company, legal_name: "A" });
    expect(store.getState().errors["company.website_url"]).toBeUndefined();
    expect(store.getState().errors["contact.email"]).toBe("z");
  });

  it("addFile / removeFile", () => {
    const store = createBriefStore({ data: emptyBriefData() });
    store
      .getState()
      .addFile({
        id: "f1",
        name: "a.pdf",
        size: 1,
        mimeType: "application/pdf",
        category: "other",
      });
    expect(Object.keys(store.getState().files)).toEqual(["f1"]);
    store.getState().removeFile("f1");
    expect(store.getState().files).toEqual({});
  });
});

describe("TextField", () => {
  it("lie le label, écrit dans le store et expose l'erreur en ARIA", () => {
    setup(<TextField path="company.city" label="Ville" />, {
      "company.city": "Indiquez votre ville.",
    });
    const input = screen.getByLabelText(/Ville/);
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAttribute("aria-required", "true");
    const describedBy = input.getAttribute("aria-describedby") ?? "";
    expect(
      document.getElementById(describedBy.split(" ").find((id) => id.endsWith("error"))!),
    ).toHaveTextContent("Indiquez votre ville.");
    fireEvent.change(input, { target: { value: "Toamasina" } });
    expect(state().data.company.city).toBe("Toamasina");
    expect(screen.queryByText("Indiquez votre ville.")).toBeNull();
    expect(input).not.toHaveAttribute("aria-invalid", "true");
  });

  it("affiche « Facultatif » pour un champ facultatif", () => {
    setup(<TextField path="company.legal_name" label="Nom officiel" optional />);
    expect(screen.getByText("Facultatif")).toBeInTheDocument();
    expect(screen.getByLabelText(/Nom officiel/)).not.toHaveAttribute("aria-required", "true");
  });
});

describe("ChoiceField", () => {
  it("sélectionne et désélectionne un choix facultatif", () => {
    setup(<ChoiceField path="company.activity_zone" label="Zone" options={ZONES} optional />);
    const radio = screen.getByRole("radio", { name: ZONES[0]!.label });
    fireEvent.click(radio);
    expect(state().data.company.activity_zone).toBe(ZONES[0]!.code);
    fireEvent.click(radio);
    expect(state().data.company.activity_zone).toBe("");
  });

  it("ne désélectionne pas un choix obligatoire", () => {
    setup(<ChoiceField path="company.activity_zone" label="Zone" options={ZONES} />);
    const radio = screen.getByRole("radio", { name: ZONES[1]!.label });
    fireEvent.click(radio);
    fireEvent.click(radio);
    expect(state().data.company.activity_zone).toBe(ZONES[1]!.code);
  });

  it("est un groupe nommé par sa légende", () => {
    setup(<ChoiceField path="company.activity_zone" label="Zone d'activité" options={ZONES} />);
    expect(screen.getByRole("group", { name: /Zone d'activité/ })).toBeInTheDocument();
  });
});

describe("MultiField", () => {
  it("coche et décoche des options", () => {
    setup(
      <MultiField path="features.selected" label="Fonctionnalités" options={FEATURES} optional />,
    );
    const first = screen.getByRole("checkbox", { name: new RegExp(FEATURES[0]!.label) });
    fireEvent.click(first);
    expect(state().data.features.selected).toContain(FEATURES[0]!.code);
    fireEvent.click(first);
    expect(state().data.features.selected).not.toContain(FEATURES[0]!.code);
  });
});

describe("TagsField", () => {
  it("ajoute par Entrée ou virgule, ignore les doublons, retire par retour arrière", () => {
    setup(<TagsField path="seo.keywords" label="Mots-clés" optional />);
    const input = screen.getByLabelText(/Mots-clés/);
    fireEvent.change(input, { target: { value: "menuiserie" } });
    fireEvent.keyDown(input, { key: "Enter" });
    fireEvent.change(input, { target: { value: "meubles," } });
    fireEvent.change(input, { target: { value: "Menuiserie" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(state().data.seo.keywords).toEqual(["menuiserie", "meubles"]);
    fireEvent.keyDown(input, { key: "Backspace" });
    expect(state().data.seo.keywords).toEqual(["menuiserie"]);
    fireEvent.click(screen.getByRole("button", { name: "Retirer « menuiserie »" }));
    expect(state().data.seo.keywords).toEqual([]);
  });
});

describe("Reveal", () => {
  it("affiche le champ conditionnel selon visible()", () => {
    setup(
      <>
        <YesNoField path="company.has_website" label="Site existant ?" optional />
        <Reveal path="company.website_url">
          <TextField path="company.website_url" label="Adresse du site" optional />
        </Reveal>
      </>,
    );
    expect(screen.queryByLabelText(/Adresse du site/)).toBeNull();
    fireEvent.click(screen.getByRole("radio", { name: "Oui" }));
    expect(screen.getByLabelText(/Adresse du site/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("radio", { name: "Non" }));
    expect(screen.queryByLabelText(/Adresse du site/)).toBeNull();
  });
});
