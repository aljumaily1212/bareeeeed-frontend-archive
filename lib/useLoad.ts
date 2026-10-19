"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type LoadState<T> =
  | { status: "loading" }
  | { status: "error"; error: unknown }
  | { status: "success"; data: T };

type Result<T> = { key: string; at: number } & ({ status: "error"; error: unknown } | { status: "success"; data: T });

/**
 * Loads data when the page opens (and again when `key` changes or `reload()` is called).
 * Returns { state, reload, setData, updatedAt } where state is loading / error / success.
 *
 * `every` (ms) keeps the data fresh in the background: it refetches on a timer and when the tab
 * becomes visible again, without going back to "loading" (no skeleton). Used for live tracking.
 */
export function useLoad<T>(fetcher: () => Promise<T>, key = "", options: { every?: number } = {}) {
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
      (data) => !cancelled && setResult({ key: fullKey, at: Date.now(), status: "success", data }),
      (error) => !cancelled && setResult({ key: fullKey, at: Date.now(), status: "error", error }),
    );
    return () => {
      cancelled = true;
    };
  }, [fullKey]);

  // Background refresh: only replaces data that already loaded fine; a failed refresh keeps the last data.
  const { every } = options;
  useEffect(() => {
    if (!every) return;
    let cancelled = false;
    const refresh = () => {
      if (document.hidden) return; // don't call the server for a tab nobody is looking at
      fetcherRef.current().then(
        (data) =>
          !cancelled &&
          setResult((r) => (r && r.key === fullKey && r.status === "success" ? { key: fullKey, at: Date.now(), status: "success", data } : r)),
        () => {},
      );
    };
    const timer = setInterval(refresh, every);
    const onVisible = () => !document.hidden && refresh();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [every, fullKey]);

  const state: LoadState<T> = !result || result.key !== fullKey ? { status: "loading" } : result;
  /** When the shown data was last loaded (ms), or null while loading. */
  const updatedAt = result && result.key === fullKey ? result.at : null;

  const reload = useCallback(() => setTick((t) => t + 1), []);

  /** Change the loaded data locally (e.g. after a successful update) without reloading. */
  const setData = useCallback(
    (update: (data: T) => T) =>
      setResult((r) => (r && r.status === "success" ? { ...r, data: update(r.data) } : r)),
    [],
  );

  return { state, reload, setData, updatedAt };
}
