"use client";

import { Copy, Download, FileJson } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { fr } from "@/lib/i18n/fr";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export const exportUrl = (token: string, download = false) =>
  `/api/b/${encodeURIComponent(token)}/export${download ? "?download=1" : ""}`;

type State = { kind: "loading" } | { kind: "ready"; json: string } | { kind: "error" };

/** Fenêtre « Voir le JSON » : contenu de l'export, bouton Copier et téléchargement. */
export function JsonDialog({
  token,
  open,
  onOpenChange,
}: {
  token: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [state, setState] = useState<State>({ kind: "loading" });

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setState({ kind: "loading" });
    fetch(exportUrl(token), { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error(String(response.status));
        const json = await response.text();
        if (!cancelled) setState({ kind: "ready", json });
      })
      .catch(() => {
        if (!cancelled) setState({ kind: "error" });
      });
    return () => {
      cancelled = true;
    };
  }, [open, token]);

  const copy = async () => {
    if (state.kind !== "ready") return;
    try {
      await navigator.clipboard.writeText(state.json);
      toast.success(fr.json.copied);
    } catch {
      toast.error(fr.json.error);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="wide">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileJson className="size-[18px] text-primary" aria-hidden /> {fr.json.title}
          </DialogTitle>
          <DialogDescription className="text-sm">{fr.json.hint}.</DialogDescription>
        </DialogHeader>
        <pre
          tabIndex={0}
          aria-label={fr.json.title}
          className="max-h-[50dvh] overflow-auto rounded-lg border bg-soft p-4 font-mono text-[13px] leading-relaxed text-ink"
        >
          {state.kind === "ready"
            ? state.json
            : state.kind === "error"
              ? fr.json.error
              : fr.json.loading}
        </pre>
        <DialogFooter>
          <Button variant="ghost" size="sm" onClick={copy} disabled={state.kind !== "ready"}>
            <Copy aria-hidden /> {fr.json.copy}
          </Button>
          <Button asChild size="sm">
            <a href={exportUrl(token, true)} download>
              <Download aria-hidden /> {fr.json.download}
            </a>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
