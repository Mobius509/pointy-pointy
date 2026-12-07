"use client";

import { useEffect, useState, useTransition } from "react";
import { Button, Notice } from "@/ui";
import { turnOffPush, turnOnPush } from "./push-actions";

const VAPID = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

function keyBytes(base64url: string) {
  const pad = "=".repeat((4 - (base64url.length % 4)) % 4);
  const raw = atob((base64url + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

type State = "loading" | "unsupported" | "off" | "on" | "blocked";

// Notifications on this browser: on / off. forKid: a kid's device, for the
// kid using it (their daily reminder); otherwise the signed-in parent.
export function PushSwitch({ householdId, forKid = false, onLabel, offLabel }: { householdId: string; forKid?: boolean; onLabel: string; offLabel: string }) {
  const [state, setState] = useState<State>("loading");
  const [error, setError] = useState<string>();
  const [pending, start] = useTransition();

  useEffect(() => {
    if (!VAPID || !("serviceWorker" in navigator) || !("PushManager" in window)) {
      setState("unsupported"); // eslint-disable-line react-hooks/set-state-in-effect -- the browser's abilities are only known here
      return;
    }
    if (Notification.permission === "denied") {
      setState("blocked");
      return;
    }
    navigator.serviceWorker
      .getRegistration("/sw.js")
      .then((reg) => reg?.pushManager.getSubscription())
      .then((sub) => setState(sub ? "on" : "off"))
      .catch(() => setState("off"));
  }, []);

  const turnOn = () =>
    start(async () => {
      setError(undefined);
      try {
        const reg = await navigator.serviceWorker.register("/sw.js");
        await navigator.serviceWorker.ready;
        const permission = await Notification.requestPermission();
        if (permission !== "granted") {
          setState(permission === "denied" ? "blocked" : "off");
          return;
        }
        const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(VAPID!) }));
        const r = await turnOnPush(householdId, sub.toJSON(), forKid);
        if (!r.ok) setError(r.error);
        else setState("on");
      } catch {
        setError("Couldn't turn on notifications in this browser.");
      }
    });

  const turnOff = () =>
    start(async () => {
      setError(undefined);
      const reg = await navigator.serviceWorker.getRegistration("/sw.js");
      const sub = await reg?.pushManager.getSubscription();
      if (sub) {
        await turnOffPush(sub.endpoint);
        await sub.unsubscribe();
      }
      setState("off");
    });

  if (state === "loading") return null;
  if (state === "unsupported")
    return <p className="text-ds-sm text-ds-text-muted">{VAPID ? "This browser can't show notifications. On iPhone, add Pointy Points to the Home Screen first." : "Notifications aren't set up on this server yet."}</p>;
  if (state === "blocked") return <p className="text-ds-sm text-ds-text-muted">Notifications are blocked for this site — allow them in the browser&apos;s settings.</p>;
  return (
    <div className="flex flex-col items-start gap-2">
      <p className="text-ds-sm">{state === "on" ? onLabel : offLabel}</p>
      <Button size="sm" variant={state === "on" ? "secondary" : "primary"} disabled={pending} onClick={state === "on" ? turnOff : turnOn}>
        {pending ? "One moment…" : state === "on" ? "Turn off" : "Turn on"}
      </Button>
      {error && <Notice tone="danger">{error}</Notice>}
    </div>
  );
}
