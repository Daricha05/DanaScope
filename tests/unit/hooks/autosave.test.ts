import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createAutosave,
  DEBOUNCE_MS,
  draftKey,
  readLocalDraft,
  shouldOfferRestore,
  type AutosaveEnv,
  type LocalDraft,
} from "@/hooks/autosave";
import { emptyBriefData } from "@/lib/brief/defaults";
import { createBriefStore } from "@/stores/briefStore";

/** Stockage en mémoire (API Storage). */
function memoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear: () => map.clear(),
    getItem: (k) => map.get(k) ?? null,
    key: (i) => [...map.keys()][i] ?? null,
    removeItem: (k) => void map.delete(k),
    setItem: (k, v) => void map.set(k, v),
  };
}

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

const SAVED = { version: 4, savedAt: "2026-12-10T10:00:00Z" };

type Call = { url: string; body: Record<string, unknown> };

function setup(responses: (Response | Error)[] = []) {
  const store = createBriefStore({ data: emptyBriefData(), token: "tok", version: 3 });
  const storage = memoryStorage();
  let online = true;
  const calls: Call[] = [];
  const fetch = vi.fn(async (url: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    calls.push({ url: String(url), body: JSON.parse(String(init?.body)) });
    const next = responses.shift() ?? json(200, SAVED);
    if (next instanceof Error) throw next;
    return next;
  });
  const sendBeacon = vi.fn<(url: string, body: Blob) => boolean>(() => true);
  const env: AutosaveEnv = {
    fetch: fetch as unknown as typeof globalThis.fetch,
    storage,
    isOnline: () => online,
    sendBeacon,
    now: () => new Date(),
  };
  const autosave = createAutosave(store, "tok", env);
  return {
    store,
    storage,
    autosave,
    fetch,
    calls,
    sendBeacon,
    setOnline: (v: boolean) => {
      online = v;
    },
    edit: (value: string) => store.getState().set("company.brand_name", value),
  };
}

