/* eslint-disable @next/next/no-img-element */
import type { KidProfile } from "@/lib/v2/data";
import { avatarSrc } from "@/lib/avatar";
import {
  createKidAction,
  deleteKidAction,
  resetKidPinAction,
  updateKidAction,
} from "../_actions/kids";
import { AvatarPicker } from "../../_components/AvatarPicker";

// Settings sub-card for managing kids (create / edit / reset PIN / delete).
// Existing kids come first; "Add a kid" is collapsed below as an opt-in
// expandable section so the page leads with the more common task (edit).
export function KidsAdmin({
  slug,
  kids,
  initials,
}: {
  slug: string;
  kids: KidProfile[];
  // High score initials per kid (set, or the default first + last initial).
  initials: Record<string, string>;
}) {
  return (
    <div className="space-y-4">
      <section>
        {kids.length === 0 ? (
          <p className="kid-body opacity-70">
            No kids yet — add one below to get started.
          </p>
        ) : (
          <ul className="divide-y divide-kid-track">
            {kids.map((k) => (
              <li
                key={k.id}
                className="min-w-0 py-4 first:pt-0"
              >
                <form
                  action={updateKidAction}
                  className="grid grid-cols-1 gap-3"
                >
                  <input type="hidden" name="slug" value={slug} />
                  <input type="hidden" name="id" value={k.id} />
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={avatarSrc(k.avatar_emoji)}
                      alt=""
                      aria-hidden
                      className="w-14 h-14 object-contain flex-shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <label className="label" htmlFor={`kid-name-${k.id}`}>
                        Name
                      </label>
                      <input
                        id={`kid-name-${k.id}`}
                        name="name"
                        defaultValue={k.name}
                        required
                        maxLength={40}
                        className="input w-full"
                      />
                    </div>
                    <div className="w-20 flex-shrink-0">
                      <label className="label" htmlFor={`kid-initials-${k.id}`} title="Shown beside their high scores">
                        Initials
                      </label>
                      <input
                        id={`kid-initials-${k.id}`}
                        name="initials"
                        defaultValue={initials[k.id] ?? ""}
                        maxLength={3}
                        autoCapitalize="characters"
                        className="input w-full text-center font-bold tracking-widest uppercase"
                      />
                    </div>
                  </div>
                  <div className="min-w-0">
                    <label className="label">Avatar</label>
                    <AvatarPicker defaultValue={k.avatar_emoji} bleed />
                  </div>
                  <div>
                    <button type="submit" className="kid-btn">
                      Save
                    </button>
                  </div>
                </form>

                <details className="mt-3">
                  <summary className="kid-body cursor-pointer font-medium">
                    Reset PIN
                  </summary>
                  <form
                    action={resetKidPinAction}
                    className="mt-2 grid gap-2 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
                  >
                    <input type="hidden" name="slug" value={slug} />
                    <input type="hidden" name="id" value={k.id} />
                    <div>
                      <label className="label">New PIN</label>
                      <input
                        name="pin"
                        type="password"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        minLength={4}
                        maxLength={8}
                        required
                        className="input"
                      />
                    </div>
                    <div>
                      <label className="label">Confirm</label>
                      <input
                        name="confirm_pin"
                        type="password"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        minLength={4}
                        maxLength={8}
                        required
                        className="input"
                      />
                    </div>
                    <button type="submit" className="kid-btn">
                      Reset
                    </button>
                  </form>
                </details>

                <form action={deleteKidAction} className="mt-3">
                  <input type="hidden" name="slug" value={slug} />
                  <input type="hidden" name="id" value={k.id} />
                  <button
                    type="submit"
                    className="text-[14px] font-medium text-rose-600 underline underline-offset-4"
                  >
                    Delete kid (also removes their history)
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="border-t border-kid-track pt-4">
        <details className="group">
          <summary className="kid-btn-quiet cursor-pointer list-none [&::-webkit-details-marker]:hidden">
            + Add a kid
          </summary>
          <p className="kid-body mt-4 opacity-70">
            Each kid gets their own PIN to unlock their checklist.
          </p>
          <form
            action={createKidAction}
            className="mt-4 grid grid-cols-1 gap-4"
          >
            <input type="hidden" name="slug" value={slug} />
            <div className="grid gap-3 sm:grid-cols-3 min-w-0">
              <div className="min-w-0">
                <label className="label" htmlFor="kid-new-name">
                  Name
                </label>
                <input
                  id="kid-new-name"
                  name="name"
                  required
                  maxLength={40}
                  className="input w-full"
                  placeholder="Sam"
                />
              </div>
              <div className="min-w-0">
                <label className="label" htmlFor="kid-new-pin">
                  PIN (4–8 digits)
                </label>
                <input
                  id="kid-new-pin"
                  name="pin"
                  type="password"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  minLength={4}
                  maxLength={8}
                  required
                  className="input w-full"
                />
              </div>
              <div className="min-w-0">
                <label className="label" htmlFor="kid-new-pin2">
                  Confirm PIN
                </label>
                <input
                  id="kid-new-pin2"
                  name="confirm_pin"
                  type="password"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  minLength={4}
                  maxLength={8}
                  required
                  className="input w-full"
                />
              </div>
            </div>
            <div className="min-w-0">
              <label className="label">Avatar</label>
              <AvatarPicker bleed />
            </div>
            <div>
              <button type="submit" className="kid-btn">
                Add kid
              </button>
            </div>
          </form>
        </details>
      </section>
    </div>
  );
}
