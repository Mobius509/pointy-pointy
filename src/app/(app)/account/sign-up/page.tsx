import { PageHeader } from "@/ui";
import { SocialSignIn } from "../SocialSignIn";
import { SignUpForm } from "./SignUpForm";

export const metadata = { title: "Create your account — Pointy Points" };

export default function SignUp() {
  return (
    <main className="mx-auto flex max-w-ds-form flex-col gap-4 px-6 pb-10">
      <PageHeader title="Create your account" back="/start" />
      <p className="text-ds-sm text-ds-text-muted">For parents and guardians. Kids never make an account.</p>
      <SocialSignIn />
      <SignUpForm />
    </main>
  );
}
