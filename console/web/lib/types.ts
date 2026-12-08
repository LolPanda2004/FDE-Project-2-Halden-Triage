// Types for the Halden Router Console API (see the API contract).

export type RouterKey = "classical" | "llm";

export interface RouterSummary {
  key: RouterKey;
  name: string;
  status: "done" | "not_run";
  run_id: string | null;
  run_name: string | null;
  accuracy: number | null;
  macro_f1: number | null;
  misroutes_per_1000: number | null;
  /** Which test set `accuracy` etc. come from: "held-out (4,000)" or "eval-40 (40)". */
  eval_set: string | null;
  /** Scores on the shared eval-40 set (same 40 complaints for both routers). */
  eval40: Eval40Score | null;
}

export interface Eval40Score {
  accuracy: number;
  macro_f1: number;
  misroutes_per_1000: number;
  correct: number;
}

export interface Overview {
  rows: number;
  train_rows: number;
  test_rows: number;
  majority_desk: string;
  majority_accuracy: number;
  routers: RouterSummary[];
  eval40_baseline_accuracy: number | null;
  llm_calls_used: number;
  llm_call_cap: number;
}

export interface DeskMix {
  desk: string;
  complaints: number;
  share: number;
  train: number;
  test: number;
}

export interface Audit {
  rows: number;
  missing_values: number;
  desks: DeskMix[];
  measures: {
    majority_desk: string;
    majority_accuracy: number;
    median_length: number;
    p99_length: number;
    xxxx_share: number;
    dup_first60_rows: number;
    dup_first60_groups: number;
    dup_first60_nocase_rows: number;
  };
  top_openings: { opening: string; count: number }[];
  split: {
    seed: number;
    test_size: number;
    stratified_by: string;
    train_rows: number;
    test_rows: number;
    openings_both_sides: number;
    test_rows_with_shared_opening: number;
  };
  my_reading: string | null;
}

export interface RunSummary {
  run_id: string;
  run_name: string;
  start_time: string;
  status: string;
  params: Record<string, string>;
  metrics: Record<string, number>;
}

export interface PerDesk {
  desk: string;
  support: number;
  correct: number;
  precision: number;
  recall: number;
  f1: number;
}

export interface RunDetail extends RunSummary {
  labels: string[];
  confusion: number[][];
  per_desk: PerDesk[];
  total: number;
  correct: number;
  wrong_by_predicted: { desk: string; count: number }[];
  majority_accuracy: number;
}

export interface ExampleItem {
  complaint_id: string | number;
  date_received: string;
  narrative: string;
  true_desk: string;
  pred_desk: string;
  confidence: number;
  top3: { desk: string; prob: number }[];
}

export interface Examples {
  run_id: string;
  true: string;
  pred: string;
  total: number;
  reproduced: boolean;
  reproduced_accuracy: number;
  items: ExampleItem[];
}

export interface Budget {
  used: number;
  cap: number;
  calls: { timestamp: string; provider: string; model: string; purpose: string; ok: boolean }[];
}

export interface CompareRow {
  router: string;
  accuracy: number;
  macro_f1: number;
  misroutes_per_1000: number;
  correct: number;
  unparseable: number | null;
}

export interface CompareItem {
  complaint_id: string;
  date_received: string | null;
  narrative: string | null;
  true_desk: string;
  classic_pred: string;
  classic_confidence: number;
  classic_right: boolean;
  llm_pred: string | null;
  /** 0-100, the LLM's own self-reported estimate. */
  llm_confidence: number | null;
  llm_raw_answer: string;
  llm_right: boolean;
}

export interface Compare {
  available: boolean;
  n: number | null;
  baseline_accuracy: number | null;
  table: CompareRow[];
  per_desk: { desk: string; classic_correct: number; llm_correct: number; of: number }[];
  agreement: { both_right: number; only_llm_right: number; only_classic_right: number; both_wrong: number } | null;
  classic_held_out: { accuracy: number; macro_f1: number; misroutes_per_1000: number } | null;
  llm_run: {
    run_id: string;
    run_name: string;
    params: Record<string, string>;
    metrics: Record<string, number>;
    prompt_template: string | null;
    mapping_rule: string | null;
  } | null;
  comparison_run_id: string | null;
  items: CompareItem[];
}
