import { emptyBriefData } from "./defaults";
import { briefDataDraftSchema } from "./schema";
import type { BriefData } from "./types";

/** Version actuelle de la forme de `BriefData`. */
export const CURRENT_SCHEMA_VERSION = 1;

type RawDocument = Record<string, unknown>;

/**
 * Migrations successives : `MIGRATIONS[n]` transforme un document en version n en
 * version n + 1. À compléter quand une donnée existante change de forme.
 */
const MIGRATIONS: Record<number, (doc: RawDocument) => RawDocument> = {};

const isPlainObject = (value: unknown): value is RawDocument =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/**
 * Complète `value` avec les clés manquantes de `defaults` (récursif sur les objets).
 * Les tableaux et `credibility.details` (clés dynamiques) sont repris tels quels.
 */
function fillDefaults(defaults: unknown, value: unknown, key = ""): unknown {
  if (!isPlainObject(defaults) || !isPlainObject(value) || key === "details") {
    return value === undefined ? defaults : value;
  }
  const result: RawDocument = { ...value };
  for (const [k, def] of Object.entries(defaults)) {
    result[k] = fillDefaults(def, value[k], k);
  }
  return result;
}

/**
 * Lit un document `data` stocké (éventuellement ancien ou incomplet) et le ramène à la
 * forme actuelle. Lève une erreur si la version est inconnue ou si le document reste
 * invalide après migration.
 */
export function migrateBriefData(raw: unknown): BriefData {
  if (!isPlainObject(raw)) throw new Error("Brief data must be an object");

  let doc = raw;
  let version = typeof doc.schema_version === "number" ? doc.schema_version : 1;
  if (version > CURRENT_SCHEMA_VERSION || version < 1 || !Number.isInteger(version)) {
    throw new Error(`Unsupported schema_version: ${String(doc.schema_version)}`);
  }
  while (version < CURRENT_SCHEMA_VERSION) {
    const step = MIGRATIONS[version];
    /* v8 ignore next */
    if (!step) throw new Error(`Missing migration from schema_version ${version}`);
    doc = step(doc);
    version += 1;
  }

  const filled = fillDefaults(emptyBriefData(), { ...doc, schema_version: version });
  return briefDataDraftSchema.parse(filled);
}
