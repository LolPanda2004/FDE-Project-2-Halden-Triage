// Mock data that matches the API contract. Only loaded when NEXT_PUBLIC_USE_MOCK=1.
import type { Audit, Budget, Compare, Examples, Overview, RunDetail, RunSummary } from "./types";

const LABELS = [
  "Credit reporting",
  "Debt collection",
  "Cards",
  "Bank and transfers",
  "Mortgage",
  "Student loan",
  "Vehicle loan",
  "Other lending",
];

const CONFUSION = [
  [2334, 38, 26, 7, 6, 3, 3, 0],
  [152, 264, 10, 9, 3, 0, 0, 0],
  [54, 6, 267, 32, 0, 0, 1, 0],
  [21, 2, 18, 354, 0, 0, 0, 0],
  [24, 1, 2, 6, 98, 1, 0, 1],
  [16, 5, 3, 3, 0, 96, 0, 0],
  [31, 1, 7, 7, 0, 0, 29, 0],
  [19, 10, 15, 7, 3, 1, 0, 4],
];

const SIZES: Record<string, [number, number, number]> = {
  "Credit reporting": [12086, 9669, 2417],
  "Debt collection": [2189, 1751, 438],
  "Bank and transfers": [1972, 1577, 395],
  Cards: [1800, 1440, 360],
  Mortgage: [664, 531, 133],
  "Student loan": [617, 494, 123],
  "Vehicle loan": [377, 302, 75],
  "Other lending": [295, 236, 59],
};

const RUN_ID = "fbeca8465e9c44529ebd5554afaa8882";

const runSummary: RunSummary = {
  run_id: RUN_ID,
  run_name: "tfidf_logreg_baseline",
  start_time: "2026-11-20T14:32:10Z",
  status: "FINISHED",
  params: {
    ngram_range: "(1, 2)",
    min_df: "2",
    max_features: "50000",
    sublinear_tf: "True",
    C: "4.0",
    class_weight: "None",
    max_iter: "1000",
    seed: "42",
    test_size: "0.2",
  },
  metrics: { accuracy: 0.8615, macro_f1: 0.6943, misroutes_per_1000: 138.5 },
};

function buildDetail(): RunDetail {
  const n = LABELS.length;
  const per_desk = LABELS.map((desk, i) => {
    const support = CONFUSION[i].reduce((a, b) => a + b, 0);
    const correct = CONFUSION[i][i];
    const colSum = CONFUSION.reduce((a, row) => a + row[i], 0);
    const precision = colSum ? correct / colSum : 0;
    const recall = support ? correct / support : 0;
    const f1 = precision + recall ? (2 * precision * recall) / (precision + recall) : 0;
    return { desk, support, correct, precision, recall, f1 };
  });
  const total = per_desk.reduce((a, d) => a + d.support, 0);
  const correct = per_desk.reduce((a, d) => a + d.correct, 0);
  const wrong_by_predicted = LABELS.map((desk, j) => {
    let count = 0;
    for (let i = 0; i < n; i++) if (i !== j) count += CONFUSION[i][j];
    return { desk, count };
  }).sort((a, b) => b.count - a.count);
  return {
    ...runSummary,
    labels: LABELS,
    confusion: CONFUSION,
    per_desk,
    total,
    correct,
    wrong_by_predicted,
    majority_accuracy: 0.6043,
  };
}

const overview: Overview = {
  rows: 20000,
  train_rows: 16000,
  test_rows: 4000,
  majority_desk: "Credit reporting",
  majority_accuracy: 0.6043,
  routers: [
    {
      key: "classical",
      name: "Classic model (TF-IDF + logistic regression)",
      status: "done",
      run_id: RUN_ID,
      run_name: runSummary.run_name,
      accuracy: 0.8615,
      macro_f1: 0.6943,
      misroutes_per_1000: 138.5,
      eval_set: "held-out (4,000)",
      eval40: { accuracy: 0.675, macro_f1: 0.6382, misroutes_per_1000: 325, correct: 27 },
    },
    {
      key: "llm",
      name: "LLM router",
      status: "done",
      run_id: "5ddf453542654c578e06cdf292ec6e72",
      run_name: "c3_llm_eval40",
      accuracy: 0.75,
      macro_f1: 0.7484,
      misroutes_per_1000: 250,
      eval_set: "eval-40 (40)",
      eval40: { accuracy: 0.75, macro_f1: 0.7484, misroutes_per_1000: 250, correct: 30 },
    },
  ],
  eval40_baseline_accuracy: 0.125,
  llm_calls_used: 4,
  llm_call_cap: 150,
};

