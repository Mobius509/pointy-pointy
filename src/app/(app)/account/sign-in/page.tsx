import { Notice, PageHeader } from "@/ui";
import { SocialSignIn } from "../SocialSignIn";
import { SignInForm } from "./SignInForm";

export const metadata = { title: "Sign in — Pointy Points" };

export default async function SignIn({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <main className="mx-auto flex max-w-ds-form flex-col gap-4 px-6 pb-10">
      <PageHeader title="Sign in" back="/start" />
      {error && <Notice tone="danger">{error}</Notice>}
      <SocialSignIn />
      <SignInForm />
    </main>
  );
}
