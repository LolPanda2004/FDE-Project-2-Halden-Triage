"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { api, useApi } from "@/lib/api";
import { fmtInt, pct } from "@/lib/format";
import type { ExampleItem, Examples } from "@/lib/types";
import { ApiStatus, Bar, Correct, HowToRead, Wrong } from "@/components/ui";
import { runLabel } from "./ModelView";

const PAGE_SIZE = 10; // the API allows at most 50
const DEFAULT_DESKS = [
  "Credit reporting",
  "Debt collection",
  "Cards",
  "Bank and transfers",
  "Mortgage",
  "Student loan",
  "Vehicle loan",
  "Other lending",
];

export default function ExploreView() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const runs = useApi(api.runs, "runs");

  const qRun = params.get("run") ?? "";
  const qTrue = params.get("true") ?? "";
  const qPred = params.get("pred") ?? "";
  const offset = Math.max(0, Number(params.get("offset") ?? 0) || 0);
  const ready = Boolean(qRun && qTrue && qPred);

  const key = `${qRun}|${qTrue}|${qPred}|${offset}`;
  const examples = useApi(ready ? () => api.examples(qRun, qTrue, qPred, PAGE_SIZE, offset) : null, key);

  function go(run: string, t: string, p: string, off: number) {
    const q = new URLSearchParams({ run, true: t, pred: p });
    if (off > 0) q.set("offset", String(off));
    router.replace(`${pathname}?${q}`, { scroll: false });
  }

  return (
    <>
      <h1 className="text-3xl font-bold mb-4">Confusion explorer</h1>
      <HowToRead>
        <p>Read these to find why the model confused the two desks.</p>
        <p>
          Pick a run, the desk the complaints really belong to (true desk), and the desk the model sent them to (predicted
          desk). Then press “Show complaints”.
        </p>
        <p>Each card shows the complaint text, both desks, and how sure the model was. You can also open this page by clicking a number in the confusion matrix.</p>
      </HowToRead>

      <ApiStatus state={runs} what="the list of runs" />
      {runs.data && (
        <PickForm
          key={`${qRun}|${qTrue}|${qPred}|${runs.data[0]?.run_id ?? ""}`}
          runs={runs.data.map((r) => ({ id: r.run_id, label: runLabel(r) }))}
          initialRun={qRun || runs.data[0]?.run_id || ""}
          initialTrue={qTrue}
          initialPred={qPred}
          onSubmit={(r, t, p) => go(r, t, p, 0)}
        />
      )}

      {ready && (
        <section aria-labelledby="results-h" className="mt-8">
          <ApiStatus
            state={examples}
            what="the complaints"
            loadingText="Loading complaints… The first time can take about 15 seconds, because the server retrains the model to find them."
          />
          <p aria-live="polite" className="sr-only">
            {examples.data && !examples.loading ? summary(examples.data, offset) : ""}
          </p>
          {examples.data && (
            <Results
              ex={examples.data}
              offset={offset}
              onPage={(off) => go(qRun, qTrue, qPred, off)}
            />
          )}
        </section>
      )}
    </>
  );
}

