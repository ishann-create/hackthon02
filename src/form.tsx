import { useState } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { Plus, Trash2, ScanLine, FlaskConical, ArrowRight } from "lucide-react";
import {
  problem,
  growth,
  languages,
  empty,
  sample,
  type Problem,
} from "./model";
import { demo } from "./demo";
import { useApp } from "./common";
const sections = [
  "Problem information",
  "Sample tests",
  "Reference solution",
  "Editorial & testing",
];
const fields = {
  title: ["Problem title", "e.g. Maximum Pair Sum"],
  statement: [
    "Problem statement",
    "Describe the task, definitions and objective…",
    6,
  ],
  input: ["Input format", "Describe each line of input", 3],
  output: ["Output format", "What should be printed?", 3],
  constraints: ["Constraints", "2 <= N <= 200000", 3],
  time: ["Time limit (s)", "1"],
  memory: ["Memory limit (MB)", "256"],
  rating: ["Proposed difficulty", "1200"],
  tags: ["Problem tags", "Arrays, greedy"],
  algorithm: ["Intended algorithm", "Explain the intended approach", 4],
  complexity: ["Time complexity", "Select complexity", growth],
  space: ["Space complexity", "O(1) auxiliary"],
  n: ["Maximum input size N", "200000"],
  language: ["Programming language", "Select language", languages],
  code: [
    "Reference solution",
    "Paste source here. Code is never executed.",
    14,
  ],
  editorial: ["Editorial explanation", "Walk through the main observations", 6],
  proof: ["Correctness proof", "Explain why the algorithm always works", 5],
  strategy: [
    "Test generation strategy",
    "Describe generators, stress tests and boundary coverage",
    4,
  ],
  edges: ["Existing edge cases", "List cases already covered", 4],
} as const;
export function Form({
  initial,
  previous,
}: {
  initial: Problem;
  previous?: string;
}) {
  const { run, load, history, online } = useApp();
  const { register, control, watch, handleSubmit, reset } = useForm<Problem>({
    defaultValues: initial,
  });
  const {
    fields: rows,
    remove,
    append,
  } = useFieldArray({ control, name: "samples" });
  const [tab, set] = useState(0),
    [errors, mark] = useState<Record<string, string>>({});
  const value = watch(),
    percent = Math.round(
      (Object.values(value).filter((v) =>
        typeof v === "string"
          ? v.trim().length
          : v.length &&
            v.every(
              (s: { input: string; output: string }) =>
                s.input.trim() && s.output.trim(),
            ),
      ).length /
        Object.keys(value).length) *
        100,
    );
  const submit = handleSubmit((data) => {
    const result = problem.safeParse(data);
    if (result.success) return run(result.data, previous);
    const issues = result.error.issues;
    requestAnimationFrame(() => {
      const field = document.getElementsByName(issues[0].path.join("."))[0];
      field?.focus();
      field?.scrollIntoView({ block: "center" });
    });
    mark(Object.fromEntries(issues.map((x) => [x.path.join("."), x.message])));
    const key = String(issues[0].path[0]);
    set(
      key === "samples"
        ? 1
        : Object.keys(fields).indexOf(key) < 9
          ? 0
          : Object.keys(fields).indexOf(key) < 15
            ? 2
            : 3,
    );
  });
  return (
    <form
      onSubmit={submit}
      onChange={(e) => {
        const name = e.target.getAttribute("name") || "";
        if (errors[name]) mark({ ...errors, [name]: "" });
      }}
    >
      <div className="row heading">
        <div>
          <h1>{previous ? "Edit audit" : "New audit"}</h1>
          <p>Only the title and statement are required.</p>
        </div>
        <div className="actions">
          <button
            type="button"
            onClick={() => {
              reset(empty);
              mark({});
              set(0);
            }}
          >
            Clear form
          </button>
          <button type="button" onClick={() => load(demo(), previous)}>
            <FlaskConical />
            Load demo problem
          </button>
        </div>
      </div>
      {previous && (
        <div className="notice">
          Re-audit this revision
          {history.find((a) => a.id === previous)?.p.title ===
            "Maximum Pair Sum" && (
            <>
              {" "}
              or{" "}
              <button
                type="button"
                className="link"
                onClick={() => load(demo(true), previous)}
              >
                load the corrected demo
              </button>
            </>
          )}
          {!value.code && history.find((a) => a.id === previous)?.omitted
            ? " · Paste the reference code again for a complete review."
            : ""}
        </div>
      )}
      <section className="panel">
        <div className="pad row">
          <h2>Problem details</h2>
          <span>{percent}% complete</span>
        </div>
        <div className="track">
          <i style={{ width: percent + "%" }} />
        </div>
        <div className="tabs">
          {sections.map((s, i) => (
            <button
              type="button"
              key={s}
              className={tab === i ? "selected" : ""}
              onClick={() => set(i)}
            >
              {i + 1}. {s}
            </button>
          ))}
        </div>
        <div className="pad grid md:grid-cols-2 gap-5">
          {(Object.keys(fields) as (keyof typeof fields)[]).map((key, i) => {
            if ((i < 9 ? 0 : i < 15 ? 2 : 3) !== tab) return null;
            const [name, hint, type] = fields[key];
            return (
              <label
                className={
                  i < 2 || i === 4 || i === 9 || i >= 14 ? "md:col-span-2" : ""
                }
                key={key}
              >
                {name}
                {i < 2 ? " *" : ""}
                {typeof type === "number" ? (
                  <textarea
                    rows={type}
                    className={key === "code" ? "mono" : ""}
                    placeholder={hint}
                    {...register(key)}
                  />
                ) : type ? (
                  <select {...register(key)}>
                    <option value="">{hint}</option>
                    {type.map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                ) : (
                  <input placeholder={hint} {...register(key)} />
                )}
                <em>{errors[key]}</em>
              </label>
            );
          })}
          {tab === 1 && (
            <div className="md:col-span-2 stack">
              {rows.map((r, i) => (
                <div key={r.id} className="panel pad stack">
                  <div className="row">
                    <h3>Sample {i + 1}</h3>
                    <button
                      type="button"
                      onClick={() => remove(i)}
                      aria-label="Remove sample"
                    >
                      <Trash2 />
                    </button>
                  </div>
                  {(["input", "output", "explanation"] as const).map((k) => (
                    <label key={k}>
                      {
                        {
                          input: "Sample input",
                          output: "Expected output",
                          explanation: "Explanation",
                        }[k]
                      }
                      <textarea rows={2} {...register(`samples.${i}.${k}`)} />
                      <em>{errors["samples." + i + "." + k]}</em>
                    </label>
                  ))}
                </div>
              ))}
              <button
                type="button"
                disabled={rows.length >= 30}
                onClick={() => append(sample.parse({}))}
              >
                <Plus />
                Add sample
              </button>
            </div>
          )}
        </div>
        <div className="row pad border-t border-slate-700">
          {tab < 3 ? (
            <button
              type="button"
              onClick={() => {
                set(tab + 1);
                window.scrollTo(0, 0);
                document.querySelector(".shell")?.scrollTo(0, 0);
              }}
            >
              Next section <ArrowRight />
            </button>
          ) : (
            <span />
          )}
          <button className="primary">
            <ScanLine />
            {online ? "Run AI Audit" : "Run Local Audit"}
          </button>
        </div>
      </section>
    </form>
  );
}
