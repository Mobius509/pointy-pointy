import * as Sentry from "@sentry/nextjs";

// Runs once when the server starts.
export async function register() {
  const { sentryOptions } = await import("./lib/sentry-options");
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { env } = await import("./lib/env");
    env(); // fail fast on missing settings
    Sentry.init(sentryOptions);
  }
  if (process.env.NEXT_RUNTIME === "edge") {
    Sentry.init(sentryOptions);
  }
}

// Errors thrown while rendering or in route handlers / server actions.
export const onRequestError = Sentry.captureRequestError;
