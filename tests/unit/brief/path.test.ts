import { describe, expect, it } from "vitest";
import { getIn, setIn } from "@/lib/brief/path";

describe("getIn", () => {
  const source = { a: { b: [{ c: 1 }] }, n: null };

  it("lit un chemin d'objets et d'index", () => {
    expect(getIn(source, "a.b.0.c")).toBe(1);
    expect(getIn(source, "a")).toBe(source.a);
  });

  it("renvoie undefined pour un chemin absent", () => {
    expect(getIn(source, "a.x.y")).toBeUndefined();
    expect(getIn(source, "n.x")).toBeUndefined();
    expect(getIn(source, "a.b.5.c")).toBeUndefined();
  });

  it("refuse un chemin vide", () => {
    expect(() => getIn(source, "")).toThrow();
  });
});

describe("setIn", () => {
  it("écrit sans modifier la source et partage les branches inchangées", () => {
    const source = { a: { b: 1, c: { d: 2 } }, e: { f: 3 } };
    const next = setIn(source, "a.b", 10);
    expect(next).toEqual({ a: { b: 10, c: { d: 2 } }, e: { f: 3 } });
    expect(source.a.b).toBe(1);
    expect(next).not.toBe(source);
    expect(next.a).not.toBe(source.a);
    expect(next.a.c).toBe(source.a.c);
    expect(next.e).toBe(source.e);
  });

  it("écrit dans un tableau par index en le copiant", () => {
    const source = { items: [{ name: "a" }, { name: "b" }] };
    const next = setIn(source, "items.1.name", "B");
    expect(next.items).toEqual([{ name: "a" }, { name: "B" }]);
    expect(Array.isArray(next.items)).toBe(true);
    expect(next.items[0]).toBe(source.items[0]);
    expect(source.items[1]?.name).toBe("b");
  });

  it("crée les nœuds manquants (objet ou tableau selon la clé suivante)", () => {
    expect(setIn({} as Record<string, unknown>, "a.b", 1)).toEqual({ a: { b: 1 } });
    expect(setIn({} as Record<string, unknown>, "list.0", "x")).toEqual({ list: ["x"] });
  });

  it("écrit à la racine d'un tableau", () => {
    expect(setIn(["a", "b"], "1", "B")).toEqual(["a", "B"]);
  });
});
