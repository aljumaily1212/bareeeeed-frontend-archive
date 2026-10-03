"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type LoadState<T> =
  | { status: "loading" }
  | { status: "error"; error: unknown }
  | { status: "success"; data: T };

type Result<T> = { key: string } & ({ status: "error"; error: unknown } | { status: "success"; data: T });

/**
 * Loads data when the page opens (and again when `key` changes or `reload()` is called).
 * Returns { state, reload, setData } where state is loading / error / success.
 */
export function useLoad<T>(fetcher: () => Promise<T>, key = "") {
  const fetcherRef = useRef(fetcher);
  useEffect(() => {
    fetcherRef.current = fetcher;
  });

  const [tick, setTick] = useState(0);
  const fullKey = `${key}#${tick}`;
  const [result, setResult] = useState<Result<T> | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetcherRef.current().then(
      (data) => !cancelled && setResult({ key: fullKey, status: "success", data }),
      (error) => !cancelled && setResult({ key: fullKey, status: "error", error }),
    );
    return () => {
      cancelled = true;
    };
  }, [fullKey]);

  const state: LoadState<T> = !result || result.key !== fullKey ? { status: "loading" } : result;

  const reload = useCallback(() => setTick((t) => t + 1), []);

  /** Change the loaded data locally (e.g. after a successful update) without reloading. */
  const setData = useCallback(
    (update: (data: T) => T) =>
      setResult((r) => (r && r.status === "success" ? { ...r, data: update(r.data) } : r)),
    [],
  );

  return { state, reload, setData };
}
