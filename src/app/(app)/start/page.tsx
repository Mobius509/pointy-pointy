import { Button } from "@/ui";

export const metadata = { title: "Welcome — Pointy Points" };

export default function Start() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-ds-content flex-col gap-6 px-5 pb-10 pt-16">
      <div aria-hidden className="flex h-52 items-center justify-center rounded-ds-xl bg-ds-muted text-ds-sm text-ds-text-muted">
        Illustration
      </div>
      <div className="space-y-3">
        <h1 className="text-ds-3xl font-bold">Pointy Points</h1>
        <p className="text-ds-lg text-ds-text-muted">
          Chores, points and rewards for the whole family. Kids tick things off; you approve; points add up to goals.
        </p>
      </div>
      <div className="mt-auto flex flex-col gap-3">
        <Button href="/account/sign-up" full>
          Create a family account
        </Button>
        <Button href="/account/sign-in" variant="secondary" full>
          I have an account — sign in
        </Button>
        <Button href="/kid/join" variant="quiet" full>
          This is my kid&apos;s device
        </Button>
      </div>
    </main>
  );
}
