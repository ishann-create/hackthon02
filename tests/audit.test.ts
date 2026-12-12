import test from "node:test";
import assert from "node:assert/strict";
import { ops, estimate, amount } from "../src/math.js";
import { demo } from "../src/demo.js";
import { problem, request, review } from "../src/model.js";
import { unique, score, compare } from "../src/score.js";
import { analyze } from "../server/local.js";
const bad = analyze(demo()),
  good = analyze(demo(true));
test("all eight growth models", () => {
  assert.deepEqual(
    Array.from({ length: 8 }, (_, i) => ops(8, i)),
    [1, 3, 8, 24, 64, 512, 256, 40320],
  );
  assert.equal(estimate(200000, 1, "O(N²)", 100)?.count, 40000000000);
  assert.equal(estimate(200000, 1, "O(N²)", 100)?.target, "O(N log N)");
  assert.equal(estimate(200000, 1, "O(N)", 100)?.risk, "Low");
  assert.equal(estimate(1, 0, "O(N)", 100), null);
});
test("huge values saturate without overflow", () => {
  for (const i of [6, 7]) {
    assert(Number.isFinite(ops(1e15, i)));
    assert(!/Infinity|NaN/.test(amount(ops(1e15, i))));
  }
});
test("only title and statement required", () => {
  const p = problem.parse({ title: "x", statement: "Find x" });
  assert.equal(analyze(p).status, "Insufficient Information");
  assert.deepEqual(analyze(p).scores, [70, null, null, null, null, null]);
  assert(request.safeParse({ problem: p }).success);
});
test("invalid form and request inputs", () => {
  for (const overrides of [
    { title: " " },
    { statement: "" },
    { time: "0" },
    { n: "Infinity" },
    { n: "1.5" },
    { samples: [{ input: 3 }] },
    { language: "HTML" },
    { code: "X".repeat(50001) },
  ])
    assert(!problem.safeParse({ ...demo(), ...overrides }).success);
  assert(!request.safeParse({ problem: demo(), budget: -1 }).success);
});
test("response validation rejects malformed nested data", () => {
  const r = {
    summary: "Review",
    difficulty: null,
    findings: [],
    edgeCases: [],
    sampleReviews: [],
    editorialReview: [],
    testCoverage: [],
    unintendedApproaches: [],
    strengths: [],
    publicationRecommendations: [],
  };
  assert(review.safeParse(r).success);
  assert(
    !review.safeParse({ ...r, findings: [{ severity: "FATAL" }] }).success,
  );
  assert(!review.safeParse({ ...r, edgeCases: [{ input: 1 }] }).success);
});
test("deduplicate and enforce critical veto even at high scores", () => {
  const f = bad.findings.find((x) => x.category === "Samples")!;
  assert.equal(
    unique([f, { ...f, id: "other", source: "AI Analysis" }]).length,
    1,
  );
  const r = score([f, f], Array(6).fill(true));
  assert.equal(r.quality, 95);
  assert.equal(r.status, "Critical Issues");
  assert.equal(
    score([{ ...f, severity: "High" }], Array(6).fill(true)).status,
    "Major Revision",
  );
});
test("weighted score, clamp and threshold", () => {
  const f = bad.findings.find((x) => x.category === "Samples")!;
  assert.equal(score([f], [true, true, true, false, false, false]).quality, 90);
  assert.equal(
    score(
      Array.from({ length: 4 }, (_, i) => ({
        ...f,
        id: String(i),
        title: "Test " + i,
      })),
      Array(6).fill(true),
    ).scores[2],
    0,
  );
  assert.equal(
    score(
      [
        { ...f, severity: "Medium", category: "Statement" },
        { ...f, id: "second", severity: "Low", category: "Design" },
      ],
      Array(6).fill(true),
    ).status,
    "Ready for Publication",
  );
});
test("flawed demo detects eight independent problems", () => {
  const findings = bad.findings.map((f) => f.title).join(" ");
  for (const issue of [
    "Too few",
    "Distinct indices",
    "Operation estimate",
    "Complexity claims",
    "Zero initialization",
    "Incorrect pair sum",
    "Positive-only",
    "Proposed rating",
  ])
    assert(findings.includes(issue));
  assert.match(
    bad.findings.find((f) => f.title.includes("Incorrect pair sum"))!
      .recommendation,
    /-7/,
  );
  assert.equal(bad.status, "Critical Issues");
});
test("sample arithmetic responds to edits and duplicate inputs", () => {
  const p = demo(true);
  p.samples = [{ input: "4\n-9 -1 -1 -4", output: "-2", explanation: "" }];
  assert.equal(analyze(p).findings.length, 0);
  p.samples.push({ ...p.samples[0], output: "-10" });
  const r = analyze(p);
  assert(r.findings.some((f) => f.title.includes("Repeated")));
  assert(r.findings.some((f) => f.recommendation.includes("-2")));
});
test("bounds and missing data", () => {
  const p = demo(true);
  p.samples[0].input = "1\n10";
  assert(analyze(p).findings.some((f) => f.title.includes("Invalid array")));
  assert(analyze({ ...p, n: "" }).provisional);
});
test("corrected demo and comparison", () => {
  assert.equal(good.status, "Ready for Publication");
  assert(good.quality! > bad.quality!);
  const c = compare(bad.findings, good.findings);
  assert.equal(c["Resolved or no longer detected"].length, bad.findings.length);
  assert.equal(
    compare(bad.findings, bad.findings).Remaining.length,
    bad.findings.length,
  );
  assert.equal(
    compare([], bad.findings)["Newly detected"].length,
    bad.findings.length,
  );
});
test("provisional publication when a format or sample is incomplete", () => {
  const p = demo(true);
  for (const changed of [
    { input: "" },
    { output: "" },
    { samples: [{ input: "", output: "", explanation: "" }] },
  ]) {
    const result = analyze({ ...p, ...changed });
    assert(result.provisional);
    assert.equal(result.status, "Insufficient Information");
  }
});
test("untrusted growth inputs and boundary budget", () => {
  for (const badN of [Infinity, NaN, 0.5, 1.1, 0, -1])
    assert.equal(estimate(badN, 1, "O(N)", 100), null);
  assert.equal(estimate(10, 1, "O(N)", NaN), null);
  assert.equal(estimate(10000, 1, "O(N²)", 100)?.risk, "Moderate");
  assert.equal(estimate(10001, 1, "O(N²)", 100)?.risk, "High");
});
test("parse exponent notation without truncating array bounds", () => {
  const p = demo(true);
  p.constraints = "2 ≤ N ≤ 2 × 10^5\n-10^9 ≤ A[i] ≤ 10^9";
  assert.equal(analyze(p).findings.length, 0);
  p.samples[0].input = "2\n1000000001 1000000000";
  assert(analyze(p).findings.some((f) => f.title.includes("Invalid array")));
});
test("negative mentions do not count as test coverage", () => {
  const r = analyze({
    ...demo(true),
    strategy: "No stress tests. Missing adversarial inputs.",
    edges: "",
  });
  for (const item of r.coverageList.filter((x) =>
    ["Stress tests", "Adversarial inputs"].includes(x.name),
  ))
    assert.equal(item.status, "Missing");
});
test("AI paraphrases preserve a critical veto and count once", () => {
  const issue = bad.findings.find((f) => f.title.includes("exceeds budget"))!;
  const combined = unique([
    issue,
    {
      ...issue,
      id: "ai-time",
      title: "Time limit exceeded",
      severity: "Critical",
      source: "AI Analysis",
    },
  ]);
  assert.equal(combined.length, 1);
  assert.equal(combined[0].severity, "Critical");
  assert.equal(compare([issue], combined).Remaining.length, 1);
});
test("bound arithmetic rejects incorrect 32-bit overflow claims only when safe", () => {
  const claim = "Signed 32-bit overflow in pair sum";
  const ai = review.parse({
    summary: claim,
    difficulty: null,
    findings: [
      {
        ...bad.findings[0],
        title: claim,
        description: "The largest pair overflows a signed 32-bit integer.",
        impact: "Incorrect sum",
      },
    ],
    edgeCases: [],
    sampleReviews: [],
    editorialReview: [],
    testCoverage: [],
    unintendedApproaches: [],
    strengths: [],
    publicationRecommendations: [claim],
  });
  const r = analyze(demo(true), 100, ai);
  assert.equal(r.findings.length, 0);
  assert(!r.ai?.summary.includes("overflow"));
  assert.equal(r.ai?.publicationRecommendations.length, 0);
  assert.equal(
    analyze(
      {
        ...demo(true),
        constraints: "2 <= N <= 200000\n-2000000000 <= A[i] <= 2000000000",
      },
      100,
      ai,
    ).findings.length,
    1,
  );
});
test("exact demo regression and all category deltas", () => {
  assert.deepEqual(bad.scores, [80, 45, 65, 65, 60, 70]);
  assert.equal(bad.quality, 64);
  assert.equal(good.quality, 100);
  assert.deepEqual(bad.counts, [2, 6, 2, 1, 0]);
  assert.equal(
    compare(bad.findings, good.findings)["Resolved or no longer detected"]
      .length,
    11,
  );
  assert.equal(
    good.edges.find((e) => e.title === "All negative")?.expectedOutput,
    "-7",
  );
});
