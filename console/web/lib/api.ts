"use client";
// Small typed client for the Halden Router Console API.
import { useCallback, useEffect, useState } from "react";
import type { Audit, Budget, Compare, Examples, Overview, RunDetail, RunSummary } from "./types";

export const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000";
export const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK === "1";

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number | null,
  ) {
    super(message);
  }
}

async function get<T>(path: string): Promise<T> {
  if (USE_MOCK) {
    const { mockGet } = await import("./mock");
    return (await mockGet(path)) as T;
  }
  let res: Response;
  try {
    res = await fetch(API_BASE + path, { headers: { Accept: "application/json" } });
  } catch {
    throw new ApiError(`Could not reach the API at ${API_BASE}.`, null);
  }
  if (!res.ok) {
    let detail = "";
    try {
      const body = await res.json();
      detail = typeof body?.detail === "string" ? body.detail : "";
    } catch {
      /* ignore */
    }
    throw new ApiError(`The API answered with error ${res.status}${detail ? `: ${detail}` : ""}.`, res.status);
  }
  return (await res.json()) as T;
}

export const api = {
  health: () => get<{ ok: boolean }>("/api/health"),
  overview: () => get<Overview>("/api/overview"),
  audit: () => get<Audit>("/api/audit"),
  runs: () => get<RunSummary[]>("/api/runs"),
  run: (id: string) => get<RunDetail>(`/api/runs/${encodeURIComponent(id)}`),
  examples: (id: string, trueDesk: string, predDesk: string, limit = 10, offset = 0) =>
    get<Examples>(
      `/api/runs/${encodeURIComponent(id)}/examples?` +
        new URLSearchParams({ true: trueDesk, pred: predDesk, limit: String(limit), offset: String(offset) }),
    ),
  budget: () => get<Budget>("/api/budget"),
  compare: () => get<Compare>("/api/compare"),
};

export interface ApiState<T> {
  data: T | null;
  error: ApiError | null;
  loading: boolean;
  retry: () => void;
}

/** Runs `fn` on the client. Pass `null` as fn to skip. Re-runs when `key` changes. */
export function useApi<T>(fn: (() => Promise<T>) | null, key: string): ApiState<T> {
  const [attempt, setAttempt] = useState(0);
  const reqKey = fn ? `${key}#${attempt}` : null;
  const [result, setResult] = useState<{ key: string | null; data: T | null; error: ApiError | null }>({
    key: null,
    data: null,
    error: null,
  });

  useEffect(() => {
    if (!fn || !reqKey) return;
    let cancelled = false;
    fn().then(
      (d) => {
        if (!cancelled) setResult({ key: reqKey, data: d, error: null });
      },
      (e: unknown) => {
        if (!cancelled)
          setResult({ key: reqKey, data: null, error: e instanceof ApiError ? e : new ApiError(String(e), null) });
      },
    );
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reqKey]);

  const retry = useCallback(() => setAttempt((a) => a + 1), []);
  const loading = reqKey !== null && result.key !== reqKey;
  return {
    data: result.data,
    error: loading ? null : result.error,
    loading,
    retry,
  };
}
