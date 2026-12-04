import Link from "next/link";
import { AuthShell } from "../_components/AuthShell";
import { SignInForm } from "./_form";

export const metadata = { title: "Sign in — Pointy Points" };

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; confirm?: string }>;
}) {
  const params = await searchParams;
  return (
    <AuthShell showSignInLink={false}>
      <div className="w-full max-w-md rounded-[36px] bg-white p-7">
        <h1 className="text-[28px] font-medium leading-[30px] text-pp-primary">
          Welcome back
        </h1>
        <p className="mt-2 text-[15px] text-pp-primary/80">
          Sign in to manage your family&apos;s tasks and points.
        </p>
        {params.confirm && (
          <p className="mt-3 rounded-xl bg-amber-50 ring-1 ring-amber-200 px-3 py-2 text-sm text-amber-900">
            Family created! Check your inbox to confirm your email, then sign
            in here.
          </p>
        )}
        <SignInForm next={params.next ?? ""} />
        <p className="mt-5 text-center text-[15px] text-pp-primary/80">
          New here?{" "}
          <Link
            href="/sign-up"
            className="font-medium text-pp-accent underline underline-offset-4"
          >
            Create a family
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
