import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  TriangleAlert,
  CircleCheck,
  ChartNoAxesCombined,
  FileCheck2,
  Plus,
  History,
  Files,
  FlaskConical,
  Clock3,
  ChevronRight,
  Play,
} from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  Tooltip,
  XAxis,
  YAxis,
  BarChart,
  Bar,
} from "recharts";
import { date, Status, useApp } from "./common";
import { demo } from "./demo";
import { categories } from "./model";
export function Records({ all = false }) {
  const { history, load } = useApp();
  return (
    <section className="panel records">
      <div className="row pad">
        <h2>
          {all ? <History /> : <Clock3 />}
          {all ? "All audits" : "Recent audits"}
        </h2>
        {!all && (
          <Link className="link" to="/history">
            View history <ArrowRight />
          </Link>
        )}
      </div>
      {history.length ? (
        <div className="scroll">
          <table>
            <thead>
              <tr>
                {[
                  "Problem name",
                  "Difficulty",
                  "Quality",
                  "Critical",
                  "Publication status",
                  "Date",
                  "",
                ].map((k) => (
                  <th key={k}>{k}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {history.slice(0, all ? undefined : 5).map((a) => (
                <tr key={a.id}>
                  <td>
                    <Link to={"/report/" + a.id}>{a.p.title}</Link>
                  </td>
                  <td>
                    {a.difficulty
                      ? a.difficulty.min + "–" + a.difficulty.max
                      : "—"}
                  </td>
                  <td>{a.quality}/100</td>
                  <td>{a.counts[0]}</td>
                  <td>
                    <Status value={a.status} />
                  </td>
                  <td>{date(a.date)}</td>
                  <td>
                    <Link aria-label="View report" to={"/report/" + a.id}>
                      <ChevronRight />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="empty">
          <div className="emptyIcon">
            <Files />
          </div>
          <h3>No audits yet</h3>
          <p>Your audit results will appear here.</p>
          <button className="link" onClick={() => load()}>
            <Plus /> Start a new audit
          </button>
        </div>
      )}
    </section>
  );
}
export function Dashboard() {
  const { history: h, load, run } = useApp();
  const stats = [
    ["Total audits", h.length, FileCheck2, "purple"],
    [
      "Avg. quality score",
      h.length
        ? Math.round(h.reduce((s, a) => s + (a.quality || 0), 0) / h.length)
        : "—",
      ChartNoAxesCombined,
      "cyan",
    ],
    [
      "Critical issues",
      h.reduce((s, a) => s + a.counts[0], 0),
      TriangleAlert,
      "red",
    ],
    [
      "Ready to publish",
      h.filter((a) => a.status.startsWith("Ready")).length,
      CircleCheck,
      "green",
    ],
  ] as const;
  return (
    <>
      <div className="row heading">
        <div>
          <h1>Audit overview</h1>
          <p>Track problem quality and publication readiness.</p>
        </div>
        <button className="primary" onClick={() => load()}>
          <Plus />
          New Audit
        </button>
      </div>
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4 stats">
        {stats.map(([title, value, Icon, color], i) => (
          <div key={title} className="panel stat">
            <div className="flex items-center gap-3">
              <span className={"sq " + color}>
                <Icon />
              </span>
              {title}
            </div>
            <strong>{value}</strong>
            {i === 1 && <small> / 100</small>}
          </div>
        ))}
      </div>
      {!h.length ? (
        <section className="panel welcome">
          <div className="eyebrow">
            <FlaskConical /> DEMO PROBLEM
          </div>
          <h1>Run your first audit</h1>
          <p>
            Try <b>Maximum Pair Sum</b> to see how AlgoLens detects hidden
            flaws, checks complexity, and calibrates difficulty.
          </p>
          <div className="flex gap-3 flex-wrap">
            <button className="primary" onClick={() => run(demo())}>
              <Play fill="currentColor" />
              Run Demo Audit
            </button>
            <button onClick={() => load(demo())}>
              View problem <ArrowUpRight />
            </button>
          </div>
        </section>
      ) : h.length >= 2 ? (
        <section className="duo">
          {["Quality score trend", "Issues by category"].map((t, i) => (
            <div className="panel pad" key={t}>
              <h2>{t}</h2>
              <ResponsiveContainer width="100%" height={200}>
                {i ? (
                  <BarChart
                    layout="vertical"
                    data={categories.map((name) => ({
                      name,
                      count: h
                        .flatMap((a) => a.findings)
                        .filter((f) => f.category === name).length,
                    }))}
                  >
                    <XAxis type="number" allowDecimals={false} />
                    <YAxis type="category" dataKey="name" width={100} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#9875fa" radius={5} />
                  </BarChart>
                ) : (
                  <LineChart
                    data={[...h]
                      .reverse()
                      .map((a) => ({ name: a.p.title, score: a.quality }))}
                  >
                    <XAxis dataKey="name" />
                    <YAxis domain={[0, 100]} />
                    <Tooltip />
                    <Line dataKey="score" stroke="#22d3ee" strokeWidth={3} />
                  </LineChart>
                )}
              </ResponsiveContainer>
            </div>
          ))}
        </section>
      ) : null}
      <Records />
    </>
  );
}
