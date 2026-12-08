"use client";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { api, useApi } from "@/lib/api";
import { explainParam, fmtDate, fmtInt, fmtMetric, metricName, oneDecimal, pct, points } from "@/lib/format";
import type { RunDetail, RunSummary } from "@/lib/types";
import { ApiStatus, Bar, Explain, HowToRead, Stat, TableScroll } from "@/components/ui";

export function runLabel(r: RunSummary) {
  return `${r.run_name || r.run_id} (${fmtDate(r.start_time)})`;
}

export default function ModelView() {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const runs = useApi(api.runs, "runs");
  const wanted = params.get("run");
  const runId = wanted ?? runs.data?.[0]?.run_id ?? null;
  const detail = useApi(runId ? () => api.run(runId) : null, `run-${runId}`);

  return (
    <>
      <h1 className="text-3xl font-bold mb-4">Classic model results</h1>
      <HowToRead>
        <p>These are the results of Router 1: TF-IDF + logistic regression, scored on the held-out test complaints.</p>
        <p>
          Read the headline numbers against the baseline first. Then look at each desk’s recall: of that desk’s
          complaints, how many reached it. Low recall means that desk’s customers get bad service.
        </p>
        <p>
          The confusion matrix at the bottom shows where every test complaint went. Click a number off the diagonal to read
          those complaints.
        </p>
      </HowToRead>

      <ApiStatus state={runs} what="the list of runs" />
      {runs.data && (
        <div className="mb-6">
          {runs.data.length === 0 ? (
            <p>No MLflow runs found yet.</p>
          ) : (
            <div className="flex flex-wrap items-end gap-3">
              <div className="flex flex-col">
                <label htmlFor="run-select" className="font-semibold">
                  Run
                </label>
                <select
                  id="run-select"
                  value={runId ?? ""}
                  onChange={(e) => router.replace(`${pathname}?run=${encodeURIComponent(e.target.value)}`, { scroll: false })}
                >
                  {wanted && !runs.data.some((r) => r.run_id === wanted) && <option value={wanted}>{wanted}</option>}
                  {runs.data.map((r) => (
                    <option key={r.run_id} value={r.run_id}>
                      {runLabel(r)}
                    </option>
                  ))}
                </select>
              </div>
              <p className="text-sm text-muted">Newest run first. Each run is one training of the model logged in MLflow.</p>
            </div>
          )}
        </div>
      )}

      {runId && <ApiStatus state={detail} what="the run results" />}
      {detail.data && <RunBody d={detail.data} />}
    </>
  );
}

