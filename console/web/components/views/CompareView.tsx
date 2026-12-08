"use client";
import Link from "next/link";
import { useId, useState } from "react";
import { api, useApi } from "@/lib/api";
import { dec2, fmtInt, oneDecimal, pct, points } from "@/lib/format";
import type { Compare, CompareItem } from "@/lib/types";
import { ApiStatus, Bar, Correct, Explain, HowToRead, TableScroll, Wrong } from "@/components/ui";

export default function CompareView() {
  const state = useApi(api.compare, "compare");
  const c = state.data;
  return (
    <>
      <h1 className="text-3xl font-bold mb-4">Router comparison</h1>
      <HowToRead>
        <p>
          Both routers, the classic model and the LLM router, saw the same 40 complaints: the eval-40, with 5 complaints
          per desk.
        </p>
        <p>
          Because every desk has 5 complaints, always picking the biggest desk is right only 5 times in 40: a baseline of
          12.5% on this set, not the 60% of the full test set.
        </p>
        <p>
          With 40 complaints, one complaint is worth 2.5 accuracy points. Small gaps between the routers can come from
          just one or two complaints, so they may be noise.
        </p>
        <p>
          The classic model was also scored on 4,000 held-out complaints. Those scores are shown separately, as context
          only, because they come from a different test set.
        </p>
      </HowToRead>
      <ApiStatus state={state} what="the router comparison" />
      {c && !c.available && (
        <p className="card prose-width">
          No comparison yet. When <code>reports/comparison_eval40.json</code> exists, the results will appear here.
        </p>
      )}
      {c && c.available && <CompareBody c={c} />}
    </>
  );
}

