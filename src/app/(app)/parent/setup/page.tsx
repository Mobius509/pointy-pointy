import { Card, CardTitle, Checkbox, Field, PageHeader, SubmitButton } from "@/ui";
import { parentSession } from "@/server/session";
import { ActionForm } from "../ActionForm";
import { joinFamily } from "../actions";
import { SetupForm } from "./SetupForm";

export const metadata = { title: "Set up your family — Pointy Points" };

export default async function Setup() {
  const { me, household } = await parentSession();
  const askTerms = !household && !me.termsAccepted;
  return (
    <div className="mx-auto max-w-ds-form">
      <PageHeader title={household ? "Add a kid" : "Set up your family"} />
      <SetupForm hasFamily={Boolean(household)} askTerms={askTerms} />
      {!household && (
        <Card muted className="mt-8">
          <CardTitle>Joining another parent?</CardTitle>
          <p className="mb-3 text-ds-sm text-ds-text-muted">Type the invite code from their Settings instead.</p>
          <ActionForm action={joinFamily} className="flex flex-col gap-3">
            <Field label="Invite code" name="code" autoComplete="off" autoCapitalize="characters" required />
            {askTerms && (
              <Checkbox
                name="consent"
                required
                label="I'm a parent or guardian of the kids in this family, I'm 18 or over, and I agree to the Terms and Privacy Policy."
              />
            )}
            <SubmitButton variant="secondary" busy="Joining…">
              Join the family
            </SubmitButton>
          </ActionForm>
        </Card>
      )}
    </div>
  );
}
