import { Field, PageHeader, SubmitButton } from "@/ui";
import { KidForm } from "../KidForm";
import { join } from "../actions";

export const metadata = { title: "Join your family — Pointy Points" };

export default function Join() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-ds-content flex-col px-5 pb-10">
      <PageHeader title="Join your family" back="/start" />
      <div aria-hidden className="mb-6 flex h-40 items-center justify-center rounded-ds-xl bg-ds-muted text-ds-sm text-ds-text-muted">
        Friendly illustration
      </div>
      <p className="mb-4 text-ds-lg text-ds-text-muted">Ask a grown-up for the code on their phone.</p>
      <KidForm action={join} className="flex flex-col gap-4">
        <Field
          label="Code"
          name="code"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          placeholder="K7MX 42QP"
          className="[&_input]:text-center [&_input]:font-mono [&_input]:text-ds-2xl [&_input]:tracking-[0.2em]"
          required
        />
        <SubmitButton full busy="Joining…">
          Join
        </SubmitButton>
      </KidForm>
    </main>
  );
}
