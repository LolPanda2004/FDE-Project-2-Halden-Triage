"use client";
import { api, useApi } from "@/lib/api";
import { fmtInt, oneDecimal, pct, points } from "@/lib/format";
import type { Overview, RunDetail } from "@/lib/types";
import { ApiStatus, HowToRead } from "@/components/ui";

interface Term {
  id: string;
  term: string;
  def: string;
  example: (o: Overview | null, d: RunDetail | null) => string | null;
}

function smallestDesk(d: RunDetail) {
  return [...d.per_desk].sort((a, b) => a.support - b.support)[0];
}
function worstRecall(d: RunDetail) {
  return [...d.per_desk].sort((a, b) => a.recall - b.recall)[0];
}
function biggestMixup(d: RunDetail) {
  let best = { t: "", p: "", n: 0 };
  d.confusion.forEach((row, i) =>
    row.forEach((v, j) => {
      if (i !== j && v > best.n) best = { t: d.labels[i], p: d.labels[j], n: v };
    }),
  );
  return best;
}
function acc(d: RunDetail) {
  return d.metrics.accuracy ?? d.correct / Math.max(1, d.total);
}
function per1000(d: RunDetail) {
  return d.metrics.misroutes_per_1000 ?? ((d.total - d.correct) / Math.max(1, d.total)) * 1000;
}

const TERMS: Term[] = [
  {
    id: "baseline",
    term: "Baseline / majority desk",
    def: "The majority desk is the desk that gets the most complaints. The baseline is the score of a “router” that always picks that desk. It needs no model. Any real router must beat it.",
    example: (o) =>
      o ? `${o.majority_desk} is the majority desk. Always picking it is right ${pct(o.majority_accuracy)} of the time.` : null,
  },
  {
    id: "accuracy",
    term: "Accuracy",
    def: "The share of complaints sent to the right desk. Always read it next to the baseline: with one very big desk, a high accuracy can still mean little.",
    example: (o, d) =>
      o && d
        ? `The classic model sent ${fmtInt(d.correct)} of ${fmtInt(d.total)} test complaints to the right desk: ${pct(acc(d))}. That is ${points(acc(d), o.majority_accuracy)} points above the baseline of ${pct(o.majority_accuracy)}.`
        : null,
  },
  {
    id: "macro-f1",
    term: "Macro-F1",
    def: "The average of the F1 scores of all 8 desks, each counted equally. A small desk counts as much as the biggest one, so poor service on small desks shows up here even when accuracy looks good.",
    example: (_o, d) =>
      d
        ? `The classic model’s macro-F1 is ${(d.metrics.macro_f1 ?? d.per_desk.reduce((a, x) => a + x.f1, 0) / Math.max(1, d.per_desk.length)).toFixed(2)}, while its accuracy is ${pct(acc(d))}.`
        : null,
  },
  {
    id: "precision",
    term: "Precision",
    def: "Of the complaints the router sent to a desk, the share that really belonged there. Low precision means the desk receives many complaints that are not for it.",
    example: (_o, d) => {
      if (!d) return null;
      const x = [...d.per_desk].sort((a, b) => b.support - a.support)[0];
      return x ? `${x.desk} has a precision of ${pct(x.precision)}.` : null;
    },
  },
  {
    id: "recall",
    term: "Recall",
    def: "Of a desk’s complaints, the share that reached it. Low recall means that desk’s customers often end up in the wrong place.",
    example: (_o, d) => {
      if (!d) return null;
      const w = worstRecall(d);
      return w ? `${w.desk} has the lowest recall: ${fmtInt(w.correct)} of its ${fmtInt(w.support)} test complaints reached it (${pct(w.recall)}).` : null;
    },
  },
  {
    id: "f1",
    term: "F1",
    def: "One score from 0 to 1 for a desk that combines precision and recall. It is only high when both are high.",
    example: (_o, d) => {
      if (!d) return null;
      const s = smallestDesk(d);
      return s ? `${s.desk}, the smallest desk in the test set, has an F1 of ${s.f1.toFixed(2)}.` : null;
    },
  },
  {
    id: "confusion-matrix",
    term: "Confusion matrix",
    def: "A table of where complaints went. Rows are the true desk, columns are the desk the router picked. The diagonal holds the right answers; every other cell is a kind of mistake.",
    example: (_o, d) => {
      if (!d) return null;
      const m = biggestMixup(d);
      return m.n ? `The largest off-diagonal cell: ${fmtInt(m.n)} ${m.t} complaints were sent to ${m.p}.` : null;
    },
  },
  {
    id: "misroute",
    term: "Misroute",
    def: "A complaint sent to the wrong desk. It must be moved by hand through the re-route queue.",
    example: (_o, d) => (d ? `The classic model misrouted ${fmtInt(d.total - d.correct)} of ${fmtInt(d.total)} test complaints.` : null),
  },
  {
    id: "misroutes-per-1000",
    term: "Misroutes per 1,000",
    def: "How many of every 1,000 complaints land in the re-route queue. It turns the error rate into a workload number.",
    example: (_o, d) =>
      d ? `The classic model: ${oneDecimal(per1000(d))} per 1,000, so about ${Math.round(per1000(d))} of every 1,000 complaints need re-routing.` : null,
  },
  {
    id: "re-route-queue",
    term: "Re-route queue",
    def: "The manual queue where misrouted complaints wait for a person to send them to the right desk. Every misroute adds work here and delays the customer.",
    example: (_o, d) => (d ? `${fmtInt(d.total - d.correct)} test complaints would have landed here.` : null),
  },
  {
    id: "split",
    term: "Train/test split",
    def: "The data is cut in two. The training part teaches the model. The test part is kept back and only used to score it, like an exam with unseen questions.",
    example: (o) =>
      o ? `${fmtInt(o.rows)} complaints: ${fmtInt(o.train_rows)} for training and ${fmtInt(o.test_rows)} for testing.` : null,
  },
  {
    id: "held-out",
    term: "Held-out",
    def: "Data the model never saw while learning. Scores on held-out data show how the model would do on new complaints.",
    example: (o) => (o ? `The ${fmtInt(o.test_rows)} test complaints are held out.` : null),
  },
  {
    id: "stratified",
    term: "Stratified",
    def: "A split that keeps each desk’s share the same in the training part and the test part. Without it, a small desk could end up with too few test complaints.",
    example: (o) =>
      o ? `${o.majority_desk} has the same share (about ${pct(o.majority_accuracy, 0)}) in both parts.` : null,
  },
  {
    id: "seed",
    term: "Seed",
    def: "A fixed starting number for anything random, such as the split. The same seed gives the same result every time, so others can repeat the work.",
    example: () => "This project uses seed 42.",
  },
  {
    id: "tf-idf",
    term: "TF-IDF",
    def: "A way to turn text into numbers. Each word or word pair gets a weight: high if it appears often in this complaint but rarely in others. Common words everyone uses get a low weight.",
    example: () => null,
  },
  {
    id: "logistic-regression",
    term: "Logistic regression",
    def: "A simple, classic model. It learns a weight for each word per desk, adds up the weights for a complaint, and turns the totals into a probability for each desk. The highest one wins.",
    example: () => null,
  },
  {
    id: "mlflow-run",
    term: "MLflow run",
    def: "One logged training of a model in MLflow, the project’s record-keeping tool. A run stores the settings (params), the scores (metrics) and files. MLflow is the official record; this console only reads it.",
    example: (o) => {
      const r = o?.routers.find((x) => x.key === "classical");
      return r?.run_name ? `The classic model’s results come from the run “${r.run_name}”.` : null;
    },
  },
  {
    id: "eval-40",
    term: "eval-40",
    def: "A fixed set of 40 test complaints, 5 from each desk, scored by both the classic model and the LLM router. Because every desk has the same number of complaints, the biggest-desk baseline is much lower here than on the full test set. With only 40 complaints, one complaint is worth 2.5 accuracy points.",
    example: (o) => {
      if (!o || o.eval40_baseline_accuracy === null) return null;
      const c = o.routers.find((r) => r.key === "classical")?.eval40;
      const l = o.routers.find((r) => r.key === "llm")?.eval40;
      const parts = [`Always picking the biggest desk is right ${pct(o.eval40_baseline_accuracy)} of the time on the eval-40.`];
      if (c) parts.push(`The classic model got ${c.correct} of 40 right (${pct(c.accuracy)}).`);
      if (l) parts.push(`The LLM router got ${l.correct} of 40 right (${pct(l.accuracy)}).`);
      return parts.join(" ");
    },
  },
  {
    id: "unparseable",
    term: "Unparseable answer",
    def: "An LLM answer that cannot be read as one of the 8 desks, for example a desk name that does not exist or no desk at all. It counts as a wrong answer. The classic model always picks a desk, so it never gives one.",
    example: () => null,
  },
  {
    id: "llm-call-budget",
    term: "LLM call budget",
    def: "The maximum number of times the project may call a large language model (LLM). It is a hard cap that limits cost.",
    example: (o) => (o ? `${o.llm_calls_used} of ${o.llm_call_cap} calls used so far.` : null),
  },
];

