"use client";

import { Trash2 } from "lucide-react";
import { useActionState, useEffect, useRef } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { fr } from "@/lib/i18n/fr";
import { addMemberAction, removeMemberAction, type FormState } from "../../actions";

const t = fr.admin.team;
type TeamError = "INVALID_EMAIL" | "PASSWORD_TOO_SHORT" | "EMAIL_TAKEN" | "SELF" | "LAST";
const message = (error?: string) => (error && error in t ? t[error as TeamError] : null);

export function AddMemberForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(addMemberAction, {});
  const formRef = useRef<HTMLFormElement>(null);
  const error = message(state.error);

  useEffect(() => {
    if (state.ok) {
      formRef.current?.reset();
      toast.success(t.added);
    }
  }, [state]);

  return (
    <form ref={formRef} action={action} className="grid gap-4 sm:grid-cols-2">
      <label className="grid gap-1.5 text-sm font-medium">
        {t.name}
        <Input name="name" autoComplete="off" />
      </label>
      <label className="grid gap-1.5 text-sm font-medium">
        {t.email}
        <Input name="email" type="email" required autoComplete="off" />
      </label>
      <label className="grid gap-1.5 text-sm font-medium sm:col-span-2">
        {t.password}
        <Input
          name="password"
          type="text"
          required
          minLength={8}
          autoComplete="new-password"
          aria-describedby="password-hint"
        />
        <span id="password-hint" className="text-[13px] font-normal text-ink-2">
          {t.passwordHint}
        </span>
      </label>
      {error ? (
        <p role="alert" className="text-sm font-medium text-err sm:col-span-2">
          {error}
        </p>
      ) : null}
      <Button type="submit" disabled={pending} className="w-fit">
        {t.add}
      </Button>
    </form>
  );
}

export function RemoveMemberButton({ id, email }: { id: string; email: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(removeMemberAction, {});
  const error = message(state.error);
  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (!window.confirm(t.confirmRemove)) e.preventDefault();
      }}
      className="flex items-center gap-2"
    >
      <input type="hidden" name="id" value={id} />
      {error ? (
        <span role="alert" className="text-sm text-err">
          {error}
        </span>
      ) : null}
      <Button type="submit" variant="ghost" size="sm" disabled={pending} aria-label={t.remove(email)}>
        <Trash2 aria-hidden /> {t.removeLabel}
      </Button>
    </form>
  );
}
