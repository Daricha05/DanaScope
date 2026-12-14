"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { addTeamMember, removeTeamMember } from "@/server/admin";
import { login, logout, requireUser } from "@/server/auth";

/** Formulaires du back-office (Server Actions). */

export type FormState = { error?: string; ok?: boolean };

const field = (form: FormData, name: string) => {
  const value = form.get(name);
  return typeof value === "string" ? value : "";
};

async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

export async function loginAction(_: FormState, form: FormData): Promise<FormState> {
  const result = await login(field(form, "email"), field(form, "password"), await clientIp());
  if (!result.ok) return { error: result.code };
  redirect("/admin");
}

export async function logoutAction(): Promise<void> {
  await logout();
  redirect("/admin/login");
}

export async function addMemberAction(_: FormState, form: FormData): Promise<FormState> {
  await requireUser();
  const result = await addTeamMember({
    email: field(form, "email"),
    name: field(form, "name"),
    password: field(form, "password"),
  });
  if (!result.ok) return { error: result.code };
  revalidatePath("/admin/equipe");
  return { ok: true };
}

export async function removeMemberAction(_: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser();
  const result = await removeTeamMember(field(form, "id"), user.id);
  if (!result.ok) return { error: result.code };
  revalidatePath("/admin/equipe");
  return { ok: true };
}
