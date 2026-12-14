"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { fr } from "@/lib/i18n/fr";
import { loginAction, type FormState } from "../actions";

const t = fr.admin.login;

export function LoginForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(loginAction, {});
  const error = state.error === "INVALID" || state.error === "RATE_LIMITED" ? t[state.error] : null;
  return (
    <form action={action} className="grid gap-4">
      <label className="grid gap-1.5 text-sm font-medium">
        {t.email}
        <Input
          name="email"
          type="email"
          autoComplete="username"
          required
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "login-error" : undefined}
        />
      </label>
      <label className="grid gap-1.5 text-sm font-medium">
        {t.password}
        <Input
          name="password"
          type="password"
          autoComplete="current-password"
          required
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "login-error" : undefined}
        />
      </label>
      {error ? (
        <p id="login-error" role="alert" className="text-sm font-medium text-err">
          {error}
        </p>
      ) : null}
      <Button type="submit" disabled={pending}>
        {t.submit}
      </Button>
    </form>
  );
}
