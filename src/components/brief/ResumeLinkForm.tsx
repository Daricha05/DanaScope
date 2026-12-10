"use client";

import { CircleAlert, CircleCheck, Mail } from "lucide-react";
import { useState, type FormEvent } from "react";
import type { ApiError } from "@/lib/api/brief";
import { isValidEmail } from "@/lib/brief/schema";
import { fr } from "@/lib/i18n/fr";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useBriefStore } from "./BriefStoreProvider";

type Status = { kind: "idle" | "sending" } | { kind: "sent" | "error"; message: string };

/** « Recevoir le lien par email » (POST /api/b/{token}/resume-link). */
export function ResumeLinkForm() {
  const token = useBriefStore((s) => s.token);
  const knownEmail = useBriefStore((s) => s.data.project_contact.email);
  const [email, setEmail] = useState(knownEmail);
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const to = email.trim();
    if (!isValidEmail(to)) {
      setStatus({ kind: "error", message: fr.pause.emailInvalid });
      return;
    }
    setStatus({ kind: "sending" });
    try {
      const response = await fetch(`/api/b/${encodeURIComponent(token)}/resume-link`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: to }),
      });
      if (response.ok) {
        setStatus({ kind: "sent", message: fr.pause.emailSent(to) });
        return;
      }
      const body = (await response.json().catch(() => null)) as ApiError | null;
      setStatus({ kind: "error", message: body?.error.message ?? fr.pause.emailError });
    } catch {
      setStatus({ kind: "error", message: fr.pause.emailError });
    }
  };

  const invalid = status.kind === "error";

  return (
    <form noValidate onSubmit={submit} className="grid w-full gap-3 text-left">
      <div className="grid gap-1">
        <h2 className="flex items-center gap-2 font-semibold">
          <Mail className="size-4 text-primary" aria-hidden /> {fr.pause.emailTitle}
        </h2>
        <p className="text-sm text-ink-2">{fr.pause.emailText}</p>
      </div>
      <label htmlFor="resume-email" className="text-sm font-medium">
        {fr.pause.emailLabel}
      </label>
      <div className="flex gap-2 max-sm:flex-col">
        <Input
          id="resume-email"
          type="email"
          inputMode="email"
          autoComplete="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (status.kind !== "sending") setStatus({ kind: "idle" });
          }}
          aria-invalid={invalid || undefined}
          aria-describedby={status.kind === "sent" || invalid ? "resume-email-status" : undefined}
        />
        <Button type="submit" variant="ghost" disabled={status.kind === "sending"}>
          {status.kind === "sending" ? fr.pause.emailSending : fr.pause.emailSend}
        </Button>
      </div>
      <p id="resume-email-status" role="status" className="text-sm font-medium empty:hidden">
        {status.kind === "sent" ? (
          <span className="flex items-start gap-1.5 text-ok">
            <CircleCheck className="mt-0.5 size-4 shrink-0" aria-hidden /> {status.message}
          </span>
        ) : invalid ? (
          <span className="flex items-start gap-1.5 text-err">
            <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden /> {status.message}
          </span>
        ) : null}
      </p>
    </form>
  );
}
