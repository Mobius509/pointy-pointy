import { PageHeader } from "@/ui";
import { SignInForm } from "./SignInForm";

export const metadata = { title: "Sign in — Pointy Points" };

export default function SignIn() {
  return (
    <main className="mx-auto max-w-ds-content px-5 pb-10">
      <PageHeader title="Sign in" back="/start" />
      <SignInForm />
    </main>
  );
}
