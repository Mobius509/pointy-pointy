"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { authClient } from "@/server/session";

export type FormState = { error?: string; sent?: string } | undefined;

const text = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

export async function signUp(_: FormState, form: FormData): Promise<FormState> {
  const name = text(form, "name");
  const email = text(form, "email");
  const password = String(form.get("password") ?? "");
  if (!name || !email) return { error: "Add your name and email." };
  if (password.length < 8) return { error: "Use a password of at least 8 characters." };
  if (form.get("consent") !== "on") return { error: "Please confirm you're the parent or guardian and agree to the terms." };

  const origin = (await headers()).get("origin") ?? "";
  const db = await authClient();
  const { data, error } = await db.auth.signUp({
    email,
    password,
    options: { data: { display_name: name }, emailRedirectTo: `${origin}/account/callback?next=/parent/setup` },
  });
  if (error) return { error: error.message };
  if (data.session) redirect("/parent/setup"); // email confirmation off (e.g. local)
  return { sent: email };
}

export async function signIn(_: FormState, form: FormData): Promise<FormState> {
  const db = await authClient();
  const { error } = await db.auth.signInWithPassword({ email: text(form, "email"), password: String(form.get("password") ?? "") });
  if (error) return { error: error.message === "Invalid login credentials" ? "That email and password don't match." : error.message };
  redirect("/parent");
}

export async function signOut() {
  const db = await authClient();
  await db.auth.signOut();
  redirect("/start");
}
