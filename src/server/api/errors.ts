// API errors: one shape for every failure, { error: { code, message } },
// with the HTTP status that fits. Database errors (SQLSTATE codes from the
// server functions and constraints) are translated here.

export type ApiErrorCode =
  | "unauthenticated"
  | "forbidden"
  | "not_found"
  | "conflict"
  | "invalid"
  | "rate_limited"
  | "upgrade_required"
  | "internal";

const STATUS: Record<ApiErrorCode, number> = {
  unauthenticated: 401,
  forbidden: 403,
  not_found: 404,
  conflict: 409,
  invalid: 400,
  rate_limited: 429,
  upgrade_required: 402,
  internal: 500,
};

export class ApiError extends Error {
  readonly status: number;
  constructor(
    readonly code: ApiErrorCode,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
    this.status = STATUS[code];
  }
}

type PgError = { code?: string; message?: string; details?: string | null };

// SQLSTATE → API error. Messages from our own functions are written for
// people and pass through; anything else gets a plain message.
export function fromDbError(e: PgError): ApiError {
  const msg = e.message ?? "Something went wrong";
  switch (e.code) {
    case "42501":
      return new ApiError("forbidden", msg.startsWith("new row violates") ? "You can't do that." : msg);
    case "P0002":
    case "PGRST116": // .single() found nothing
      return new ApiError("not_found", e.code === "PGRST116" ? "Not found" : msg);
    case "55000":
      return new ApiError("conflict", msg);
    case "23505":
      return new ApiError("conflict", "That's already been done.");
    case "23503":
      return new ApiError("invalid", msg.includes("violates foreign key") ? "That doesn't belong to this family." : msg);
    case "22023":
    case "23514":
    case "22P02":
      return new ApiError("invalid", e.code === "22023" ? msg : "Some of that isn't valid.");
    case "P0003":
      return new ApiError("rate_limited", msg);
    default:
      return new ApiError("internal", "Something went wrong — try again.", { code: e.code });
  }
}

// Unwrap a Supabase result: the data, or throw the translated error.
export function must<T>(result: { data: T; error: PgError | null }): NonNullable<T> {
  if (result.error) throw fromDbError(result.error);
  if (result.data === null || result.data === undefined) throw new ApiError("not_found", "Not found");
  return result.data;
}

// An update patch without the fields left out (undefined), keeping types.
export function compact<T extends Record<string, unknown>>(o: T): { [K in keyof T]?: Exclude<T[K], undefined> } {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as { [K in keyof T]?: Exclude<T[K], undefined> };
}
