"use client";
import { api, useApi } from "@/lib/api";
import { fmtInt, pct } from "@/lib/format";
import type { Audit } from "@/lib/types";
import { ApiStatus, Bar, Explain, HowToRead, TableScroll } from "@/components/ui";

export default function AuditView() {
  const state = useApi(api.audit, "audit");
  return (
    <>
      <h1 className="text-3xl font-bold mb-4">Data audit</h1>
      <HowToRead>
        <p>This page describes the complaint data before any model is trained.</p>
        <p>
          First, the desk mix: how many complaints each desk gets. Then five quick checks on the text, the most repeated
          openings, and how the data was split into a training part and a test part.
        </p>
        <p>At the end is “My reading”: the learner’s own note on what the numbers mean.</p>
      </HowToRead>
      <ApiStatus state={state} what="the data audit" />
      {state.data && <AuditBody a={state.data} />}
    </>
  );
}

function AuditBody({ a }: { a: Audit }) {
  const desks = [...a.desks].sort((x, y) => y.complaints - x.complaints);
  const max = desks[0]?.complaints ?? 0;
  const big = desks[0];
  const small = desks[desks.length - 1];
  const m = a.measures;
  const s = a.split;

  return (
    <div className="space-y-10">
      <section aria-labelledby="mix-h">
        <h2 id="mix-h" className="text-2xl font-bold mb-2">
          Desk mix
        </h2>
        {big && small && (
          <p className="prose-width mb-3" id="mix-summary">
            {fmtInt(a.rows)} complaints in total. {big.desk} has the most: {fmtInt(big.complaints)} ({pct(big.share)}).{" "}
            {small.desk} has the fewest: {fmtInt(small.complaints)} ({pct(small.share)}). The biggest desk has{" "}
            {Math.round(big.complaints / Math.max(1, small.complaints))} times as many complaints as the smallest.
          </p>
        )}
        <figure aria-describedby="mix-summary" className="card">
          <figcaption className="font-semibold mb-3">Complaints per desk (all {fmtInt(a.rows)} complaints)</figcaption>
          <ul className="space-y-2">
            {desks.map((d) => (
              <li key={d.desk} className="grid grid-cols-1 sm:grid-cols-[12rem_1fr_9rem] gap-x-3 items-center">
                <span className="font-semibold">{d.desk}</span>
                <Bar value={d.complaints} max={max} />
                <span className="sm:text-right tabular-nums">
                  {fmtInt(d.complaints)} ({pct(d.share)})
                </span>
              </li>
            ))}
          </ul>
        </figure>
        <details className="mt-3">
          <summary>Show the desk mix as a table</summary>
          <TableScroll label="Desk mix table">
            <table className="data-table mt-2">
              <caption>Complaints per desk, and how many went to training and testing.</caption>
              <thead>
                <tr>
                  <th scope="col">Desk</th>
                  <th scope="col" className="num">Complaints</th>
                  <th scope="col" className="num">Share</th>
                  <th scope="col" className="num">Training</th>
                  <th scope="col" className="num">Test</th>
                </tr>
              </thead>
              <tbody>
                {desks.map((d) => (
                  <tr key={d.desk}>
                    <th scope="row">{d.desk}</th>
                    <td className="num">{fmtInt(d.complaints)}</td>
                    <td className="num">{pct(d.share)}</td>
                    <td className="num">{fmtInt(d.train)}</td>
                    <td className="num">{fmtInt(d.test)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableScroll>
        </details>
      </section>

      <section aria-labelledby="measures-h">
        <h2 id="measures-h" className="text-2xl font-bold mb-3">
          Five checks on the data
        </h2>
        <ol className="space-y-4">
          <Measure
            title="Majority baseline"
            value={pct(m.majority_accuracy)}
            text={`${m.majority_desk} is the biggest desk. Always picking it is right ${pct(m.majority_accuracy)} of the time.`}
            explain={`Any router must beat ${pct(m.majority_accuracy)} accuracy. Scoring ${pct(m.majority_accuracy)} adds nothing over “always ${m.majority_desk}”.`}
          />
          <Measure
            title="Complaint length"
            value={`${fmtInt(m.median_length)} characters (median)`}
            text={`Half of the complaints are shorter than ${fmtInt(m.median_length)} characters. Only 1 in 100 is longer than ${fmtInt(m.p99_length)} characters.`}
            explain={`The median is the middle value when all complaints are sorted by length. The “99th percentile” (${fmtInt(m.p99_length)}) is the length that 99% of complaints stay under.`}
          />
          <Measure
            title="Masked text (XXXX)"
            value={`${pct(m.xxxx_share, 0)} of complaints`}
            text={`${pct(m.xxxx_share, 0)} of complaints contain “XXXX”. This is where personal details such as names, dates and account numbers were hidden.`}
            explain={`“XXXX” replaces private details before the data is published. Since it appears in ${pct(m.xxxx_share, 0)} of complaints, it says almost nothing about which desk a complaint belongs to.`}
          />
          <Measure
            title="Repeated openings"
            value={`${fmtInt(m.dup_first60_rows)} complaints`}
            text={`${fmtInt(m.dup_first60_rows)} complaints start with the same first 60 characters as at least one other complaint. They form ${fmtInt(m.dup_first60_groups)} groups. Ignoring upper/lower case, the count is ${fmtInt(m.dup_first60_nocase_rows)}.`}
            explain={`We compare the first 60 characters of each complaint. When many complaints start the same way, they are often copied from a template letter. That is ${pct(m.dup_first60_rows / Math.max(1, a.rows))} of all complaints.`}
          />
          <Measure
            title="Missing values"
            value={fmtInt(a.missing_values)}
            text={
              a.missing_values === 0
                ? "No empty fields were found in the data."
                : `${fmtInt(a.missing_values)} empty fields were found in the data.`
            }
            explain="A missing value is an empty field, for example a complaint with no text or no desk."
          />
        </ol>
      </section>

      <section aria-labelledby="open-h">
        <h2 id="open-h" className="text-2xl font-bold mb-3">
          Most repeated openings
        </h2>
        <TableScroll label="Most repeated openings">
          <table className="data-table">
            <caption>The first 60 characters that appear most often, and how many complaints start with them.</caption>
            <thead>
              <tr>
                <th scope="col">Opening (first 60 characters)</th>
                <th scope="col" className="num">Complaints</th>
              </tr>
            </thead>
            <tbody>
              {a.top_openings.map((t) => (
                <tr key={t.opening}>
                  <td>
                    <q className="break-words">{t.opening}</q>
                  </td>
                  <td className="num">{fmtInt(t.count)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableScroll>
      </section>

      <section aria-labelledby="split-h">
        <h2 id="split-h" className="text-2xl font-bold mb-3">
          How the data was split
        </h2>
        <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-[16rem_1fr] prose-width">
          <dt className="font-semibold">Training part</dt>
          <dd>{fmtInt(s.train_rows)} complaints (the model learns from these)</dd>
          <dt className="font-semibold">Test part</dt>
          <dd>
            {fmtInt(s.test_rows)} complaints ({pct(s.test_size, 0)}, held out: the model never sees them while learning)
          </dd>
          <dt className="font-semibold">Stratified by</dt>
          <dd>{s.stratified_by}: each desk has the same share in both parts</dd>
          <dt className="font-semibold">Seed</dt>
          <dd>{s.seed}: a fixed random number, so the same split comes out every time</dd>
          <dt className="font-semibold">Openings on both sides</dt>
          <dd>{fmtInt(s.openings_both_sides)} different 60-character openings appear in both the training and the test part</dd>
          <dt className="font-semibold">Test complaints with such an opening</dt>
          <dd>
            {fmtInt(s.test_rows_with_shared_opening)} of {fmtInt(s.test_rows)} test complaints (
            {pct(s.test_rows_with_shared_opening / Math.max(1, s.test_rows))}) start the same way as a training complaint
          </dd>
        </dl>
        <div className="mt-3">
          <Explain label="Train/test split">
            <p>
              The {fmtInt(s.train_rows)} training complaints teach the model. The {fmtInt(s.test_rows)} test complaints are
              kept back and used only to score it, like an exam with unseen questions.
            </p>
            <p>
              {fmtInt(s.test_rows_with_shared_opening)} test complaints share their opening with a training complaint. For
              those, the model may have seen very similar text while learning.
            </p>
          </Explain>
        </div>
      </section>

      <section aria-labelledby="reading-h" className="card">
        <h2 id="reading-h" className="text-2xl font-bold mb-2">
          My reading
        </h2>
        {a.my_reading ? (
          <div className="prose-width space-y-3">
            {a.my_reading.split(/\n\s*\n/).map((para, i) => (
              <p key={i} className="whitespace-pre-line">
                {para}
              </p>
            ))}
          </div>
        ) : (
          <p className="text-muted">
            Not written yet. Add it under the heading “## What the baseline means (my reading)” in{" "}
            <code>reports/audit.md</code>.
          </p>
        )}
      </section>
    </div>
  );
}

function Measure({ title, value, text, explain }: { title: string; value: string; text: string; explain: string }) {
  return (
    <li className="card">
      <h3 className="text-lg font-bold">{title}</h3>
      <p className="text-2xl font-bold my-1">{value}</p>
      <p className="prose-width">{text}</p>
      <div className="mt-2">
        <Explain label={title}>
          <p>{explain}</p>
        </Explain>
      </div>
    </li>
  );
}