function CompareBody({ c }: { c: Compare }) {
  const n = c.n ?? c.items.length;
  const base = c.baseline_accuracy;
  const routers = c.table.filter((r) => r.unparseable !== null);
  const held = c.classic_held_out;
  return (
    <div className="space-y-10">
      <section aria-labelledby="scores-h">
        <h2 id="scores-h" className="text-2xl font-bold mb-3">
          Scores on the eval-40
        </h2>
        <TableScroll label="Scores on the eval-40">
          <table className="data-table">
            <caption>
              Each router on the same {n} complaints (5 per desk). The first row is the baseline: always pick the biggest
              desk.
            </caption>
            <thead>
              <tr>
                <th scope="col">Router</th>
                <th scope="col" className="num">
                  Accuracy{" "}
                  <Explain label="Accuracy">
                    <p>The share of the {n} complaints sent to the right desk.</p>
                    {base !== null && (
                      <p>
                        On this set the baseline is {pct(base)}, because each desk has the same number of complaints.
                      </p>
                    )}
                  </Explain>
                </th>
                <th scope="col" className="num">
                  Macro-F1{" "}
                  <Explain label="Macro-F1">
                    <p>
                      The average F1 score over the 8 desks, each desk counted equally. Scale 0 to 1. A desk that is
                      rarely routed right pulls it down.
                    </p>
                  </Explain>
                </th>
                <th scope="col" className="num">
                  Misroutes per 1,000{" "}
                  <Explain label="Misroutes per 1,000">
                    <p>
                      How many of every 1,000 complaints would land in the re-route queue at this error rate. With {n}{" "}
                      complaints, each wrong answer adds {oneDecimal(1000 / Math.max(1, n))} to this number.
                    </p>
                  </Explain>
                </th>
                <th scope="col" className="num">
                  Correct (of {n})
                </th>
                <th scope="col" className="num">
                  Unparseable{" "}
                  <Explain label="Unparseable answer">
                    <p>
                      An answer from the LLM that could not be read as one of the 8 desks. It counts as a wrong answer.
                      The classic model always picks a desk, so it never has one. The baseline needs no answer, so it
                      shows “not applicable”.
                    </p>
                  </Explain>
                </th>
              </tr>
            </thead>
            <tbody>
              {c.table.map((r) => (
                <tr key={r.router}>
                  <th scope="row">{r.router}</th>
                  <td className="num">{pct(r.accuracy)}</td>
                  <td className="num">{dec2(r.macro_f1)}</td>
                  <td className="num">{oneDecimal(r.misroutes_per_1000)}</td>
                  <td className="num">{fmtInt(r.correct)}</td>
                  <td className="num">{r.unparseable === null ? "not applicable" : fmtInt(r.unparseable)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableScroll>
        {base !== null && routers.length > 0 && (
          <p className="mt-3 prose-width">
            Points above the {pct(base)} baseline for this set:{" "}
            {routers.map((r, i) => (
              <span key={r.router}>
                {i > 0 && "; "}
                {r.router}: <strong>{points(r.accuracy, base)}</strong>
              </span>
            ))}
            .
          </p>
        )}
        {held && (
          <p className="mt-3 prose-width text-muted">
            Context, from a different test set: on the 4,000 held-out complaints, the classic model scored{" "}
            {pct(held.accuracy)} accuracy, macro-F1 {dec2(held.macro_f1)}, and {oneDecimal(held.misroutes_per_1000)}{" "}
            misroutes per 1,000. These numbers are not comparable with the table above. See the{" "}
            <Link href="/model">Classic model</Link> page.
          </p>
        )}
      </section>

      <PerDesk c={c} />
      <Agreement c={c} n={n} />
      <LlmRun c={c} />
      <Complaints items={c.items} />
    </div>
  );
}

function PerDesk({ c }: { c: Compare }) {
  return (
    <section aria-labelledby="desk-h">
      <h2 id="desk-h" className="text-2xl font-bold mb-3">
        Per desk
      </h2>
      <TableScroll label="Right answers per desk">
        <table className="data-table">
          <caption>How many of each desk’s complaints each router sent to the right desk.</caption>
          <thead>
            <tr>
              <th scope="col">Desk</th>
              <th scope="col">Classic model (of 5)</th>
              <th scope="col">LLM router (of 5)</th>
            </tr>
          </thead>
          <tbody>
            {c.per_desk.map((d) => (
              <tr key={d.desk}>
                <th scope="row">{d.desk}</th>
                <td>
                  <BarCell value={d.classic_correct} of={d.of} />
                </td>
                <td>
                  <BarCell value={d.llm_correct} of={d.of} alt />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableScroll>
    </section>
  );
}

function BarCell({ value, of, alt = false }: { value: number; of: number; alt?: boolean }) {
  return (
    <span className="grid grid-cols-[minmax(4rem,8rem)_auto] gap-x-2 items-center">
      <Bar value={value} max={of} alt={alt} />
      <span className="tabular-nums whitespace-nowrap">
        {value} of {of}
      </span>
    </span>
  );
}

function Agreement({ c, n }: { c: Compare; n: number }) {
  const a = c.agreement;
  if (!a) return null;
  return (
    <section aria-labelledby="agree-h">
      <h2 id="agree-h" className="text-2xl font-bold mb-3">
        Where the routers agree
      </h2>
      <TableScroll label="Agreement between the routers">
        <table className="data-table max-w-xl">
          <caption>
            Each of the {n} complaints counted once, by whether the classic model and the LLM router got it right.
          </caption>
          <thead>
            <tr>
              <td />
              <th scope="col" className="num">
                LLM right
              </th>
              <th scope="col" className="num">
                LLM wrong
              </th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">Classic right</th>
              <td className="num">{a.both_right}</td>
              <td className="num">{a.only_classic_right}</td>
            </tr>
            <tr>
              <th scope="row">Classic wrong</th>
              <td className="num">{a.only_llm_right}</td>
              <td className="num">{a.both_wrong}</td>
            </tr>
          </tbody>
        </table>
      </TableScroll>
      <p className="mt-3 prose-width">
        Both right: {a.both_right}. Both wrong: {a.both_wrong}. Only the LLM right: {a.only_llm_right}. Only the classic
        model right: {a.only_classic_right}.
      </p>
    </section>
  );
}

function LlmRun({ c }: { c: Compare }) {
  const ov = useApi(api.overview, "overview");
  const cap = ov.data?.llm_call_cap;
  const r = c.llm_run;
  return (
    <section aria-labelledby="llmrun-h" className="card">
      <h2 id="llmrun-h" className="text-2xl font-bold mb-3">
        About the LLM run
      </h2>
      {!r ? (
        <p>The MLflow run “c3_llm_eval40” was not found.</p>
      ) : (
        <>
          <dl className="grid gap-x-4 gap-y-1 sm:grid-cols-[14rem_1fr]">
            <dt className="font-semibold">MLflow run</dt>
            <dd>{r.run_name}</dd>
            <dt className="font-semibold">Provider</dt>
            <dd>{r.params.provider ?? "not logged"}</dd>
            <dt className="font-semibold">Model</dt>
            <dd>{r.params.model ?? "not logged"}</dd>
            <dt className="font-semibold">Temperature</dt>
            <dd>{r.params.temperature ?? "not logged"}</dd>
            <dt className="font-semibold">Prompt version</dt>
            <dd>{r.params.prompt_version ?? "not logged"}</dd>
            <dt className="font-semibold">LLM calls used (project total after this run)</dt>
            <dd>
              {r.params.calls_used_total_after ?? "not logged"}
              {cap !== undefined && r.params.calls_used_total_after !== undefined ? ` of ${cap}` : ""}
            </dd>
            <dt className="font-semibold">Unparseable answers</dt>
            <dd>
              {r.metrics.unparseable_count !== undefined
                ? `${fmtInt(r.metrics.unparseable_count)} of ${fmtInt(r.metrics.n ?? 40)}`
                : "not logged"}
            </dd>
          </dl>
          <details className="mt-4">
            <summary>Show the prompt sent to the LLM</summary>
            <TextBlock text={r.prompt_template} label="Prompt template" />
          </details>
          <details className="mt-3">
            <summary>Show the mapping rule (how an answer becomes a desk)</summary>
            <TextBlock text={r.mapping_rule} label="Mapping rule" />
          </details>
        </>
      )}
    </section>
  );
}

function TextBlock({ text, label }: { text: string | null; label: string }) {
  if (!text) return <p className="mt-2 text-muted">Not logged in MLflow.</p>;
  return (
    <pre
      className="mt-2 rounded bg-bg p-3 text-sm border border-hair whitespace-pre-wrap break-words max-h-[32rem] overflow-auto"
      tabIndex={0}
      aria-label={label}
    >
      {text}
    </pre>
  );
}

type Filter = "all" | "disagree" | "both-wrong" | "llm-wrong" | "classic-wrong";

const FILTERS: { value: Filter; label: string; test: (it: CompareItem) => boolean }[] = [
  { value: "all", label: "All", test: () => true },
  { value: "disagree", label: "Routers disagree", test: (it) => it.classic_pred !== it.llm_pred },
  { value: "both-wrong", label: "Both wrong", test: (it) => !it.classic_right && !it.llm_right },
  { value: "llm-wrong", label: "LLM wrong", test: (it) => !it.llm_right },
  { value: "classic-wrong", label: "Classic wrong", test: (it) => !it.classic_right },
];

function Complaints({ items }: { items: CompareItem[] }) {
  const [filter, setFilter] = useState<Filter>("all");
  const f = FILTERS.find((x) => x.value === filter) ?? FILTERS[0];
  const shown = items.filter(f.test);
  return (
    <section aria-labelledby="items-h">
      <h2 id="items-h" className="text-2xl font-bold mb-3">
        Every complaint
      </h2>
      <div className="flex flex-col gap-1 max-w-md">
        <label htmlFor="cmp-filter" className="font-semibold">
          Show
        </label>
        <select id="cmp-filter" value={filter} onChange={(e) => setFilter(e.target.value as Filter)}>
          {FILTERS.map((x) => (
            <option key={x.value} value={x.value}>
              {x.value === "all" ? `All ${items.length}` : `${x.label} (${items.filter(x.test).length})`}
            </option>
          ))}
        </select>
      </div>
      <p aria-live="polite" className="mt-3 font-semibold">
        Showing {shown.length} of {items.length} complaints.
      </p>
      <ol className="mt-3 space-y-4">
        {shown.map((it) => (
          <ItemCard key={it.complaint_id} it={it} />
        ))}
      </ol>
    </section>
  );
}

const SHORT = 600;

function ItemCard({ it }: { it: CompareItem }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const narrative = it.narrative ?? "";
  const long = narrative.length > SHORT;
  const text = long && !open ? narrative.slice(0, SHORT).trimEnd() + "…" : narrative;
  return (
    <li className="card">
      <article aria-labelledby={`${id}-h`}>
        <h3 id={`${id}-h`} className="text-lg font-bold">
          Complaint {it.complaint_id}
        </h3>
        {it.date_received && <p className="text-sm text-muted">Received {it.date_received}</p>}
        <dl className="mt-2 grid gap-x-4 gap-y-1 sm:grid-cols-[14rem_1fr]">
          <dt className="font-semibold">Really belongs to</dt>
          <dd>{it.true_desk}</dd>
          <dt className="font-semibold">Classic model picked</dt>
          <dd>
            {it.classic_pred} — {it.classic_right ? <Correct text="right desk" /> : <Wrong text="wrong desk" />}
            <span className="block text-sm">Model confidence: {pct(it.classic_confidence, 0)}</span>
          </dd>
          <dt className="font-semibold">LLM router picked</dt>
          <dd>
            {it.llm_pred ?? "no desk (unparseable)"} —{" "}
            {it.llm_right ? <Correct text="right desk" /> : <Wrong text="wrong desk" />}
            <span className="block text-sm">
              LLM’s own estimate: {it.llm_confidence === null ? "not given" : `${oneDecimal(it.llm_confidence)}%`}
            </span>
          </dd>
        </dl>
        {narrative && (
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
                {open ? "Show less" : `Show full complaint (${fmtInt(narrative.length)} characters)`}
              </button>
            )}
          </div>
        )}
        <div className="mt-3">
          <p className="font-semibold">LLM’s raw answer</p>
          <pre className="mt-1 rounded bg-bg p-2 text-sm border border-hair whitespace-pre-wrap break-words">
            {it.llm_raw_answer || "(empty)"}
          </pre>
        </div>
      </article>
    </li>
  );
}