function PickForm({
  runs,
  initialRun,
  initialTrue,
  initialPred,
  onSubmit,
}: {
  runs: { id: string; label: string }[];
  initialRun: string;
  initialTrue: string;
  initialPred: string;
  onSubmit: (run: string, t: string, p: string) => void;
}) {
  const [run, setRun] = useState(initialRun);
  const [t, setT] = useState(initialTrue || DEFAULT_DESKS[1]);
  const [p, setP] = useState(initialPred || DEFAULT_DESKS[0]);
  const detail = useApi(run ? () => api.run(run) : null, `run-${run}`);
  const labels = detail.data?.labels ?? DEFAULT_DESKS;
  const i = labels.indexOf(t);
  const j = labels.indexOf(p);
  const cell = detail.data && i >= 0 && j >= 0 ? detail.data.confusion[i]?.[j] : undefined;

  return (
    <form
      className="card"
      onSubmit={(e) => {
        e.preventDefault();
        if (run && t && p) onSubmit(run, t, p);
      }}
    >
      <div className="grid gap-4 md:grid-cols-3">
        <div className="flex flex-col min-w-0">
          <label htmlFor="ex-run" className="font-semibold">
            Run
          </label>
          <select id="ex-run" value={run} onChange={(e) => setRun(e.target.value)}>
            {run && !runs.some((r) => r.id === run) && <option value={run}>{run}</option>}
            {runs.map((r) => (
              <option key={r.id} value={r.id}>
                {r.label}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col min-w-0">
          <label htmlFor="ex-true" className="font-semibold">
            True desk (where it belongs)
          </label>
          <select id="ex-true" value={t} onChange={(e) => setT(e.target.value)}>
            {!labels.includes(t) && <option value={t}>{t}</option>}
            {labels.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col min-w-0">
          <label htmlFor="ex-pred" className="font-semibold">
            Predicted desk (where the model sent it)
          </label>
          <select id="ex-pred" value={p} onChange={(e) => setP(e.target.value)}>
            {!labels.includes(p) && <option value={p}>{p}</option>}
            {labels.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-4">
        <button type="submit" className="btn btn-primary" disabled={!run}>
          Show complaints
        </button>
        {cell !== undefined && (
          <p className="text-muted">
            The confusion matrix has {fmtInt(cell)} {t} complaints {t === p ? "correctly sent to" : "sent to"} {p}.
          </p>
        )}
      </div>
    </form>
  );
}

function Results({ ex, offset, onPage }: { ex: Examples; offset: number; onPage: (off: number) => void }) {
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  const to = offset + ex.items.length;

  useEffect(() => {
    if (moved.current) heading.current?.focus();
    moved.current = false;
  }, [ex]);

  function page(off: number) {
    moved.current = true;
    onPage(off);
  }

  return (
    <>
      <h2 id="results-h" ref={heading} tabIndex={-1} className="text-2xl font-bold mb-2">
        {ex.true} → {ex.pred}
      </h2>
      <p className="mb-3 font-semibold">{summary(ex, offset)}</p>
      {!ex.reproduced && (
        <div className="mb-4 rounded-md border-2 border-line bg-warn-bg text-warn-fg p-3 prose-width" role="note">
          <p className="font-semibold">
            <span aria-hidden="true">ℹ </span>Note: these examples come from a retrained copy of the model.
          </p>
          <p>
            The server retrained the model to find these complaints. The copy scored {pct(ex.reproduced_accuracy)} accuracy,
            which does not exactly match the logged run. The list may differ a little from the numbers in the confusion
            matrix.
          </p>
        </div>
      )}
      <ol className="space-y-4">
        {ex.items.map((it) => (
          <ComplaintCard key={String(it.complaint_id)} it={it} />
        ))}
      </ol>
      {ex.total > PAGE_SIZE && (
        <nav aria-label="Pages of complaints" className="mt-6 flex flex-wrap items-center gap-3">
          <button type="button" className="btn" disabled={offset === 0} onClick={() => page(Math.max(0, offset - PAGE_SIZE))}>
            <span aria-hidden="true">←</span> Previous
          </button>
          <span>
            Page {Math.floor(offset / PAGE_SIZE) + 1} of {Math.ceil(ex.total / PAGE_SIZE)}
          </span>
          <button type="button" className="btn" disabled={to >= ex.total} onClick={() => page(offset + PAGE_SIZE)}>
            Next <span aria-hidden="true">→</span>
          </button>
        </nav>
      )}
    </>
  );
}

function summary(ex: Examples, offset: number) {
  if (ex.total === 0) return `No ${ex.true} complaints were sent to ${ex.pred}.`;
  const from = offset + 1;
  const to = offset + ex.items.length;
  const where = ex.true === ex.pred ? "were correctly sent there" : `were sent to ${ex.pred}`;
  return `Showing ${from}–${to} of ${fmtInt(ex.total)} complaints that belong to ${ex.true} and ${where}.`;
}

const SHORT = 600;

function ComplaintCard({ it }: { it: ExampleItem }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const long = it.narrative.length > SHORT;
  const text = long && !open ? it.narrative.slice(0, SHORT).trimEnd() + "…" : it.narrative;
  const right = it.true_desk === it.pred_desk;
  const maxProb = Math.max(...it.top3.map((x) => x.prob), 0.0001);
  return (
    <li className="card">
      <article aria-labelledby={`${id}-h`}>
        <h3 id={`${id}-h`} className="text-lg font-bold">
          Complaint {it.complaint_id}
        </h3>
        <p className="text-sm text-muted">Received {it.date_received}</p>
        <dl className="mt-2 grid gap-x-4 gap-y-1 sm:grid-cols-[12rem_1fr]">
          <dt className="font-semibold">Really belongs to</dt>
          <dd>{it.true_desk}</dd>
          <dt className="font-semibold">Model sent it to</dt>
          <dd>
            {it.pred_desk} — {right ? <Correct text="right desk" /> : <Wrong text="wrong desk" />}
          </dd>
          <dt className="font-semibold">Model confidence</dt>
          <dd>{pct(it.confidence, 0)} sure of its pick</dd>
        </dl>
        <div className="mt-3">
          <p className="font-semibold">Top 3 guesses</p>
          <ol className="mt-1 space-y-1 max-w-md">
            {it.top3.map((g) => (
              <li key={g.desk} className="grid grid-cols-[1fr_6rem] sm:grid-cols-[11rem_1fr_4rem] gap-x-2 items-center">
                <span>
                  {g.desk}
                  {g.desk === it.true_desk && <span className="text-sm"> (true desk)</span>}
                </span>
                <span className="hidden sm:block">
                  <Bar value={g.prob} max={maxProb} />
                </span>
                <span className="text-right tabular-nums">{pct(g.prob, 0)}</span>
              </li>
            ))}
          </ol>
        </div>
        <div className="mt-3 prose-width">
          <p className="font-semibold">Complaint text</p>
          <p id={`${id}-text`} className="whitespace-pre-line break-words">
            {text}
          </p>
          {long && (
            <button
              type="button"
              className="btn btn-small mt-2"
              aria-expanded={open}
              aria-controls={`${id}-text`}
              onClick={() => setOpen((o) => !o)}
            >
              {open ? "Show less" : `Show full complaint (${fmtInt(it.narrative.length)} characters)`}
            </button>
          )}
        </div>
      </article>
    </li>
  );
}