function RunBody({ d }: { d: RunDetail }) {
  const total = d.total || 1;
  const accuracy = d.metrics.accuracy ?? d.correct / total;
  const macroF1 = d.metrics.macro_f1 ?? d.per_desk.reduce((a, x) => a + x.f1, 0) / Math.max(1, d.per_desk.length);
  const per1000 = d.metrics.misroutes_per_1000 ?? ((d.total - d.correct) / total) * 1000;
  const base = d.majority_accuracy;
  const biggest = [...d.per_desk].sort((a, b) => b.support - a.support)[0]?.desk ?? "the biggest desk";
  const shownMetrics = new Set(["accuracy", "macro_f1", "misroutes_per_1000"]);
  const otherMetrics = Object.entries(d.metrics).filter(([k]) => !shownMetrics.has(k));

  return (
    <div className="space-y-10">
      <section aria-labelledby="head-h">
        <h2 id="head-h" className="text-2xl font-bold mb-3">
          Headline numbers
        </h2>
        <p className="mb-3">
          Tested on {fmtInt(d.total)} held-out complaints. {fmtInt(d.correct)} went to the right desk.
        </p>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Stat
            label="Baseline (always the biggest desk)"
            value={pct(base)}
            sub={`Always picking ${biggest}.`}
            explain={<p>Sending every complaint to {biggest} would be right {pct(base)} of the time. The model must beat this.</p>}
          />
          <Stat
            label="Accuracy"
            value={pct(accuracy)}
            sub={
              <>
                <strong>{points(accuracy, base)} points</strong> {accuracy >= base ? "above" : "below"} the baseline.
              </>
            }
            explain={
              <p>
                {fmtInt(d.correct)} of {fmtInt(d.total)} test complaints reached the right desk ({pct(accuracy)}). Always
                picking {biggest} gets {pct(base)}, so the model adds {points(accuracy, base)} points.
              </p>
            }
          />
          <Stat
            label="Macro-F1"
            value={macroF1.toFixed(2)}
            sub="All 8 desks count equally. Scale 0 to 1."
            explain={
              <p>
                The average of the 8 desks’ F1 scores ({macroF1.toFixed(2)}). Small desks count as much as {biggest}, so
                weak small desks pull it down even when accuracy looks high.
              </p>
            }
          />
          <Stat
            label="Misroutes per 1,000"
            value={oneDecimal(per1000)}
            sub={<>≈ {Math.round(per1000)} of every 1,000 complaints need re-routing.</>}
            explain={
              <p>
                {fmtInt(d.total - d.correct)} of {fmtInt(d.total)} test complaints went to the wrong desk. Scaled up, that
                is about {Math.round(per1000)} per 1,000 complaints landing in the manual re-route queue.
              </p>
            }
          />
        </div>
        {otherMetrics.length > 0 && (
          <details className="mt-3">
            <summary>Show all logged metrics</summary>
            <ul className="mt-2 list-disc pl-6">
              {otherMetrics.map(([k, v]) => (
                <li key={k}>
                  {metricName(k)}: {fmtMetric(k, v)}
                </li>
              ))}
            </ul>
          </details>
        )}
      </section>

      <PerDeskTable d={d} />
      <WrongAnswers d={d} />
      <Settings params={d.params} />
      <ConfusionMatrix d={d} />
    </div>
  );
}

