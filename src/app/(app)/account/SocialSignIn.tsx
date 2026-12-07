import { SubmitButton } from "@/ui";
import { continueWith } from "./actions";

// "Continue with Google / Apple" — on sign-in and sign-up. (Apple's App Store
// rule 4.8 wants Apple offered wherever Google is; web matches iOS.)
export function SocialSignIn() {
  return (
    <div className="flex flex-col gap-3">
      <form action={continueWith.bind(null, "apple")}>
        <SubmitButton variant="secondary" full busy="Opening Apple…">
          Continue with Apple
        </SubmitButton>
      </form>
      <form action={continueWith.bind(null, "google")}>
        <SubmitButton variant="secondary" full busy="Opening Google…">
          Continue with Google
        </SubmitButton>
      </form>
      <p className="flex items-center gap-3 text-ds-xs text-ds-text-muted before:h-px before:flex-1 before:bg-ds-line after:h-px after:flex-1 after:bg-ds-line">
        or with email
      </p>
    </div>
  );
}