const audit: Audit = {
  rows: 20000,
  missing_values: 0,
  desks: Object.entries(SIZES).map(([desk, [complaints, train, test]]) => ({
    desk,
    complaints,
    share: complaints / 20000,
    train,
    test,
  })),
  measures: {
    majority_desk: "Credit reporting",
    majority_accuracy: 0.6043,
    median_length: 790,
    p99_length: 4826,
    xxxx_share: 0.85,
    dup_first60_rows: 5174,
    dup_first60_groups: 981,
    dup_first60_nocase_rows: 5319,
  },
  top_openings: [
    { opening: "In accordance with the Fair Credit Reporting act. The List o", count: 400 },
    { opening: "I am writing to dispute the following information on my cre", count: 212 },
    { opening: "This is a formal complaint regarding inaccurate information", count: 141 },
    { opening: "I have been a victim of identity theft and the following ac", count: 97 },
    { opening: "Under the Fair Credit Reporting Act, 15 U.S.C. 1681, I have", count: 76 },
  ],
  split: {
    seed: 42,
    test_size: 0.2,
    stratified_by: "desk",
    train_rows: 16000,
    test_rows: 4000,
    openings_both_sides: 460,
    test_rows_with_shared_opening: 940,
  },
  my_reading: null,
};

const budget: Budget = {
  used: 4,
  cap: 150,
  calls: [
    { timestamp: "2026-11-25T10:01:00Z", provider: "mock", model: "mock-model", purpose: "smoke test", ok: true },
    { timestamp: "2026-11-25T10:02:00Z", provider: "mock", model: "mock-model", purpose: "smoke test", ok: true },
    { timestamp: "2026-11-25T10:03:00Z", provider: "mock", model: "mock-model", purpose: "prompt check", ok: true },
    { timestamp: "2026-11-25T10:04:00Z", provider: "mock", model: "mock-model", purpose: "prompt check", ok: false },
  ],
};

const MOCK_PROMPT = `You are a complaint router for Halden Credit. Read the complaint and choose the ONE desk that should handle it.

Desks (answer with the exact name):
${LABELS.map((d) => `- ${d}`).join("\n")}

Answer in this format:
Desk: <desk name>
Confidence: <0-100>

Complaint:
{narrative}`;

const compare: Compare = {
  available: true,
  n: 40,
  baseline_accuracy: 0.125,
  table: [
    { router: "Always pick the biggest desk (Credit reporting)", accuracy: 0.125, macro_f1: 0.0278, misroutes_per_1000: 875, correct: 5, unparseable: null },
    { router: "Classic model (TF-IDF + logistic regression)", accuracy: 0.675, macro_f1: 0.6382, misroutes_per_1000: 325, correct: 27, unparseable: 0 },
    { router: "LLM router (40 answers)", accuracy: 0.75, macro_f1: 0.7484, misroutes_per_1000: 250, correct: 30, unparseable: 0 },
  ],
  per_desk: [
    { desk: "Credit reporting", classic_correct: 5, llm_correct: 5, of: 5 },
    { desk: "Debt collection", classic_correct: 4, llm_correct: 3, of: 5 },
    { desk: "Cards", classic_correct: 4, llm_correct: 3, of: 5 },
    { desk: "Bank and transfers", classic_correct: 5, llm_correct: 5, of: 5 },
    { desk: "Mortgage", classic_correct: 3, llm_correct: 4, of: 5 },
    { desk: "Student loan", classic_correct: 5, llm_correct: 5, of: 5 },
    { desk: "Vehicle loan", classic_correct: 1, llm_correct: 4, of: 5 },
    { desk: "Other lending", classic_correct: 0, llm_correct: 1, of: 5 },
  ],
  agreement: { both_right: 25, only_llm_right: 5, only_classic_right: 2, both_wrong: 8 },
  classic_held_out: { accuracy: 0.8615, macro_f1: 0.6943, misroutes_per_1000: 138.5 },
  llm_run: {
    run_id: "5ddf453542654c578e06cdf292ec6e72",
    run_name: "c3_llm_eval40",
    params: {
      provider: "mock",
      model: "mock-model",
      temperature: "0.0",
      prompt_version: "v1",
      eval_rows: "40",
      calls_used_total_after: "44",
    },
    metrics: { accuracy: 0.75, macro_f1: 0.7484, misroutes_per_1000: 250, unparseable_count: 0, error_count: 0, n: 40 },
    prompt_template: MOCK_PROMPT,
    mapping_rule: "Read the line starting with “Desk:”. If it names one of the 8 desks exactly (ignoring case), use it. Otherwise the answer is unparseable and counts as wrong.",
  },
  comparison_run_id: "4cc15e3d4f2c4b8289869942ece5d76a",
  items: [
    {
      complaint_id: "3100001",
      date_received: "2024-01-04",
      narrative: "Mock complaint. My credit report shows an account XXXX that is not mine. I disputed it with the bureau on XX/XX/XXXX and it is still there.",
      true_desk: "Credit reporting",
      classic_pred: "Credit reporting",
      classic_confidence: 0.96,
      classic_right: true,
      llm_pred: "Credit reporting",
      llm_confidence: 100,
      llm_raw_answer: "Desk: Credit reporting\nConfidence: 100",
      llm_right: true,
    },
    {
      complaint_id: "3100002",
      date_received: "2024-02-11",
      narrative:
        "Mock complaint. The dealer financed my car through XXXX and the lender added fees I never agreed to. " +
        "I called many times and each time I was told a different story about my loan. ".repeat(10),
      true_desk: "Vehicle loan",
      classic_pred: "Credit reporting",
      classic_confidence: 0.52,
      classic_right: false,
      llm_pred: "Vehicle loan",
      llm_confidence: 95,
      llm_raw_answer: "Desk: Vehicle loan\nConfidence: 95",
      llm_right: true,
    },
    {
      complaint_id: "3100003",
      date_received: "2024-03-20",
      narrative: "Mock complaint. A collector keeps calling me about a card debt I already paid in full.",
      true_desk: "Debt collection",
      classic_pred: "Debt collection",
      classic_confidence: 0.71,
      classic_right: true,
      llm_pred: "Cards",
      llm_confidence: 85,
      llm_raw_answer: "Desk: Cards\nConfidence: 85",
      llm_right: false,
    },
    {
      complaint_id: "3100004",
      date_received: "2024-04-02",
      narrative: "Mock complaint. I took a personal installment loan and the payment amount changed without notice.",
      true_desk: "Other lending",
      classic_pred: "Credit reporting",
      classic_confidence: 0.44,
      classic_right: false,
      llm_pred: "Bank and transfers",
      llm_confidence: null,
      llm_raw_answer: "Desk: Bank and transfers",
      llm_right: false,
    },
  ],
};

