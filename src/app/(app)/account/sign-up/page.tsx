import { PageHeader } from "@/ui";
import { SignUpForm } from "./SignUpForm";

export const metadata = { title: "Create your account — Pointy Points" };

export default function SignUp() {
  return (
    <main className="mx-auto max-w-ds-content px-5 pb-10">
      <PageHeader title="Create your account" back="/start" />
      <SignUpForm />
    </main>
  );
}
