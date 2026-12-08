"use client";
import { useEffect, useId, useRef, useState } from "react";
import type { ApiState } from "@/lib/api";
import { API_BASE } from "@/lib/api";

/** "Explain this" disclosure. Esc closes and returns focus to the button. */
export function Explain({ label, children }: { label: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const btn = useRef<HTMLButtonElement>(null);
  const wrap = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onDown(e: MouseEvent) {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  return (
    <div
      ref={wrap}
      className="inline-block align-middle"
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          e.stopPropagation();
          setOpen(false);
          btn.current?.focus();
        }
      }}
    >
      <button
        ref={btn}
        type="button"
        className="btn btn-small"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
      >
        <span aria-hidden="true">?</span> Explain<span className="sr-only"> {label}</span>
      </button>
      <div
        id={id}
        hidden={!open}
        className="mt-2 block max-w-prose rounded-md border-2 border-line bg-bg p-3 text-base font-normal text-fg shadow-md"
      >
        <p className="font-semibold mb-1">{label}</p>
        <div className="space-y-2">{children}</div>
      </div>
    </div>
  );
}

/** Collapsible "How to read this page". */
export function HowToRead({ children }: { children: React.ReactNode }) {
  return (
    <details open className="card mb-6">
      <summary>How to read this page</summary>
      <div className="mt-3 space-y-2 prose-width">{children}</div>
    </details>
  );
}

export const START_CMD = String.raw`.venv\Scripts\python.exe -m uvicorn console.api.main:app --port 8000`;

/** Live region for loading + friendly error with retry. */
export function ApiStatus<T>({
  state,
  what,
  loadingText,
}: {
  state: ApiState<T>;
  what: string;
  loadingText?: string;
}) {
  return (
    <>
      <div aria-live="polite" className="min-h-0">
        {state.loading && <p className="my-3 text-muted">{loadingText ?? `Loading ${what}…`}</p>}
      </div>
      {state.error && (
        <div role="alert" className="my-4 rounded-md border-2 border-bad bg-bad-bg p-4 text-fg">
          <p className="font-bold">
            <span aria-hidden="true">⚠ </span>Could not load {what}.
          </p>
          <p className="mt-1">{state.error.message}</p>
          {state.error.status === null ? (
            <>
              <p className="mt-2">
                The console needs its API server at <code>{API_BASE}</code>. To start it, open a terminal in the{" "}
                <code>halden-triage</code> folder and run:
              </p>
              <pre className="mt-2 overflow-x-auto rounded bg-bg p-2 text-sm border border-hair" tabIndex={0} aria-label="Command to start the API">
                <code>{START_CMD}</code>
              </pre>
            </>
          ) : null}
          <button type="button" className="btn mt-3" onClick={state.retry}>
            Retry
          </button>
        </div>
      )}
    </>
  );
}

/** A horizontal bar. Decorative: the value is always written next to it as text. */
export function Bar({ value, max, alt = false, label }: { value: number; max: number; alt?: boolean; label?: string }) {
  const w = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  return (
    <span
      aria-hidden="true"
      title={label}
      className="inline-block h-3 w-full min-w-16 rounded-sm bg-track align-middle border border-line overflow-hidden"
    >
      <span className={"block h-full " + (alt ? "bg-bar-alt" : "bg-bar")} style={{ width: `${w}%` }} />
    </span>
  );
}

/** Table wrapper that scrolls inside a labelled, focusable region on narrow screens. */
export function TableScroll({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div role="region" aria-label={label} tabIndex={0} className="relative overflow-x-auto max-w-full">
      {children}
    </div>
  );
}

/** Right / wrong markers that never rely on colour alone. */
export function Correct({ text = "correct" }: { text?: string }) {
  return (
    <span className="inline-flex items-center gap-1 font-semibold text-good">
      <span aria-hidden="true">✓</span>
      {text}
    </span>
  );
}
export function Wrong({ text = "wrong" }: { text?: string }) {
  return (
    <span className="inline-flex items-center gap-1 font-semibold text-bad">
      <span aria-hidden="true">✗</span>
      {text}
    </span>
  );
}

export function Stat({
  label,
  value,
  sub,
  explain,
  level = 3,
}: {
  label: string;
  value: React.ReactNode;
  sub?: React.ReactNode;
  explain?: React.ReactNode;
  level?: 3 | 4 | 5;
}) {
  const H = level === 5 ? "h5" : level === 4 ? "h4" : "h3";
  return (
    <div className="card">
      <H className="text-base font-semibold text-muted">{label}</H>
      <p className="text-3xl font-bold my-1">{value}</p>
      {sub && <p className="text-base">{sub}</p>}
      {explain && (
        <div className="mt-2">
          <Explain label={label}>{explain}</Explain>
        </div>
      )}
    </div>
  );
}
