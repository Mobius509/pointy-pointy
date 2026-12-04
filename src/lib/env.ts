import { z } from "zod";

// Every setting the server reads, checked once at startup (see
// src/instrumentation.ts) so a missing or malformed one fails loudly with
// its name — never a confusing error deep in a request. Values are never
// logged.
const schema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  KID_TOKEN_SECRET: z.string().min(32, "should be at least 32 characters"),
  CRON_SECRET: z.string().min(16).optional(),
  // Error reports (optional: off without it). Not a secret.
  NEXT_PUBLIC_SENTRY_DSN: z.url().optional(),
  SENTRY_AUTH_TOKEN: z.string().min(1).optional(),
  // Web push (optional: no push without them).
  NEXT_PUBLIC_VAPID_PUBLIC_KEY: z.string().min(1).optional(),
  VAPID_PRIVATE_KEY: z.string().min(1).optional(),
  VAPID_SUBJECT: z.string().min(1).optional(),
  // iOS push (optional).
  APNS_TEAM_ID: z.string().min(1).optional(),
  APNS_KEY_ID: z.string().min(1).optional(),
  APNS_KEY: z.string().min(1).optional(),
  APNS_BUNDLE_ID: z.string().min(1).optional(),
});

export type Env = z.infer<typeof schema>;

let cached: Env | undefined;

export function env(): Env {
  if (cached) return cached;
  // A blank value (`FOO=`) counts as not set.
  const values = Object.fromEntries(Object.entries(process.env).filter(([, v]) => v !== ""));
  const parsed = schema.safeParse(values);
  if (!parsed.success) {
    const problems = parsed.error.issues.map((i) => `  ${i.path.join(".")}: ${i.message}`).join("\n");
    throw new Error(`Missing or invalid settings (check .env.local / Vercel):\n${problems}`);
  }
  cached = parsed.data;
  return cached;
}