export default function GlossaryView() {
  const ov = useApi(api.overview, "overview");
  const runId = ov.data?.routers.find((r) => r.key === "classical" && r.run_id)?.run_id ?? null;
  const run = useApi(runId ? () => api.run(runId) : null, `run-${runId}`);
  const o = ov.data;
  const d = run.data;

  return (
    <>
      <h1 className="text-3xl font-bold mb-4">Glossary</h1>
      <HowToRead>
        <p>Every term used in this console, in plain words. Each one has an example from this project.</p>
        <p>Examples use live numbers from the API when it is reachable.</p>
      </HowToRead>
      <ApiStatus state={ov} what="live numbers for the examples" />
      {runId && <ApiStatus state={run} what="the classic model’s numbers" />}
      <nav aria-label="Glossary terms" className="mb-6">
        <ul className="flex flex-wrap gap-x-4 gap-y-1">
          {TERMS.map((t) => (
            <li key={t.id}>
              <a href={`#${t.id}`} className="inline-block min-h-6">
                {t.term}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <dl className="space-y-5 prose-width">
        {TERMS.map((t) => {
          const ex = t.example(o, d);
          return (
            <div key={t.id} id={t.id} className="card scroll-mt-4">
              <dt>
                <h2 className="text-xl font-bold">{t.term}</h2>
              </dt>
              <dd className="mt-1">
                <p>{t.def}</p>
                {ex && (
                  <p className="mt-2">
                    <strong>Example:</strong> {ex}
                  </p>
                )}
              </dd>
            </div>
          );
        })}
      </dl>
    </>
  );
}
