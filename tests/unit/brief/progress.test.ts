import { describe, expect, it } from "vitest";
import { emptyBriefData } from "@/lib/brief/defaults";
import {
  doneSteps,
  progress,
  progressSummary,
  remainingMinutes,
  stepStatus,
} from "@/lib/brief/progress";
import { STEP_KEYS, STEPS } from "@/lib/brief/steps";
import { full } from "./helpers";

const TOTAL_MINUTES = STEPS.reduce((sum, s) => sum + s.minutes, 0);

describe("progression", () => {
  it("brief neuf : 0 %, toutes les minutes restantes", () => {
    const input = { data: emptyBriefData(), completedSteps: [] };
    expect(progress(input)).toBe(0);
    expect(remainingMinutes(input)).toBe(TOTAL_MINUTES);
    expect(TOTAL_MINUTES).toBe(24);
  });

  it("brief complet et enregistré : 100 %, 0 minute", () => {
    const input = { data: full(), completedSteps: [...STEP_KEYS] };
    expect(doneSteps(input)).toEqual([...STEP_KEYS]);
    expect(progress(input)).toBe(100);
    expect(remainingMinutes(input)).toBe(0);
  });

  it("ne compte que les étapes enregistrées ET valides", () => {
    const input = {
      data: full((d) => void (d.business.main_activity = "")),
      completedSteps: ["company", "business", "design"],
    };
    expect(doneSteps(input)).toEqual(["company", "design"]);
    expect(progress(input)).toBe(17); // 2 / 12
    expect(remainingMinutes(input)).toBe(TOTAL_MINUTES - 2 - 2);
  });

  it("ignore les clés inconnues", () => {
    expect(progress({ data: full(), completedSteps: ["nope"] })).toBe(0);
  });
});

describe("stepStatus", () => {
  const data = full((d) => void (d.contents.writer = ""));
  const completedSteps = ["company", "contents"];

  it("current : l'étape affichée, quel que soit son état", () => {
    expect(stepStatus("company", { data, completedSteps, currentStep: 0 })).toBe("current");
  });

  it("done : enregistrée et valide", () => {
    expect(stepStatus("company", { data, completedSteps, currentStep: 3 })).toBe("done");
  });

  it("warning : enregistrée mais devenue invalide", () => {
    expect(stepStatus("contents", { data, completedSteps })).toBe("warning");
  });

  it("todo : jamais enregistrée", () => {
    expect(stepStatus("budget", { data, completedSteps })).toBe("todo");
  });
});

describe("progressSummary", () => {
  it("équivaut aux fonctions unitaires", () => {
    const data = full();
    data.company.city = ""; // étape 1 devient invalide
    const input = { data, completedSteps: ["company", "business", "seo"], currentStep: 3 };
    const summary = progressSummary(input);
    expect(summary.statuses).toEqual(STEPS.map((s) => stepStatus(s.key, input)));
    expect(summary.percent).toBe(progress(input));
    expect(summary.minutes).toBe(remainingMinutes(input));
    expect(summary.statuses[0]).toBe("warning");
    expect(summary.statuses[1]).toBe("done");
    expect(summary.statuses[3]).toBe("current");
    expect(summary.statuses[4]).toBe("todo");
  });

  it("brief vide : 0 %, toutes les minutes", () => {
    const summary = progressSummary({ data: emptyBriefData(), completedSteps: [] });
    expect(summary.percent).toBe(0);
    expect(summary.minutes).toBe(STEPS.reduce((n, s) => n + s.minutes, 0));
    expect(summary.statuses.every((s) => s === "todo")).toBe(true);
  });
});
