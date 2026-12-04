import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs/config";

const nextConfig: NextConfig = {
  reactStrictMode: true,
};

export default withSentryConfig(nextConfig, {
  org: "form-and-function-studio",
  project: "pointy-points-web",
  // Source maps (readable stack traces) upload only where the secret
  // SENTRY_AUTH_TOKEN is set — Vercel, not local builds or CI.
  authToken: process.env.SENTRY_AUTH_TOKEN,
  sourcemaps: { disable: !process.env.SENTRY_AUTH_TOKEN },
  silent: !process.env.CI,
  telemetry: false,
});
