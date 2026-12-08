"use client";
import { useCallback, useEffect, useRef, useState } from "react";

export const OPEN_TOUR_EVENT = "halden:open-tour";
const SEEN_KEY = "halden-tour-seen";

const STEPS: { title: string; body: string[] }[] = [
  {
    title: "Welcome to the Halden Router Console",
    body: [
      "Halden Credit gets free-text complaints. Each one must go to one of 8 desks. A wrong desk is a “misroute”: the complaint lands in a manual re-route queue.",
      "This console shows how well the routers do, in plain words. Use the menu at the top to move between pages.",
    ],
  },
  {
    title: "Overview: start with the baseline",
    body: [
      "One desk gets most complaints. Always picking that desk is already right most of the time. That is the baseline.",
      "Every score is shown next to the baseline, so you can see how much a router really adds.",
    ],
  },
  {
    title: "Data audit",
    body: [
      "See how complaints are spread over the desks, how long they are, and repeated text.",
      "It also shows how the data was split into training and test sets, and the learner’s own note, “My reading”.",
    ],
  },
  {
    title: "Classic model",
    body: [
      "Results for Router 1. Look at each desk: of its complaints, how many reached it (recall)?",
      "The confusion matrix shows where every test complaint went. Click a number off the diagonal to read those complaints.",
    ],
  },
  {
    title: "Router comparison",
    body: [
      "The classic model and the LLM router side by side, on the same 40 complaints (the eval-40, 5 per desk).",
      "See scores, results per desk, where the two agree, and every complaint with both answers.",
    ],
  },
  {
    title: "Confusion explorer",
    body: [
      "Pick a true desk and a predicted desk to read the real complaints the model mixed up.",
      "Reading them helps find why the model confused the two desks.",
    ],
  },
  {
    title: "Help is everywhere",
    body: [
      "Press “Explain” next to any number for a plain-word explanation with live numbers.",
      "Each page starts with “How to read this page”. The Glossary defines every term. Restart this tour any time with “Help / Tour” at the top.",
    ],
  },
];

const FOCUSABLE = 'a[href], button:not([disabled]), select, input, textarea, [tabindex]:not([tabindex="-1"])';

export default function Tour() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const returnTo = useRef<HTMLElement | null>(null);
  const [step, setStep] = useState(0);
  const [open, setOpen] = useState(false);

  const openTour = useCallback(() => {
    returnTo.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setStep(0);
    setOpen(true);
  }, []);

  const close = useCallback(() => {
    setOpen(false);
    try {
      localStorage.setItem(SEEN_KEY, "1");
    } catch {
      /* ignore */
    }
  }, []);

  // First visit: open automatically. Header button: open on event.
  useEffect(() => {
    let seen = "1";
    try {
      seen = localStorage.getItem(SEEN_KEY) ?? "";
    } catch {
      /* ignore */
    }
    if (!seen) {
      const t = window.setTimeout(openTour, 0);
      window.addEventListener(OPEN_TOUR_EVENT, openTour);
      return () => {
        window.clearTimeout(t);
        window.removeEventListener(OPEN_TOUR_EVENT, openTour);
      };
    }
    window.addEventListener(OPEN_TOUR_EVENT, openTour);
    return () => window.removeEventListener(OPEN_TOUR_EVENT, openTour);
  }, [openTour]);

  // Sync the native dialog with state; return focus when closed.
  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      d.querySelector<HTMLElement>("h2")?.focus();
    } else if (!open && d.open) {
      d.close();
      const target = returnTo.current;
      if (target && document.contains(target)) target.focus();
      else document.getElementById("main")?.focus();
    }
  }, [open]);

  // Move focus to the step heading when the step changes.
  useEffect(() => {
    if (open) dialogRef.current?.querySelector<HTMLElement>("h2")?.focus();
  }, [step, open]);

  function onKeyDown(e: React.KeyboardEvent<HTMLDialogElement>) {
    if (e.key !== "Tab") return;
    const items = Array.from(dialogRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []);
    if (items.length === 0) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === dialogRef.current?.querySelector("h2"))) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  const s = STEPS[step];
  const isLast = step === STEPS.length - 1;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="tour-title"
      aria-describedby="tour-body"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onKeyDown={onKeyDown}
      className="m-auto w-[min(36rem,calc(100vw-2rem))] max-h-[calc(100vh-2rem)] overflow-auto rounded-lg border-2 border-line bg-bg text-fg p-0"
    >
      <div className="p-5">
        <p className="text-sm text-muted font-semibold">
          Guided tour · step {step + 1} of {STEPS.length}
        </p>
        <h2 id="tour-title" tabIndex={-1} className="text-xl font-bold mt-1 mb-3">
          {s.title}
        </h2>
        <div id="tour-body" className="space-y-2">
          {s.body.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </div>
        <div className="flex flex-wrap gap-2 mt-5">
          <button type="button" className="btn" onClick={() => setStep((x) => x - 1)} disabled={step === 0}>
            Back
          </button>
          {isLast ? (
            <button type="button" className="btn btn-primary" onClick={close}>
              Finish
            </button>
          ) : (
            <button type="button" className="btn btn-primary" onClick={() => setStep((x) => x + 1)}>
              Next
            </button>
          )}
          <button type="button" className="btn ml-auto" onClick={close}>
            Skip tour
          </button>
        </div>
      </div>
    </dialog>
  );
}
