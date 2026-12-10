/**
 * Lecture et écriture immuables par chemin « a.b.c ». Un segment numérique désigne un
 * index de tableau (ex. "business.items.0.name").
 */

type Container = Record<string, unknown> | unknown[];

const isContainer = (value: unknown): value is Container =>
  typeof value === "object" && value !== null;

function splitPath(path: string): string[] {
  if (!path) throw new Error("Empty path");
  return path.split(".");
}

/** Valeur au chemin `path`, ou `undefined` si un segment n'existe pas. */
export function getIn(source: unknown, path: string): unknown {
  let current: unknown = source;
  for (const key of splitPath(path)) {
    if (!isContainer(current)) return undefined;
    current = (current as Record<string, unknown>)[key];
  }
  return current;
}

function copy(value: unknown, nextKey: string): Container {
  if (Array.isArray(value)) return [...value];
  if (isContainer(value)) return { ...value };
  // Segment absent : on crée un tableau si la clé suivante est un index, sinon un objet.
  return /^\d+$/.test(nextKey) ? [] : {};
}

/**
 * Copie de `source` avec `value` au chemin `path`. Seuls les objets le long du chemin
 * sont copiés ; le reste est partagé. `source` n'est jamais modifié.
 */
export function setIn<T>(source: T, path: string, value: unknown): T {
  const keys = splitPath(path);
  const root = copy(source, keys[0]!);
  let node: Container = root;
  for (let i = 0; i < keys.length - 1; i++) {
    const key = keys[i]!;
    const next = copy((node as Record<string, unknown>)[key], keys[i + 1]!);
    (node as Record<string, unknown>)[key] = next;
    node = next;
  }
  (node as Record<string, unknown>)[keys[keys.length - 1]!] = value;
  return root as T;
}
