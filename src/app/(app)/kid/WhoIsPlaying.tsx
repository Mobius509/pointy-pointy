"use client";

import { useState } from "react";
import { Avatar, Field, SubmitButton, cx } from "@/ui";
import { KidForm } from "./KidForm";
import { pickKid } from "./actions";

type Kid = { id: string; name: string; hasPin: boolean };

export function WhoIsPlaying({ kids }: { kids: Kid[] }) {
  const [picked, setPicked] = useState<Kid | null>(kids.length === 1 ? kids[0] : null);
  return (
    <div className="flex flex-col gap-6">
      <ul className="flex flex-wrap justify-center gap-4">
        {kids.map((k) => (
          <li key={k.id}>
            <button
              type="button"
              onClick={() => setPicked(k)}
              aria-pressed={picked?.id === k.id}
              className={cx(
                "flex flex-col items-center gap-2 rounded-ds-lg border-2 p-3 font-bold",
                picked?.id === k.id ? "border-ds-primary" : "border-transparent",
              )}
            >
              <Avatar name={k.name} size={72} />
              {k.name}
            </button>
          </li>
        ))}
      </ul>
      {picked && (
        <KidForm action={pickKid} className="flex flex-col gap-4">
          <input type="hidden" name="kidId" value={picked.id} />
          <input type="hidden" name="hasPin" value={picked.hasPin ? "1" : "0"} />
          {picked.hasPin && (
            <Field
              label={`${picked.name}, type your PIN`}
              name="pin"
              type="password"
              inputMode="numeric"
              autoComplete="off"
              maxLength={8}
              className="[&_input]:text-center [&_input]:text-ds-2xl [&_input]:tracking-[0.4em]"
              required
            />
          )}
          <SubmitButton full busy="Opening…">
            {picked.hasPin ? "Unlock" : `I'm ${picked.name}`}
          </SubmitButton>
        </KidForm>
      )}
    </div>
  );
}
