import { Button, PageHeader } from "@/ui";
import { parentHousehold } from "@/server/session";
import { PairingCode } from "./PairingCode";

export const metadata = { title: "Pair a kid's device — Pointy Points" };

export default async function Pair() {
  await parentHousehold();
  return (
    <div className="mx-auto max-w-ds-form">
      <PageHeader title="Pair a kid's device" back="/parent/settings" />
      <div className="flex flex-col gap-5">
        <p className="text-ds-md text-ds-text-muted">
          On your kid&apos;s tablet or phone, open Pointy Points and choose &ldquo;This is my kid&apos;s device&rdquo;. Then type the code.
        </p>
        <PairingCode />
        <Button href="/parent" variant="secondary" full>
          Done
        </Button>
      </div>
    </div>
  );
}
