import { PageHeader } from "@/ui";
import { parentSession } from "@/server/session";
import { SetupForm } from "./SetupForm";

export const metadata = { title: "Set up your family — Pointy Points" };

export default async function Setup() {
  const { me, household } = await parentSession();
  return (
    <div className="mx-auto max-w-ds-form">
      <PageHeader title={household ? "Add a kid" : "Set up your family"} />
      <SetupForm hasFamily={Boolean(household)} askTerms={!household && !me.termsAccepted} />
    </div>
  );
}
