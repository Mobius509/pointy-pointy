import "server-only";
import type { Db } from "@/server/db/client";
import { ApiError, must } from "@/server/api/errors";
import { effectivePlan, featuresFor, type Entitlement, type PlanFeatures } from "@/server/domain/plans";

// The family a kid belongs to — and proof the caller can see it (row-level
// security hides other families' kids, so they come back "not found").
export async function kidHousehold(db: Db, kidId: string) {
  const kid = must(await db.from("kids").select("id, household_id, households(timezone)").eq("id", kidId).maybeSingle());
  return { householdId: kid.household_id, timezone: kid.households?.timezone ?? "UTC" };
}

export async function householdTimezone(db: Db, householdId: string): Promise<string> {
  return must(await db.from("households").select("timezone").eq("id", householdId).maybeSingle()).timezone;
}

export async function planOf(db: Db, householdId: string) {
  const { data, error } = await db
    .from("entitlements")
    .select("plan, status, current_period_end")
    .eq("household_id", householdId)
    .maybeSingle();
  if (error) throw new ApiError("internal", "Couldn't load the plan");
  const e = data as Entitlement | null;
  return {
    plan: effectivePlan(e),
    status: e?.status ?? "active",
    renewsOrEndsAt: e?.current_period_end ?? null,
    features: featuresFor(e) satisfies PlanFeatures,
  };
}

export function upgrade(check: { ok: true } | { ok: false; reason: string }) {
  if (!check.ok) throw new ApiError("upgrade_required", check.reason);
}
