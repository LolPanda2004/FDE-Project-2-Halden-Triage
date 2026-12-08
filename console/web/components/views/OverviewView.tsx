"use client";
import Link from "next/link";
import { api, useApi } from "@/lib/api";
import { fmtDate, fmtInt, oneDecimal, pct, points } from "@/lib/format";
import type { Overview, RouterSummary } from "@/lib/types";
import { ApiStatus, Bar, Explain, HowToRead, Stat, TableScroll } from "@/components/ui";
import { useState } from "react";

export default function OverviewView() {
  const state = useApi(api.overview, "overview");
  const o = state.data;
  return (
    <>
      <h1 className="text-3xl font-bold mb-4">Overview</h1>
      <HowToRead>
        <p>Start with the baseline: the score you get by always picking the biggest desk. It needs no model at all.</p>
        <p>Then look at each router. A router is only useful by how much it beats the baseline.</p>
        <p>Press “Explain” next to any number to see what it means, with the real numbers.</p>
      </HowToRead>
      <ApiStatus state={state} what="the overview" />
      {o && <OverviewBody o={o} />}
    </>
  );
}

function OverviewBody({ o }: { o: Overview }) {
  const base = pct(o.majority_accuracy);
  return (
    <div className="space-y-8">
      <section aria-labelledby="baseline-h" className="card border-2" style={{ borderColor: "var(--line)" }}>
        <h2 id="baseline-h" className="text-xl font-bold">
          The baseline: always pick the biggest desk
        </h2>
        <p className="text-5xl font-extrabold my-3">{base}</p>
        <p className="prose-width">
          {o.majority_desk} is the biggest desk. A “router” that sends every complaint to {o.majority_desk} would be
          right {base} of the time. Scores on the held-out test set must be read against this number.
          {o.eval40_baseline_accuracy !== null &&
            ` The eval-40 set (40 complaints, 5 per desk) has its own baseline: ${pct(o.eval40_baseline_accuracy)}.`}
        </p>
        <p className="mt-2 text-muted">
          Data: {fmtInt(o.rows)} complaints. {fmtInt(o.train_rows)} were used to train, {fmtInt(o.test_rows)} were
          kept back to test.
        </p>
        <div className="mt-3">
          <Explain label="Baseline (majority desk)">
            <p>
              Out of every 100 test complaints, about {Math.round(o.majority_accuracy * 100)} belong to {o.majority_desk}.
              So guessing “{o.majority_desk}” every time gets {base} right, but it never sends anything to the other 7
              desks.
            </p>
            <p>A router must score clearly above {base} to be worth anything.</p>
          </Explain>
        </div>
      </section>

      <section aria-labelledby="routers-h">
        <h2 id="routers-h" className="text-2xl font-bold mb-3">
          Routers
        </h2>
        <div className="grid gap-6 md:grid-cols-2">
          {o.routers.map((r) => (
            <RouterCard key={r.key} r={r} o={o} />
          ))}
        </div>
      </section>

      <Budget used={o.llm_calls_used} cap={o.llm_call_cap} />

      <section aria-labelledby="next-h">
        <h2 id="next-h" className="text-2xl font-bold mb-3">
          Where to look next
        </h2>
        <ul className="space-y-2 list-disc pl-6">
          <li>
            <Link href="/audit">Data audit</Link>: how complaints are spread over the 8 desks, and how the data was split.
          </li>
          <li>
            <Link href="/model">Classic model</Link>: results per desk, where wrong answers went, and the confusion
            matrix.
          </li>
          <li>
            <Link href="/compare">Router comparison</Link>: the classic model and the LLM router on the same 40
            complaints.
          </li>
          <li>
            <Link href="/explore">Confusion explorer</Link>: read the actual complaints the model sent to the wrong desk.
          </li>
          <li>
            <Link href="/glossary">Glossary</Link>: every term in plain words.
          </li>
        </ul>
      </section>
    </div>
  );
}

function RouterCard({ r, o }: { r: RouterSummary; o: Overview }) {
  const headingId = `router-${r.key}`;
  if (r.status !== "done" || r.accuracy === null) {
    return (
      <section aria-labelledby={headingId} className="card">
        <h3 id={headingId} className="text-xl font-bold">
          {r.name}
        </h3>
        <p className="mt-2 inline-flex items-center gap-2 font-semibold">
          <span aria-hidden="true">○</span> Not run yet (Phase 3)
        </p>
        <p className="mt-2 text-muted">
          No results yet. When it runs, its scores will appear here next to the baseline of {pct(o.majority_accuracy)}.
        </p>
      </section>
    );
  }
  const heldOut = r.eval_set?.startsWith("held-out") ? r : null;
  const e40 = r.eval40 ?? (r.eval_set?.startsWith("eval-40") ? r : null);
  return (
    <section aria-labelledby={headingId} className="card space-y-4" style={{ background: "var(--bg)" }}>
      <div>
        <h3 id={headingId} className="text-xl font-bold">
          {r.name}
        </h3>
        <p className="text-sm text-muted">
          <span className="inline-flex items-center gap-1 font-semibold text-good">
            <span aria-hidden="true">✓</span> Done
          </span>
          {r.run_name ? ` · MLflow run “${r.run_name}”` : ""}
        </p>
      </div>
      {heldOut && heldOut.accuracy !== null && (
        <Scores
          id={`${r.key}-held`}
          title={`On the held-out test set (${fmtInt(o.test_rows)} complaints)`}
          accuracy={heldOut.accuracy}
          macroF1={heldOut.macro_f1}
          per1000={heldOut.misroutes_per_1000}
          baseline={o.majority_accuracy}
          baselineText={`always picking the biggest desk (${pct(o.majority_accuracy)})`}
          majorityDesk={o.majority_desk}
          setWord="test complaints"
        />
      )}
      {e40 && e40.accuracy !== null && (
        <Scores
          id={`${r.key}-e40`}
          title="On the eval-40 (40 complaints, 5 per desk)"
          accuracy={e40.accuracy}
          macroF1={e40.macro_f1}
          per1000={e40.misroutes_per_1000}
          baseline={o.eval40_baseline_accuracy}
          baselineText={
            o.eval40_baseline_accuracy !== null ? `the ${pct(o.eval40_baseline_accuracy)} baseline for this set` : ""
          }
          majorityDesk={o.majority_desk}
          setWord="eval-40 complaints"
        />
      )}
      {!heldOut && !e40 && r.accuracy !== null && (
        <p>Accuracy {pct(r.accuracy)} (test set not reported).</p>
      )}
      <ul className="space-y-1">
        <li>
          <Link href="/compare">Compare both routers on the eval-40</Link>
        </li>
        {r.key === "classical" && r.run_id && (
          <li>
            <Link href={`/model?run=${encodeURIComponent(r.run_id)}`}>See the full results for this router</Link>
          </li>
        )}
      </ul>
    </section>
  );
}

