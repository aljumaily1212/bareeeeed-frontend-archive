// Import the API from here in every page: `import { api } from "@/lib/api"`.
// It switches between the fake backend and the real one with NEXT_PUBLIC_USE_MOCK.

import { USE_MOCK } from "../config";
import { httpApi } from "./http";
import { mockApi } from "./mock";

export const api = USE_MOCK ? mockApi : httpApi;

export { ApiError } from "./errors";
export type * from "./types";
