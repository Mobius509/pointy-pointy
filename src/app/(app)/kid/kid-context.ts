import "server-only";
import { call } from "@/server/api/call";
import { currentKidId, deviceSession } from "@/server/session";

// The paired family, and which kid is using the device (null: ask "Who's playing?").
export async function kidContext() {
  const { household } = await deviceSession();
  const detail = await call("getHousehold", { params: { householdId: household.id } });
  const id = await currentKidId();
  const kid = detail.kids.find((k) => k.id === id) ?? null;
  return { household, detail, kid };
}
