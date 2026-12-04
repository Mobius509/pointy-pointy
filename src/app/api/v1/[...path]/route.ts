import { handle } from "@/server/api/router";

// Every /api/v1 endpoint goes through the router (src/server/api).
export const dynamic = "force-dynamic";
export const GET = handle;
export const POST = handle;
export const PATCH = handle;
export const PUT = handle;
export const DELETE = handle;
