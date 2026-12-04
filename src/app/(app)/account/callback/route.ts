import { NextResponse, type NextRequest } from "next/server";
import { authClient } from "@/server/session";

// Where the "confirm your email" link lands: swap the code for a session,
// then on to `next` (a path on this site only).
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/parent";
  if (code) await (await authClient()).auth.exchangeCodeForSession(code);
  return NextResponse.redirect(`${origin}${next.startsWith("/") && !next.startsWith("//") ? next : "/parent"}`);
}
