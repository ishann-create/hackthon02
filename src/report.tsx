import { useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import {
  Download,
  Gauge,
  CircleAlert,
  TriangleAlert,
  Timer,
  ShieldCheck,
  Radio,
  ScanSearch,
  ChevronDown,
  ChartNoAxesColumn,
  CircleCheck,
  PenLine,
  Copy,
  GitCompareArrows,
  SlidersHorizontal,
  ArrowRight,
} from "lucide-react";
import {
  ResponsiveContainer,
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from "recharts";
import { motion } from "motion/react";
import { categories, levels, growth, type Finding } from "./model";
import { amount, estimate, ops } from "./math";
import { compare } from "./score";
import { date, Status, useApp, type Audit, Lines } from "./common";
import { demo } from "./demo";
const tabs = [
  "Overview",
  "Findings",
  "Complexity",
  "Difficulty",
  "Edge Cases",
  "Samples",
  "Editorial",
  "Test Coverage",
];
const colors = ["#fa6475", "#ffad45", "#fcd34d", "#5de0f9", "#949db2"];
function Details({ f }: { f: Finding }) {
  return (
    <div className="stack">
      <p>{f.description}</p>
      <pre>{f.evidence}</pre>
      <p>
        <b>Impact</b> · {f.impact}
      </p>
      <p>
        <b>Correction</b> · {f.recommendation}
      </p>
      <small>
        {f.source} · {f.confidence} confidence
      </small>
    </div>
  );
}
function Issues({
  list,
  filters = false,
}: {
  list: Finding[];
  filters?: boolean;
}) {
  const [level, setLevel] = useState(""),
    [cat, setCat] = useState("");
  const visible = list.filter(
    (f) => (!level || f.severity === level) && (!cat || f.category === cat),
  );
  return (
    <div className="stack">
      {filters && (
        <div className="actions filters">
          <SlidersHorizontal />
          <select
            aria-label="Severity"
            onChange={(e) => setLevel(e.target.value)}
          >
            <option value="">All severities</option>
            {levels.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          <select
            aria-label="Category"
            onChange={(e) => setCat(e.target.value)}
          >
            <option value="">All categories</option>
            {categories.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </div>
      )}
      {visible.map((f) => (
        <details className="panel issue" key={f.id}>
          <summary>
            <Status value={f.severity} />
            <span>{f.title}</span>
            <small>{f.category}</small>
            <ChevronDown />
          </summary>
          <Details f={f} />
        </details>
      ))}
      {!visible.length && <p>No matching findings.</p>}
    </div>
  );
}
function MathSummary({ a }: { a: Audit }) {
  const r = a.runtime;
  return (
    <p>
      {a.p.complexity || "Growth unverified"} · N = {a.p.n || "unknown"} ·{" "}
      {a.p.time || "—"} s · {a.p.memory || "—"} MB
      <br />
      {r
        ? amount(r.count) +
          " operations / " +
          amount(r.limit) +
          " budget · " +
          r.risk +
          " risk"
        : "Operation budget unverified"}
    </p>
  );
}
function Playground({ a }: { a: Audit }) {
  const [n, N] = useState(a.p.n),
    [time, T] = useState(a.p.time),
    [c, C] = useState<string>(a.p.complexity);
  const r =
    +time >= 0.001 && +time <= 86400 && +n <= 1e15
      ? estimate(+n, +time, c, a.budget)
      : null;
  const lines = [
    ...new Set([
      c,
      ...growth
        .slice(
          0,
          growth.findIndex((x) => x === c),
        )
        .slice(-2),
      "Budget",
    ]),
  ];
  const data =
    r && Number.isInteger(+n)
      ? Array.from({ length: Math.min(31, +n) }, (_, i) => {
          const x =
            1 + Math.round(((+n - 1) * i) / Math.max(1, Math.min(+n - 1, 30)));
          return {
            x,
            ...Object.fromEntries(
              lines.map((l) => [
                l,
                Math.log10(
                  l === "Budget"
                    ? r.limit
                    : ops(
                        x,
                        growth.findIndex((g) => g === l),
                      ),
                ),
              ]),
            ),
          };
        })
      : [];
  return (
    <div className="panel pad stack">
      <h2>Complexity playground</h2>
      <div>
        <small>Submitted values · original estimate</small>
        <MathSummary a={a} />
      </div>
      <div className="grid sm:grid-cols-3 gap-4">
        <label>
          Maximum N
          <input type="number" value={n} onChange={(e) => N(e.target.value)} />
        </label>
        <label>
          Seconds
          <input
            type="number"
            step="any"
            value={time}
            onChange={(e) => T(e.target.value)}
          />
        </label>
        <label>
          Growth
          <select value={c} onChange={(e) => C(e.target.value)}>
            <option value="">Select</option>
            {growth.map((g) => (
              <option key={g}>{g}</option>
            ))}
          </select>
        </label>
      </div>
      {r && +n <= 1e15 && Number.isInteger(+n) && +time <= 86400 ? (
        <>
          <h3>
            {amount(r.count)} estimated operations · {amount(r.limit)} budget{" "}
            <Status value={r.risk} />
          </h3>
          <p>
            {r.count > r.limit
              ? "Estimated growth exceeds the budget. " +
                (r.target
                  ? "Investigate " + r.target + " or better if feasible."
                  : "Consider revisiting the limits.")
              : "Estimated growth fits the operation budget. Benchmark worst cases."}
          </p>
          <ResponsiveContainer height={270} width="100%">
            <LineChart data={data}>
              <CartesianGrid stroke="#2b3140" />
              <XAxis
                dataKey="x"
                type="number"
                domain={+n === 1 ? [0, 1] : ["dataMin", "dataMax"]}
                tickFormatter={(v) =>
                  Number(v).toLocaleString("en-US", { notation: "compact" })
                }
              />
              <YAxis tickFormatter={(v) => "10^" + v} />
              <Legend />
              <Tooltip
                formatter={(v) =>
                  amount(Math.min(Number.MAX_VALUE, 10 ** Number(v)))
                }
              />
              {lines.map((l, i) => (
                <Line
                  key={l}
                  dataKey={l}
                  stroke={["#a78bfa", "#22d3ee", "#34d399", "#ffc45e"][i]}
                  strokeDasharray={l === "Budget" ? "6 4" : ""}
                  strokeWidth={2}
                  dot={+n === 1}
                  isAnimationActive={false}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </>
      ) : (
        <p>
          Unverified. Enter a positive integer N up to 10¹⁵, 0.001 to 86400
          seconds and a complexity.
        </p>
      )}
      <p>
        Logarithmic operation scale, capped at floating-point range. The{" "}
        {a.budget} million operations/s heuristic ignores language, hardware and
        constant factors. Alternatives illustrate growth only.
      </p>
    </div>
  );
}
function Difficulty({ a }: { a: Audit }) {
  const d = a.difficulty,
    r = +a.p.rating;
  return (
    <div className="stack">
      <h2>Difficulty calibration</h2>
      <p>Proposed rating · {r || "Unverified"}</p>
      {d ? (
        <>
          <h3>
            {d.min}–{d.max} · {d.confidence} confidence
          </h3>
          <div className="track">
            <i
              style={{
                marginLeft: d.min / 50 + "%",
                width: (d.max - d.min) / 50 + "%",
              }}
            />
          </div>
          <small>
            0 — 5000 · Unofficial Codeforces-style estimate{" "}
            {r
              ? " · Midpoint difference " +
                signed(Math.round((d.min + d.max) / 2 - r))
              : ""}
          </small>
          <p>{d.concepts.join(" · ")}</p>
          <p>{d.reasoning}</p>
        </>
      ) : (
        <p>Unverified. Supply algorithm and prerequisite tags.</p>
      )}
    </div>
  );
}
function EdgeList({ a }: { a: Audit }) {
  const { toast } = useApp();
  return (
    <div className="duo">
      {a.edges.map((e, i) => (
        <div className="panel pad stack" key={i}>
          <div className="row">
            <h3>{e.title}</h3>
            <button
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(e.input);
                  toast("Input copied");
                } catch {
                  toast("Clipboard unavailable. Select the input to copy.");
                }
              }}
            >
              <Copy />
              Copy
            </button>
          </div>
          <small>
            {e.ai ? "AI suggestion · " : "Local check · "}
            {e.constraintStatus}
          </small>
          <pre>{e.input}</pre>
          {e.expectedOutput !== null && (
            <p>
              {e.ai
                ? "Predicted output · unverified"
                : "Expected for distinct indices"}{" "}
              · {e.expectedOutput}
            </p>
          )}
          <p>
            {e.purpose} Watch for {e.bug.toLowerCase()}
          </p>
        </div>
      ))}
    </div>
  );
}
function Overview({ a, showAll }: { a: Audit; showAll: () => void }) {
  const count = a.findings.length;
  const blockers = a.findings.filter((f) => f.severity === "Critical");
  const clear = a.status.startsWith("Ready");
  const guidance = clear
    ? "Run independent tests before publishing."
    : a.provisional
      ? "Complete missing information and repeat the review."
      : "Resolve the priority findings and re-audit before publishing.";
  const unverified = [
    ...a.missing,
    ...(!a.ai ? ["semantic review", "unintended approaches"] : []),
    "code execution",
  ];
  return (
    <div className="stack">
      <div className="overviewGrid">
        <section className="panel pad reviewPanel">
          <div className="row">
            <h2>
              <ScanSearch />
              Executive summary
            </h2>
            <small>
              {a.scores.filter((v) => v !== null).length} of 6 categories
            </small>
          </div>
          <p>
            {blockers.length
              ? blockers
                  .slice(0, 2)
                  .map((f) => f.description)
                  .join(" ")
              : a.ai?.summary ||
                a.findings[0]?.description ||
                "No issues detected in the checks performed."}{" "}
            {guidance}
          </p>
          {count > 0 ? (
            <>
              <div className="row priority">
                <h3>Priority fixes</h3>
                <button className="link" onClick={showAll}>
                  All findings ({count}) <ArrowRight />
                </button>
              </div>
              <Issues list={a.findings.slice(0, 4)} />
            </>
          ) : (
            <div className="positive">
              <h3>
                <CircleCheck /> Checks passed
              </h3>
              <Lines list={a.strengths} />
            </div>
          )}
        </section>
        <section className="panel pad distribution">
          <div className="row">
            <h2>
              <ChartNoAxesColumn />
              Severity distribution
            </h2>
            <b>{count} total</b>
          </div>
          {count > 0 ? (
            <>
              <div className="severityTrack">
                {a.counts.map(
                  (v, i) =>
                    v > 0 && (
                      <i key={i} style={{ flex: v, background: colors[i] }} />
                    ),
                )}
              </div>
              {levels.map((x, i) => (
                <div className="row severityLine" key={x}>
                  <span>
                    <i style={{ background: colors[i] }} />
                    {x}
                  </span>
                  <b>{a.counts[i]}</b>
                </div>
              ))}
            </>
          ) : (
            <div className="pass">
              <ShieldCheck />
              No findings reported
            </div>
          )}
        </section>
      </div>
      <div className="overviewGrid">
        <section className="panel pad">
          <h2>
            <Gauge />
            Category scores
          </h2>
          <div
            className={a.scores.every((v) => v !== null) ? "scoreLayout" : ""}
          >
            {a.scores.every((v) => v !== null) && (
              <ResponsiveContainer width="100%" height={224}>
                <RadarChart
                  outerRadius="66%"
                  data={categories.map((_, i) => ({
                    name: [
                      "Clarity",
                      "Limits",
                      "Samples",
                      "Editorial",
                      "Tests",
                      "Design",
                    ][i],
                    score: a.scores[i],
                  }))}
                >
                  <PolarGrid stroke="#40485f" />
                  <PolarRadiusAxis
                    domain={[0, 100]}
                    tick={false}
                    axisLine={false}
                  />
                  <PolarAngleAxis dataKey="name" tick={{ fill: "#bfc6db" }} />
                  <Radar
                    dataKey="score"
                    stroke="#ad8bff"
                    fill="#8b5cf6"
                    fillOpacity={0.36}
                  />
                  <Tooltip />
                </RadarChart>
              </ResponsiveContainer>
            )}
            <div>
              {categories.map((x, i) => (
                <div key={x} className="row item">
                  {x}
                  <b>{a.scores[i] ?? "Unverified"}</b>
                </div>
              ))}
            </div>
          </div>
        </section>
        <section className="panel pad stack">
          {!!count && a.strengths.length > 0 && (
            <>
              <h2>
                <CircleCheck />
                Key strengths
              </h2>
              <Lines list={a.strengths} />
            </>
          )}
          <h3>Unverified</h3>
          <p className="unverified">{unverified.join(", ")}</p>
        </section>
      </div>
      {a.ai && (
        <div className="duo">
          <section className="panel pad stack">
            <h2>Potential alternative approaches</h2>
            <small>Gemini suggestions · runtime unverified</small>
            <Lines list={a.ai.unintendedApproaches} />
          </section>
          <section className="panel pad stack">
            <h2>Publication recommendations</h2>
            {blockers.length > 0 && <p>{a.ai.summary}</p>}
            <Lines list={a.ai.publicationRecommendations} />
          </section>
        </div>
      )}
      <details className="panel">
        <summary>Scoring methodology</summary>
        <p>
          Statement and constraints each weigh 20%. Samples, editorial, test
          coverage and design each weigh 15%. Each assessed category starts at
          100 and loses 35 / 20 / 10 / 5 / 0 points per unique critical / high /
          medium / low / informational finding, down to zero. The rounded
          weighted mean excludes unverified categories. Coverage sums assessed
          weights. Below 85%, without input or output definitions, with
          incomplete examples, or without constraints and sample checks, results
          are provisional. Ready requires adequate coverage, at least 90 and no
          high or critical issues. Scores reflect available checks only.
        </p>
      </details>
    </div>
  );
}
export function Report() {
  const { history, run, load, online } = useApp(),
    { id } = useParams();
  const a = history.find((a) => a.id === id),
    [tab, set] = useState(0);
  if (!a)
    return <Link to="/history">Report unavailable · Return to history</Link>;
  const d = a.difficulty;
  return (
    <>
      <div className="onlyPrint">
        <h1>AlgoLens AI · {a.p.title}</h1>
        <p>
          {date(a.date)} · {a.ai ? "Hybrid" : "Local"} · {a.status}
        </p>
        <h2>
          Quality {a.quality}/100 {a.provisional ? "(provisional)" : ""} ·
          Coverage {a.coverage}%
        </h2>
        <MathSummary a={a} />
        <Difficulty a={a} />
        <p>
          Unverified ·{" "}
          {[
            ...a.missing,
            ...(!a.ai ? ["semantic review"] : []),
            "code execution",
          ].join(", ")}
        </p>
        <h2>Findings & corrections</h2>
        {a.findings.map((f) => (
          <article key={f.id}>
            <h3>
              {f.severity} · {f.title}
            </h3>
            <Details f={f} />
          </article>
        ))}
        <h2>Generated edge cases</h2>
        <EdgeList a={a} />
      </div>
      <div className="screen stack report">
        <div className="row reportTitle">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1>{a.p.title}</h1>
              <Status value={a.status} />
            </div>
            <p className="meta">
              <Radio />
              {a.ai
                ? "Hybrid analysis · Gemini + local checks"
                : a.error
                  ? "Local checks · AI review failed"
                  : "Local analysis"}
              <span>·</span>
              {date(a.date)}
            </p>
          </div>
          <div className="actions">
            <button onClick={() => window.print()}>
              <Download />
              Export Report
            </button>
            <button className="primary" onClick={() => load(a.p, a.id)}>
              <PenLine />
              Edit & Re-audit
            </button>
          </div>
        </div>
        <div className="revision">
          {a.previous ? (
            <Link
              className="link"
              to={"/compare?a=" + a.previous + "&b=" + a.id}
            >
              <GitCompareArrows />
              Compare revisions
            </Link>
          ) : a.p.title === "Maximum Pair Sum" && a.p.rating === "1800" ? (
            <button className="link" onClick={() => run(demo(true), a.id)}>
              Audit corrected demo <ArrowRight />
            </button>
          ) : null}
        </div>
        {a.error && (
          <div className="notice">
            {a.error}{" "}
            {online && !a.omitted ? (
              <button onClick={() => run(a.p, a.previous, a.id)}>
                Retry AI
              </button>
            ) : (
              "Edit and re-audit with code to retry."
            )}
          </div>
        )}
        <div className="panel summary metrics">
          <div className="quality">
            <div className="scoreRing">
              <svg viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="44" stroke="#303747" />
                <motion.circle
                  cx="50"
                  cy="50"
                  r="44"
                  stroke="#9d75ff"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: (a.quality || 0) / 100 }}
                  transition={{ duration: 0.65 }}
                />
              </svg>
              <strong>{a.quality}</strong>
            </div>
            <div>
              <h3>Quality score</h3>
              <small>{a.coverage}% category coverage</small>
              {a.provisional && <div className="amber">Provisional</div>}
            </div>
          </div>
          {(
            [
              [
                Gauge,
                "Difficulty",
                d ? d.min + "–" + d.max : "Unverified",
                "#b79aff",
              ],
              [
                CircleAlert,
                "Critical issues",
                a.counts[0],
                a.counts[0] ? colors[0] : "#46d399",
              ],
              [
                TriangleAlert,
                "Warnings",
                a.counts[1] + a.counts[2] + a.counts[3],
                a.counts.slice(1, 4).some(Boolean) ? colors[1] : "#46d399",
              ],
              [
                Timer,
                "Complexity risk",
                a.runtime?.risk || "Unverified",
                a.runtime?.risk === "High"
                  ? colors[0]
                  : a.runtime?.risk === "Low"
                    ? "#46d399"
                    : colors[1],
              ],
            ] as const
          ).map(([Icon, label, value, tone]) => (
            <div className="metric" key={label}>
              <small>
                <Icon style={{ color: tone }} />
                {label}
              </small>
              <strong
                style={{ color: label === "Difficulty" ? "white" : tone }}
              >
                {value}
              </strong>
            </div>
          ))}
        </div>
        <div className="tabs">
          {tabs.map((x, i) => (
            <button
              key={x}
              aria-pressed={tab === i}
              className={tab === i ? "selected" : ""}
              onClick={(e) => {
                set(i);
                e.currentTarget.scrollIntoView({
                  block: "nearest",
                  inline: "nearest",
                });
              }}
            >
              {x}
            </button>
          ))}
        </div>
        {
          [
            <Overview
              a={a}
              showAll={() => {
                set(1);
                window.scrollTo(0, 0);
                document.querySelector(".shell")?.scrollTo(0, 0);
              }}
            />,
            <Issues list={a.findings} filters />,
            <Playground a={a} />,
            <div className="panel pad">
              <Difficulty a={a} />
            </div>,
            <EdgeList a={a} />,
            ...[5, 6, 7].map((i) => (
              <div className="stack">
                <div className="panel pad stack">
                  <h2>{tabs[i]}</h2>
                  {i === 5 ? (
                    <>
                      {a.samples.length ? (
                        <Lines list={a.samples} />
                      ) : (
                        <p>
                          Unverified. Add a sample input and expected output to
                          check examples.
                        </p>
                      )}
                      {a.p.samples.map((s, j) => (
                        <pre key={j}>
                          {s.input}
                          {"\nSubmitted output → "}
                          {s.output}
                        </pre>
                      ))}
                    </>
                  ) : i === 6 ? (
                    <p>{a.p.editorial || "Editorial unverified"}</p>
                  ) : (
                    <>
                      <p>
                        Coverage reflects mentions in the supplied strategy and
                        edge cases. Test files are unverified.
                      </p>
                      {a.coverageList.map((x) => (
                        <div className="row" key={x.name}>
                          {x.name}
                          <Status value={x.status} />
                        </div>
                      ))}
                    </>
                  )}
                  {a.ai ? (
                    <Lines
                      list={
                        [
                          a.ai.sampleReviews,
                          a.ai.editorialReview,
                          a.ai.testCoverage,
                        ][i - 5]
                      }
                    />
                  ) : (
                    <p>Semantic review unverified.</p>
                  )}
                </div>
                <Issues
                  list={a.findings.filter(
                    (f) => f.category === categories[i - 3],
                  )}
                />
              </div>
            )),
          ][tab]
        }
      </div>
    </>
  );
}
const signed = (v: number) => (v > 0 ? "+" + v : String(v));
export function Compare() {
  const { history: h, run, load } = useApp(),
    [params] = useSearchParams();
  const [left, L] = useState(params.get("a") || h[1]?.id),
    [right, R] = useState(params.get("b") || h[0]?.id);
  const a = h.find((x) => x.id === left),
    b = h.find((x) => x.id === right);
  if (!a || !b)
    return (
      <div className="panel pad stack">
        <h1>Compare audits</h1>
        <p>Run two audits to compare their scores and findings.</p>
        {!h.length ? (
          <button onClick={() => run(demo())}>Run original demo</button>
        ) : h[0].p.title === "Maximum Pair Sum" && h[0].p.rating === "1800" ? (
          <button onClick={() => run(demo(true), h[0].id)}>
            Audit corrected demo
          </button>
        ) : (
          <button onClick={() => load(h[0].p, h[0].id)}>
            Edit &amp; Re-audit
          </button>
        )}
      </div>
    );
  return (
    <div className="stack comparison">
      <div className="row">
        <h1>Compare audits</h1>
        <h2
          className={
            b.quality! > a.quality!
              ? "green"
              : b.quality! < a.quality!
                ? "red"
                : ""
          }
        >
          Score change · {signed(b.quality! - a.quality!)}
        </h2>
      </div>
      <div className="duo">
        {[a, b].map((x, i) => (
          <div className="panel pad stack" key={i}>
            <label>
              {i ? "After" : "Before"}
              <select
                value={x.id}
                onChange={(e) => {
                  const id = e.target.value;
                  if (i) {
                    if (id === left) L(right);
                    R(id);
                  } else {
                    if (id === right) R(left);
                    L(id);
                  }
                }}
              >
                {h.map((y) => (
                  <option key={y.id} value={y.id}>
                    {y.p.title} · {y.quality}/100 ·{" "}
                    {new Date(y.date).toLocaleString()}
                  </option>
                ))}
              </select>
            </label>
            <div className="row">
              <h1>
                {x.quality}
                <small> / 100</small>
              </h1>
              <Status value={x.status} />
            </div>
            <div className="track">
              <i style={{ width: x.quality + "%" }} />
            </div>
            <p>
              {x.ai ? "Hybrid" : "Local"} · {x.findings.length} findings ·{" "}
              {x.counts[0]} critical · {x.coverage}% assessed
            </p>
            <Link className="link" to={"/report/" + x.id}>
              View report
            </Link>
          </div>
        ))}
      </div>
      <div className="panel pad stack">
        <h2>Category changes</h2>
        {a.id === b.id && (
          <p>Select two different reports to compare revisions.</p>
        )}
        {!!a.ai !== !!b.ai && (
          <p>Review modes differ. Changes may reflect the checks performed.</p>
        )}
        {a.p.title !== b.p.title && (
          <p>
            These reports have different titles. Check that they refer to the
            same problem.
          </p>
        )}
        {a.budget !== b.budget && (
          <p>
            Operation budgets differ. Compare runtime estimates using the same
            budget.
          </p>
        )}
        {a.coverage !== b.coverage && (
          <p>Assessment coverage differs. Interpret changes with care.</p>
        )}
        {categories.map((x, i) => (
          <div className="changeRow" key={x}>
            <span>{x}</span>
            <div className="deltaTrack" aria-hidden="true">
              {a.scores[i] !== null && b.scores[i] !== null && (
                <>
                  <i style={{ width: a.scores[i] + "%" }} />
                  <i style={{ width: b.scores[i] + "%" }} />
                </>
              )}
            </div>
            <b>
              {a.scores[i] === null || b.scores[i] === null
                ? "Unverified"
                : a.scores[i] +
                  " → " +
                  b.scores[i] +
                  " (" +
                  signed(b.scores[i]! - a.scores[i]!) +
                  ")"}
            </b>
          </div>
        ))}
      </div>
      <div className="changes">
        {Object.entries(compare(a.findings, b.findings)).map(
          ([title, list]) => (
            <div key={title} className="panel pad stack">
              <h2>
                {title} · {list.length}
              </h2>
              {list.length ? (
                <Lines list={list.map((f) => f.title)} />
              ) : (
                <p>None</p>
              )}
            </div>
          ),
        )}
      </div>
    </div>
  );
}
