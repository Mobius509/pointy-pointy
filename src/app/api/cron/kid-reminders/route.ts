import { NextResponse } from "next/server";
import { runDueReminders } from "@/server/services/push";

// The new app's daily kid reminders. Call every 15 minutes with
// `Authorization: Bearer $CRON_SECRET` (Vercel Cron sends it when
// CRON_SECRET is set). Repeat runs are harmless.
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json(await runDueReminders());
}

export const POST = GET;