function Scores({
  id,
  title,
  accuracy,
  macroF1,
  per1000,
  baseline,
  baselineText,
  majorityDesk,
  setWord,
}: {
  id: string;
  title: string;
  accuracy: number;
  macroF1: number | null;
  per1000: number | null;
  baseline: number | null;
  baselineText: string;
  majorityDesk: string;
  setWord: string;
}) {
  const above = baseline !== null ? accuracy - baseline : null;
  return (
    <section aria-labelledby={id} className="space-y-3">
      <h4 id={id} className="text-lg font-bold border-b border-hair pb-1">
        {title}
      </h4>
      <Stat
        level={5}
        label="Accuracy"
        value={pct(accuracy)}
        sub={
          baseline !== null && above !== null ? (
            <>
              <strong>{points(accuracy, baseline)} points</strong> {above >= 0 ? "above" : "below"} {baselineText}.
            </>
          ) : undefined
        }
        explain={
          <>
            <p>
              Accuracy is the share of {setWord} sent to the right desk: {pct(accuracy)}.
            </p>
            {baseline !== null && (
              <p>
                Always picking {majorityDesk} gets {pct(baseline)} on this set. The real gain is{" "}
                {points(accuracy, baseline)} points.
              </p>
            )}
          </>
        }
      />
      {macroF1 !== null && (
        <Stat
          level={5}
          label="Macro-F1"
          value={macroF1.toFixed(2)}
          sub="Gives all 8 desks equal weight, so small desks that fail pull it down. Scale 0 to 1."
          explain={
            <>
              <p>
                F1 is a score from 0 to 1 per desk that combines “did its complaints reach it” and “was what it got really
                for it”. Macro-F1 is the plain average over the 8 desks: {macroF1.toFixed(2)}.
              </p>
              <p>Macro-F1 counts a small desk as much as a big one, so it shows when small desks get bad service.</p>
            </>
          }
        />
      )}
      {per1000 !== null && (
        <Stat
          level={5}
          label="Misroutes per 1,000"
          value={oneDecimal(per1000)}
          sub={<>≈ {Math.round(per1000)} of every 1,000 complaints need re-routing by hand.</>}
          explain={
            <p>
              A misroute is a complaint sent to the wrong desk. It goes to the manual re-route queue. At this error rate,
              about {Math.round(per1000)} of every 1,000 complaints end up there.
              {baseline !== null &&
                ` Always picking ${majorityDesk} would send about ${Math.round((1 - baseline) * 1000)} of every 1,000 there on this set.`}
            </p>
          }
        />
      )}
    </section>
  );
}

function Budget({ used, cap }: { used: number; cap: number }) {
  const [showLog, setShowLog] = useState(false);
  const log = useApi(showLog ? api.budget : null, `budget-${showLog}`);
  return (
    <section aria-labelledby="budget-h" className="card">
      <h2 id="budget-h" className="text-2xl font-bold">
        LLM call budget
      </h2>
      <p className="mt-2 text-lg">
        <strong>{used}</strong> of <strong>{cap}</strong> calls used. {Math.max(0, cap - used)} left.
      </p>
      <div className="max-w-md my-2">
        <Bar value={used} max={cap} />
      </div>
      <Explain label="LLM call budget">
        <p>
          The project may call a large language model (LLM) at most {cap} times in total. This is a hard cap to keep cost
          down. So far {used} calls are used ({pct(cap ? used / cap : 0, 0)}).
        </p>
      </Explain>
      <details
        className="mt-3"
        onToggle={(e) => setShowLog((e.currentTarget as HTMLDetailsElement).open)}
      >
        <summary>Show the call log</summary>
        <ApiStatus state={log} what="the call log" />
        {log.data && (
          <TableScroll label="LLM call log">
            <table className="data-table mt-2">
              <caption>Every LLM call made so far ({log.data.calls.length}).</caption>
              <thead>
                <tr>
                  <th scope="col">When</th>
                  <th scope="col">Provider</th>
                  <th scope="col">Model</th>
                  <th scope="col">Purpose</th>
                  <th scope="col">Result</th>
                </tr>
              </thead>
              <tbody>
                {log.data.calls.map((c, i) => (
                  <tr key={i}>
                    <td>{fmtDate(c.timestamp)}</td>
                    <td>{c.provider}</td>
                    <td>{c.model}</td>
                    <td>{c.purpose}</td>
                    <td>{c.ok ? "✓ ok" : "✗ failed"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableScroll>
        )}
      </details>
    </section>
  );
}
