// Display helpers. The API sends unrounded numbers; always format here.

export const fmtInt = (n: number) => Math.round(n).toLocaleString("en-US");

/** 0.8615 -> "86.2%" */
export const pct = (x: number, digits = 1) => `${(x * 100).toFixed(digits)}%`;

/** 0.6943 -> "0.69" */
export const dec2 = (x: number) => x.toFixed(2);

/** Difference between two shares as percentage points, signed: "+25.7" */
export const points = (a: number, b: number) => {
  const d = (a - b) * 100;
  return `${d >= 0 ? "+" : "−"}${Math.abs(d).toFixed(1)}`;
};

export const oneDecimal = (x: number) => (Math.round(x * 10) / 10).toLocaleString("en-US");

export function fmtDate(iso: string) {
  // Timestamps without a zone (e.g. the call log) are shown as written.
  if (!/(Z|[+-]\d\d:?\d\d)$/.test(iso)) return iso.replace("T", " ").slice(0, 16);
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("en-GB", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
    timeZoneName: "short",
  });
}

/** Explain a model setting (MLflow param) in plain words. */
export function explainParam(key: string, value: string): string {
  const v = value.trim();
  switch (key) {
    case "ngram_range": {
      const m = v.match(/\(?\s*(\d+)\s*,\s*(\d+)\s*\)?/);
      if (m) {
        const lo = Number(m[1]);
        const hi = Number(m[2]);
        const names: Record<number, string> = { 1: "single words", 2: "word pairs", 3: "three-word phrases" };
        if (lo === hi) return `Looks at ${names[lo] ?? `${lo}-word phrases`} only.`;
        const parts = [];
        for (let i = lo; i <= hi; i++) parts.push(names[i] ?? `${i}-word phrases`);
        return `Looks at ${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}.`;
      }
      return "Which word groups the model counts.";
    }
    case "min_df":
      return `A word or phrase must appear in at least ${v} complaints to be used. Rare ones are ignored.`;
    case "max_df":
      return `Words in more than ${v} of complaints are ignored as too common.`;
    case "max_features":
      return `Keeps at most ${Number(v).toLocaleString("en-US")} of the most frequent words and phrases.`;
    case "sublinear_tf":
      return v.toLowerCase() === "true"
        ? "A word said 10 times counts only a bit more than a word said once (log scaling)."
        : "Word counts are used as they are.";
    case "C":
      return `How closely the model fits the training data (${v}). Higher = fits more closely; lower = simpler, more cautious model.`;
    case "class_weight":
      return v === "balanced"
        ? "Small desks get extra weight during training, so they are not ignored."
        : "All complaints count equally during training, so big desks dominate.";
    case "max_iter":
      return `The training stops after at most ${v} rounds of adjustment.`;
    case "seed":
    case "random_state":
      return `Fixed random number (${v}) so the result can be repeated exactly.`;
    case "test_size":
      return `${pct(Number(v), 0)} of complaints were held back for testing.`;
    case "train_rows":
      return `${Number(v).toLocaleString("en-US")} complaints were used to train the model.`;
    case "test_rows":
      return `${Number(v).toLocaleString("en-US")} held-out complaints were used to score it.`;
    case "solver":
      return `The maths method used to train the model (${v}).`;
    case "stop_words":
      return v === "None" ? "Common words like “the” are kept." : `Common words are removed (${v} list).`;
    case "lowercase":
      return v.toLowerCase() === "true" ? "Upper and lower case are treated the same." : "Case matters.";
    default:
      return "";
  }
}

const PREFIXES: [string, string][] = [
  ["f1_", "F1 for "],
  ["recall_", "Recall for "],
  ["precision_", "Precision for "],
];

const METRIC_NAMES: Record<string, string> = {
  accuracy: "Accuracy",
  macro_f1: "Macro-F1",
  misroutes_per_1000: "Misroutes per 1,000",
  weighted_f1: "Weighted F1",
  train_seconds: "Training time (seconds)",
};

export function metricName(k: string) {
  if (METRIC_NAMES[k]) return METRIC_NAMES[k];
  for (const [pre, name] of PREFIXES) if (k.startsWith(pre)) return name + k.slice(pre.length).replace(/_/g, " ");
  return k.replace(/_/g, " ");
}

export function fmtMetric(k: string, v: number) {
  if (k.includes("per_1000") || k.includes("seconds")) return oneDecimal(v);
  if (k.includes("accuracy") || k.includes("recall") || k.includes("precision")) return pct(v);
  if (Math.abs(v) <= 1) return dec2(v);
  return oneDecimal(v);
}
