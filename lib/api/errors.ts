/** Error thrown by the API layer (real or mock). `message` comes from the API when it sends one. */
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public errors?: Record<string, unknown>,
    /** Seconds to wait before trying again (from the Retry-After header, e.g. after 5 wrong passwords → 429). */
    public retryAfter?: number,
    /** The API's short error code (e.g. "wrong_login"): we show our own text for the ones we know. */
    public code?: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** Status 0 = the request never reached the server (offline, CORS, server down). */
export const NETWORK_ERROR = 0;
