import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { env } from "@/lib/env";
import type { Database } from "@/server/db/types";
import { call } from "@/server/api/call";
import { ApiError } from "@/server/api/errors";

// The new web app's sign-in session (Supabase Auth, in cookies) and who's
// using it: a parent account or a paired kid device.

export async function authClient() {
  const { NEXT_PUBLIC_SUPABASE_URL: url, NEXT_PUBLIC_SUPABASE_ANON_KEY: anon } = env();
  const store = await cookies();
  return createServerClient<Database>(url, anon, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          for (const { name, value, options } of list) store.set(name, value, options);
        } catch {
          // a server component can't set cookies; the proxy refreshes them
        }
      },
    },
  });
}

async function me() {
  try {
    return await call("getMe");
  } catch (e) {
    if (e instanceof ApiError && e.code === "unauthenticated") return null;
    throw e;
  }
}

// A signed-in parent, and their family (null until they've set one up).
export async function parentSession() {
  const m = await me();
  if (!m) redirect("/account/sign-in");
  if (m.kind === "device") redirect("/kid");
  return { me: m, household: m.households[0] ?? null };
}

// …for pages that need the family to exist.
export async function parentHousehold() {
  const s = await parentSession();
  if (!s.household) redirect("/parent/setup");
  return { me: s.me, household: s.household };
}

// A paired kid device, and its family.
export async function deviceSession() {
  const m = await me();
  if (!m || m.kind !== "device" || !m.households[0]) redirect("/kid/join");
  return { me: m, household: m.households[0] };
}

// Which kid is using a device right now (picked on "Who's playing?").
export const KID_COOKIE = "pp_kid";
export async function currentKidId(): Promise<string | null> {
  return (await cookies()).get(KID_COOKIE)?.value ?? null;
}
export async function setCurrentKid(kidId: string | null) {
  const store = await cookies();
  if (kidId) store.set(KID_COOKIE, kidId, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 30 });
  else store.delete(KID_COOKIE);
}