const brandOf = (call: Call | undefined) =>
  (call?.body.data as { company: { brand_name: string } }).company.brand_name;

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe("createAutosave", () => {
  it("attend 1,5 s sans modification puis envoie l'état le plus récent", async () => {
    const t = setup();
    t.edit("A");
    await vi.advanceTimersByTimeAsync(1000);
    t.edit("AB");
    await vi.advanceTimersByTimeAsync(DEBOUNCE_MS - 1);
    expect(t.fetch).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(t.calls).toHaveLength(1);
    expect(t.calls[0]!.url).toBe("/api/b/tok");
    expect(t.calls[0]!.body).toMatchObject({ version: 3, currentStep: 0, completedSteps: [] });
    expect(brandOf(t.calls[0])).toBe("AB");
    expect(t.store.getState()).toMatchObject({
      version: 4,
      saveState: "saved",
      savedAt: SAVED.savedAt,
    });
  });

  it("copie chaque modification dans localStorage, confirmée après la sauvegarde", async () => {
    const t = setup();
    t.edit("Tanà");
    expect(readLocalDraft(t.storage, "tok")).toMatchObject({ pending: true, baseVersion: 3 });
    await vi.advanceTimersByTimeAsync(DEBOUNCE_MS);
    expect(readLocalDraft(t.storage, "tok")?.pending).toBe(false);
    expect(readLocalDraft(t.storage, "tok")?.data.company.brand_name).toBe("Tanà");
  });

  it("une requête à la fois : la suivante part ensuite, avec la nouvelle version", async () => {
    let release: (r: Response) => void = () => {};
    const t = setup();
    t.fetch.mockImplementationOnce((url, init) => {
      t.calls.push({ url: String(url), body: JSON.parse(String(init?.body)) });
      return new Promise<Response>((resolve) => {
        release = resolve;
      });
    });
    t.edit("A");
    t.autosave.flush();
    t.edit("AB");
    await vi.advanceTimersByTimeAsync(DEBOUNCE_MS * 2);
    expect(t.calls).toHaveLength(1);
    release(json(200, SAVED));
    await vi.advanceTimersByTimeAsync(0);
    expect(t.calls).toHaveLength(2);
    expect(t.calls[1]!.body.version).toBe(4);
    expect(brandOf(t.calls[1])).toBe("AB");
  });

  it("flush envoie tout de suite (« Enregistrer et continuer »)", async () => {
    const t = setup();
    t.store.getState().completeStep("company");
    t.autosave.flush();
    await vi.advanceTimersByTimeAsync(0);
    expect(t.calls[0]!.body.completedSteps).toEqual(["company"]);
  });

  it("réseau coupé : hors ligne, essais après 2 puis 4 s, et dès le retour du réseau", async () => {
    const t = setup([new TypeError("Failed to fetch"), new TypeError("Failed to fetch")]);
    t.edit("A");
    await vi.advanceTimersByTimeAsync(DEBOUNCE_MS);
    expect(t.store.getState().saveState).toBe("offline");
    await vi.advanceTimersByTimeAsync(2000);
    expect(t.calls).toHaveLength(2);
    // Les frappes pendant l'attente ne relancent pas plus tôt.
    t.edit("AB");
    await vi.advanceTimersByTimeAsync(3999);
    expect(t.calls).toHaveLength(2);
    t.autosave.online();
    await vi.advanceTimersByTimeAsync(0);
    expect(t.calls).toHaveLength(3);
    expect(t.calls[2]!.body).toMatchObject({ offline: true });
    expect(t.store.getState().saveState).toBe("saved");
  });

  it("navigateur hors ligne : aucune requête, l'événement online relance", async () => {
    const t = setup();
    t.setOnline(false);
    t.edit("A");
    await vi.advanceTimersByTimeAsync(DEBOUNCE_MS);
    expect(t.fetch).not.toHaveBeenCalled();
    expect(t.store.getState().saveState).toBe("offline");
    t.setOnline(true);
    t.autosave.online();
    await vi.advanceTimersByTimeAsync(0);
    expect(t.calls[0]!.body.offline).toBe(true);
  });

  it("409 VERSION_CONFLICT ou BRIEF_LOCKED : la sauvegarde s'arrête", async () => {
    const conflict = setup([
      json(409, { error: { code: "VERSION_CONFLICT", message: "" }, version: 9 }),
    ]);
    conflict.edit("A");
    await vi.advanceTimersByTimeAsync(DEBOUNCE_MS);
    expect(conflict.store.getState().saveState).toBe("conflict");
    conflict.edit("AB");
    await vi.advanceTimersByTimeAsync(DEBOUNCE_MS * 2);
    expect(conflict.calls).toHaveLength(1);

    const locked = setup([json(409, { error: { code: "BRIEF_LOCKED", message: "" } })]);
    locked.edit("A");
    await vi.advanceTimersByTimeAsync(DEBOUNCE_MS);
    expect(locked.store.getState().saveState).toBe("locked");
  });

  it("429 ou 5xx : nouvel essai ; 422 : arrêt", async () => {
    const t = setup([json(503, {})]);
    t.edit("A");
    await vi.advanceTimersByTimeAsync(DEBOUNCE_MS);
    expect(t.store.getState().saveState).toBe("error");
    await vi.advanceTimersByTimeAsync(2000);
    expect(t.store.getState().saveState).toBe("saved");

    const invalid = setup([json(422, { error: { code: "INVALID_DATA", message: "" } })]);
    invalid.edit("A");
    await vi.advanceTimersByTimeAsync(DEBOUNCE_MS);
    invalid.edit("AB");
    await vi.advanceTimersByTimeAsync(60_000);
    expect(invalid.calls).toHaveLength(1);
  });

  it("fermeture de la page : sendBeacon seulement s'il reste des modifications", () => {
    const t = setup();
    t.autosave.beacon();
    expect(t.sendBeacon).not.toHaveBeenCalled();
    t.edit("A");
    t.autosave.beacon();
    expect(t.sendBeacon).toHaveBeenCalledWith("/api/b/tok", expect.any(Blob));
  });

  it("modifications faites avant le branchement : envoyées aussi", async () => {
    const store = createBriefStore({ data: emptyBriefData(), token: "tok", version: 1 });
    store.getState().setCurrentStep(4);
    const fetch = vi.fn(async () => json(200, SAVED));
    createAutosave(store, "tok", {
      fetch: fetch as unknown as typeof globalThis.fetch,
      isOnline: () => true,
      now: () => new Date(),
    });
    await vi.advanceTimersByTimeAsync(DEBOUNCE_MS);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("suspend attend la requête en cours et bloque les envois ; resume les relance", async () => {
    let release: (r: Response) => void = () => {};
    const t = setup();
    t.fetch.mockImplementationOnce((url, init) => {
      t.calls.push({ url: String(url), body: JSON.parse(String(init?.body)) });
      return new Promise<Response>((resolve) => {
        release = resolve;
      });
    });
    t.edit("A");
    t.autosave.flush();
    let done = false;
    const suspended = t.autosave.suspend().then(() => {
      done = true;
    });
    await vi.advanceTimersByTimeAsync(0);
    expect(done).toBe(false);
    release(json(200, SAVED));
    await suspended;
    expect(t.store.getState().version).toBe(4);
    t.edit("AB");
    t.autosave.flush();
    await vi.advanceTimersByTimeAsync(DEBOUNCE_MS * 2);
    expect(t.calls).toHaveLength(1);
    t.autosave.resume();
    await vi.advanceTimersByTimeAsync(0);
    expect(t.calls).toHaveLength(2);
  });

  it("stop : plus aucun envoi", async () => {
    const t = setup();
    t.autosave.stop();
    t.edit("A");
    await vi.advanceTimersByTimeAsync(DEBOUNCE_MS * 2);
    expect(t.fetch).not.toHaveBeenCalled();
  });
});

describe("brouillon local", () => {
  const server = {
    data: emptyBriefData(),
    completedSteps: [],
    updatedAt: "2026-12-10T10:00:00Z",
  };
  const local = (patch: Partial<LocalDraft> = {}): LocalDraft => {
    const data = emptyBriefData();
    data.company.brand_name = "Hors ligne";
    return {
      data,
      completedSteps: [],
      currentStep: 0,
      baseVersion: 1,
      changedAt: "2026-12-10T11:00:00Z",
      pending: true,
      ...patch,
    };
  };

  it("propose la restauration d'une copie non envoyée, plus récente et différente", () => {
    expect(shouldOfferRestore(local(), server)).toBe(true);
    expect(
      shouldOfferRestore(local({ completedSteps: ["company"], data: emptyBriefData() }), server),
    ).toBe(true);
  });

  it("ne propose rien sinon", () => {
    expect(shouldOfferRestore(null, server)).toBe(false);
    expect(shouldOfferRestore(local({ pending: false }), server)).toBe(false);
    expect(shouldOfferRestore(local({ changedAt: "2026-12-10T09:00:00Z" }), server)).toBe(false);
    expect(shouldOfferRestore(local({ data: emptyBriefData() }), server)).toBe(false);
  });

  it("copie illisible ignorée", () => {
    const storage = memoryStorage();
    storage.setItem(draftKey("tok"), "{pas du json");
    expect(readLocalDraft(storage, "tok")).toBeNull();
    storage.setItem(draftKey("tok"), JSON.stringify({ data: null }));
    expect(readLocalDraft(storage, "tok")).toBeNull();
    expect(readLocalDraft(undefined, "tok")).toBeNull();
  });
});