function examples(runId: string, trueDesk: string, predDesk: string, limit: number, offset: number): Examples {
  const i = LABELS.indexOf(trueDesk);
  const j = LABELS.indexOf(predDesk);
  const total = i >= 0 && j >= 0 ? CONFUSION[i][j] : 0;
  const count = Math.max(0, Math.min(limit, total - offset));
  const items = Array.from({ length: count }, (_, k) => {
    const n = offset + k + 1;
    const conf = 0.4 + ((n * 37) % 50) / 100;
    const second = LABELS.find((d) => d !== predDesk && d !== trueDesk) ?? trueDesk;
    const long =
      n % 3 === 0
        ? " " +
          "I called them many times and each time I was told a different story about my account. XXXX XXXX said the matter was closed but it still shows on my report. ".repeat(6)
        : "";
    return {
      complaint_id: 3000000 + n,
      date_received: "2023-0" + ((n % 9) + 1) + "-1" + (n % 9),
      narrative: `Mock complaint #${n}. I am writing about my ${trueDesk.toLowerCase()} issue. The company XXXX did not respond to my letters dated XX/XX/XXXX.${long}`,
      true_desk: trueDesk,
      pred_desk: predDesk,
      confidence: conf,
      top3: [
        { desk: predDesk, prob: conf },
        { desk: trueDesk === predDesk ? second : trueDesk, prob: (1 - conf) * 0.7 },
        { desk: second, prob: (1 - conf) * 0.2 },
      ],
    };
  });
  return { run_id: runId, true: trueDesk, pred: predDesk, total, reproduced: true, reproduced_accuracy: 0.8615, items };
}

export async function mockGet(path: string): Promise<unknown> {
  await new Promise((r) => setTimeout(r, 250));
  const url = new URL(path, "http://mock.local");
  const p = url.pathname;
  if (p === "/api/health") return { ok: true };
  if (p === "/api/overview") return overview;
  if (p === "/api/audit") return audit;
  if (p === "/api/runs") return [runSummary];
  if (p === "/api/budget") return budget;
  if (p === "/api/compare") return compare;
  const ex = p.match(/^\/api\/runs\/([^/]+)\/examples$/);
  if (ex) {
    return examples(
      decodeURIComponent(ex[1]),
      url.searchParams.get("true") ?? "",
      url.searchParams.get("pred") ?? "",
      Number(url.searchParams.get("limit") ?? 10),
      Number(url.searchParams.get("offset") ?? 0),
    );
  }
  const run = p.match(/^\/api\/runs\/([^/]+)$/);
  if (run) {
    if (decodeURIComponent(run[1]) !== RUN_ID) throw new Error("404 Not Found: no such run");
    return buildDetail();
  }
  throw new Error(`404 Not Found: ${p}`);
}
