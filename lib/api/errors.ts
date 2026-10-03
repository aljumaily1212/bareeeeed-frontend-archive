/** Error thrown by the API layer (real or mock). `message` comes from the API when it sends one. */
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public errors?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** Status 0 = the request never reached the server (offline, CORS, server down). */
export const NETWORK_ERROR = 0;
