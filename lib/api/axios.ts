import axios, { AxiosError, type AxiosResponse } from "axios";
import { API_URL } from "../config";
import { clearSession, getToken } from "../auth";
import { ApiError, NETWORK_ERROR } from "./errors";
import type { ApiEnvelope } from "./types";

/** Endpoints that do NOT need a token. Every other request gets "Authorization: Bearer <token>". */
const PUBLIC_PATHS = ["/auth/login", "/auth/register", "/public/"];

export const http = axios.create({
  baseURL: API_URL,
  timeout: 20_000,
});

// ---------- Request interceptor: attach the token ----------
http.interceptors.request.use((config) => {
  const isPublic = PUBLIC_PATHS.some((p) => config.url?.startsWith(p));
  const token = getToken();
  if (!isPublic && token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// ---------- Response interceptor: unwrap { success, data } and normalise errors ----------
http.interceptors.response.use(
  (res: AxiosResponse<ApiEnvelope<unknown>>) => {
    const body = res.data;
    if (body && body.success === false) {
      throw new ApiError(res.status, body.message, body.errors);
    }
    // Pages receive only `data`, never the envelope.
    return { ...res, data: body?.success ? body.data : body };
  },
  (err: AxiosError<ApiEnvelope<unknown>>) => {
    if (!err.response) {
      throw new ApiError(NETWORK_ERROR, "");
    }
    const { status, data } = err.response;
    if (status === 401) {
      // Clearing the session makes the dashboard layout send the user to /login.
      clearSession();
    }
    const message = data && data.success === false ? data.message : "";
    const errors = data && data.success === false ? data.errors : undefined;
    throw new ApiError(status, message, errors);
  },
);
