import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { env } from "@/lib/env";
import type { Database } from "./types";

export type Db = SupabaseClient<Database>;

// The database as the person making the request: the iOS app sends its
// access token (Authorization: Bearer …), the web app its sign-in cookie.
// Row-level security applies either way.
export async function dbForRequest(req: Request): Promise<{ db: Db; token: string | undefined }> {
  const { NEXT_PUBLIC_SUPABASE_URL: url, NEXT_PUBLIC_SUPABASE_ANON_KEY: anon } = env();
  const token = req.headers.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (token) {
    const db = createClient<Database>(url, anon, {
      global: { headers: { Authorization: `Bearer ${token}` } },
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
    return { db, token };
  }
  const store = await cookies();
  const db = createServerClient<Database>(url, anon, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          for (const { name, value, options } of list) store.set(name, value, options);
        } catch {
          // read-only in some contexts; the session refreshes on the next request
        }
      },
    },
  });
  return { db, token: undefined };
}

// Full access, bypassing row-level security. Only for the few jobs that
// must write what no family member may (streak rewards, billing webhooks,
// cron). Every use is listed in docs/overhaul/PLAN.md → "Admin key uses".
export function serviceDb(): Db {
  const { NEXT_PUBLIC_SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: key } = env();
  return createClient<Database>(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
