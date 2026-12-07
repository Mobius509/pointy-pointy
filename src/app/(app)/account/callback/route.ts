import { NextResponse, type NextRequest } from "next/server";
import { authClient } from "@/server/session";

// Where the "confirm your email" link and Google / Apple sign-in land: swap the
// code for a session, then on to `next` (a path on this site only). A
// cancelled or failed sign-in goes back to the sign-in page with a note.
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/parent";
  const failed = (message: string) => NextResponse.redirect(`${origin}/account/sign-in?error=${encodeURIComponent(message)}`);
  if (searchParams.get("error")) return failed("Sign-in was cancelled or didn't finish — try again.");
  if (code) {
    const { error } = await (await authClient()).auth.exchangeCodeForSession(code);
    if (error) return failed("That sign-in link didn't work — try again.");
  }
  return NextResponse.redirect(`${origin}${next.startsWith("/") && !next.startsWith("//") ? next : "/parent"}`);
}
