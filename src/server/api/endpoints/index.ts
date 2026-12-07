import type { Endpoint } from "../endpoint";
import * as family from "./family";
import * as kids from "./kids";
import * as tasks from "./tasks";
import * as completions from "./completions";
import * as points from "./points";
import * as goals from "./goals";
import * as streaks from "./streaks";
import * as devices from "./devices";
import * as arcade from "./arcade";
import * as push from "./push";
import * as celebrations from "./celebrations";

// Every /api/v1 endpoint, keyed by its operation id (the export name).
export const ENDPOINTS = {
  ...family,
  ...kids,
  ...tasks,
  ...completions,
  ...points,
  ...goals,
  ...streaks,
  ...devices,
  ...arcade,
  ...push,
  ...celebrations,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
} satisfies Record<string, Endpoint<any, any, any, any>>;

export type Op = keyof typeof ENDPOINTS;