function PerDeskTable({ d }: { d: RunDetail }) {
  const [order, setOrder] = useState<"size" | "recall">("size");
  const rows = [...d.per_desk].sort((a, b) => (order === "size" ? b.support - a.support : a.recall - b.recall));
  const worst = [...d.per_desk].sort((a, b) => a.recall - b.recall)[0];
  const best = [...d.per_desk].sort((a, b) => b.recall - a.recall)[0];
  return (
    <section aria-labelledby="desk-h">
      <h2 id="desk-h" className="text-2xl font-bold mb-2">
        Results per desk
      </h2>
      {worst && best && (
        <p className="prose-width mb-3">
          Lowest recall: {worst.desk}. {fmtInt(worst.correct)} of its {fmtInt(worst.support)} test complaints reached it (
          {pct(worst.recall)}). Highest recall: {best.desk}, {fmtInt(best.correct)} of {fmtInt(best.support)} (
          {pct(best.recall)}).
        </p>
      )}
      <div className="flex flex-wrap items-end gap-4 mb-3">
        <div className="flex flex-col">
          <label htmlFor="desk-order" className="font-semibold">
            Order desks by
          </label>
          <select id="desk-order" value={order} onChange={(e) => setOrder(e.target.value as "size" | "recall")}>
            <option value="size">Most complaints first</option>
            <option value="recall">Worst recall first</option>
          </select>
        </div>
        <Explain label="Recall, precision and F1">
          <p>
            <strong>Recall</strong>: of this desk’s complaints, how many reached it. Example: {worst?.desk} got{" "}
            {fmtInt(worst?.correct ?? 0)} of its {fmtInt(worst?.support ?? 0)} ({pct(worst?.recall ?? 0)}).
          </p>
          <p>
            <strong>Precision</strong>: of the complaints sent to this desk, how many really belonged there.
          </p>
          <p>
            <strong>F1</strong>: one score from 0 to 1 that combines recall and precision. It is only high when both are
            high.
          </p>
        </Explain>
      </div>
      <TableScroll label="Results per desk table">
        <table className="data-table">
          <caption>
            Per desk, on the test complaints. Ordered by {order === "size" ? "number of complaints" : "recall, worst first"}.
          </caption>
          <thead>
            <tr>
              <th scope="col">Desk</th>
              <th scope="col" className="num">Test complaints</th>
              <th scope="col" className="num">Reached the desk</th>
              <th scope="col" className="min-w-48">Recall (reached it)</th>
              <th scope="col" className="num">Precision</th>
              <th scope="col" className="num">F1</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.desk}>
                <th scope="row">{r.desk}</th>
                <td className="num">{fmtInt(r.support)}</td>
                <td className="num">{fmtInt(r.correct)}</td>
                <td>
                  <div className="flex items-center gap-2">
                    <span className="w-24 shrink-0">
                      <Bar value={r.recall} max={1} />
                    </span>
                    <span className="tabular-nums">
                      {pct(r.recall)} <span className="text-muted text-sm">({fmtInt(r.correct)} of {fmtInt(r.support)})</span>
                    </span>
                  </div>
                </td>
                <td className="num">{pct(r.precision)}</td>
                <td className="num">{r.f1.toFixed(2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableScroll>
    </section>
  );
}

function WrongAnswers({ d }: { d: RunDetail }) {
  const list = [...d.wrong_by_predicted].sort((a, b) => b.count - a.count);
  const wrong = list.reduce((a, x) => a + x.count, 0);
  const max = list[0]?.count ?? 0;
  const top = list[0];
  // Biggest single off-diagonal cell.
  let bi = -1,
    bj = -1,
    bv = 0;
  d.confusion.forEach((row, i) =>
    row.forEach((v, j) => {
      if (i !== j && v > bv) {
        bi = i;
        bj = j;
        bv = v;
      }
    }),
  );
  return (
    <section aria-labelledby="wrong-h">
      <h2 id="wrong-h" className="text-2xl font-bold mb-2">
        Where the wrong answers went
      </h2>
      <p className="prose-width mb-3" id="wrong-summary">
        {fmtInt(wrong)} test complaints went to the wrong desk.
        {top && wrong > 0 && (
          <>
            {" "}
            {fmtInt(top.count)} of them ({pct(top.count / wrong)}) were sent to {top.desk}.
          </>
        )}
        {bv > 0 && (
          <>
            {" "}
            The largest single mix-up: {fmtInt(bv)} {d.labels[bi]} complaints were sent to {d.labels[bj]}.
          </>
        )}
      </p>
      <figure aria-describedby="wrong-summary" className="card">
        <figcaption className="font-semibold mb-3">Wrong answers, by the desk they were sent to</figcaption>
        <ul className="space-y-2">
          {list.map((x) => (
            <li key={x.desk} className="grid grid-cols-1 sm:grid-cols-[12rem_1fr_9rem] gap-x-3 items-center">
              <span className="font-semibold">{x.desk}</span>
              <Bar value={x.count} max={max} alt />
              <span className="sm:text-right tabular-nums">
                {fmtInt(x.count)} ({pct(wrong ? x.count / wrong : 0)})
              </span>
            </li>
          ))}
        </ul>
      </figure>
      <details className="mt-3">
        <summary>Show as a table</summary>
        <TableScroll label="Wrong answers table">
          <table className="data-table mt-2">
            <caption>Wrong answers by the desk they were sent to.</caption>
            <thead>
              <tr>
                <th scope="col">Sent to (wrongly)</th>
                <th scope="col" className="num">Complaints</th>
                <th scope="col" className="num">Share of wrong answers</th>
              </tr>
            </thead>
            <tbody>
              {list.map((x) => (
                <tr key={x.desk}>
                  <th scope="row">{x.desk}</th>
                  <td className="num">{fmtInt(x.count)}</td>
                  <td className="num">{pct(wrong ? x.count / wrong : 0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableScroll>
      </details>
    </section>
  );
}

function Settings({ params }: { params: Record<string, string> }) {
  const entries = Object.entries(params).sort(([a], [b]) => a.localeCompare(b));
  return (
    <section aria-labelledby="settings-h">
      <h2 id="settings-h" className="text-2xl font-bold mb-2">
        Model settings
      </h2>
      <p className="mb-3 text-muted">The settings (MLflow “params”) used for this run, with what they mean.</p>
      {entries.length === 0 ? (
        <p>No settings were logged for this run.</p>
      ) : (
        <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-[14rem_1fr]">
          {entries.map(([k, v]) => {
            const text = explainParam(k, v);
            return (
              <div key={k} className="contents">
                <dt className="font-semibold break-words">
                  <code>{k}</code> = <code>{v}</code>
                </dt>
                <dd className="break-words">{text || <span className="text-muted">No plain-word note for this setting.</span>}</dd>
              </div>
            );
          })}
        </dl>
      )}
    </section>
  );
}

function ConfusionMatrix({ d }: { d: RunDetail }) {
  const max = Math.max(1, ...d.confusion.flat());
  const shade = (v: number) => (v <= 0 ? 0 : Math.round((Math.log1p(v) / Math.log1p(max)) * 45));
  return (
    <section aria-labelledby="cm-h">
      <h2 id="cm-h" className="text-2xl font-bold mb-2">
        Confusion matrix
      </h2>
      <p className="prose-width mb-2">
        Each row is the desk a complaint really belongs to. Each column is the desk the model picked. The diagonal (marked
        “✓ correct”) holds the complaints that reached the right desk. Every other number is a misroute: select it to read
        those complaints.
      </p>
      <div className="mb-3">
        <Explain label="Confusion matrix">
          <p>
            Read across a row. For example, the {d.labels[1] ?? "second"} row shows where all {d.labels[1] ?? ""} test
            complaints went: {fmtInt(d.confusion[1]?.[1] ?? 0)} reached {d.labels[1]}, and{" "}
            {fmtInt(d.confusion[1]?.[0] ?? 0)} were sent to {d.labels[0]}.
          </p>
          <p>Darker cells hold more complaints. The number in each cell is the exact count.</p>
        </Explain>
      </div>
      <TableScroll label="Confusion matrix table">
        <table className="data-table text-sm">
          <caption>
            Rows = true desk (where the complaint belongs). Columns = predicted desk (where the model sent it). Test set,{" "}
            {fmtInt(d.total)} complaints.
          </caption>
          <thead>
            <tr>
              <td className="bg-surface">
                <span className="sr-only">True desk by predicted desk</span>
                <span aria-hidden="true" className="text-xs text-muted">
                  True ↓ / Predicted →
                </span>
              </td>
              {d.labels.map((l) => (
                <th key={l} scope="col" className="num align-bottom min-w-20">
                  {l}
                </th>
              ))}
              <th scope="col" className="num align-bottom">
                Total
              </th>
            </tr>
          </thead>
          <tbody>
            {d.confusion.map((row, i) => (
              <tr key={d.labels[i]}>
                <th scope="row" className="whitespace-nowrap">
                  {d.labels[i]}
                </th>
                {row.map((v, j) => {
                  const diag = i === j;
                  const bg = `color-mix(in srgb, var(--heat) ${shade(v)}%, var(--bg))`;
                  return (
                    <td
                      key={j}
                      className="num"
                      style={{ background: bg, outline: diag ? "2px solid var(--good)" : undefined, outlineOffset: "-3px" }}
                    >
                      {diag ? (
                        <>
                          <span className="font-bold">{fmtInt(v)}</span>
                          <span className="block text-xs font-semibold">
                            <span aria-hidden="true">✓</span> correct
                          </span>
                        </>
                      ) : v > 0 ? (
                        <Link
                          href={`/explore?run=${encodeURIComponent(d.run_id)}&true=${encodeURIComponent(d.labels[i])}&pred=${encodeURIComponent(d.labels[j])}`}
                          className="inline-flex min-h-6 min-w-6 items-center justify-end font-semibold"
                          style={{ color: "var(--fg)" }}
                        >
                          {fmtInt(v)}
                          <span className="sr-only">
                            {" "}
                            {d.labels[i]} complaints sent to {d.labels[j]}: read them
                          </span>
                        </Link>
                      ) : (
                        <span className="text-muted">0</span>
                      )}
                    </td>
                  );
                })}
                <td className="num font-semibold">{fmtInt(row.reduce((a, b) => a + b, 0))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableScroll>
    </section>
  );
}
