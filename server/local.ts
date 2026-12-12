import {
  categories,
  type Finding,
  type Problem,
  type Edge,
  type Review,
} from "../src/model.js";
import { estimate, amount } from "../src/math.js";
import { score, norm } from "../src/score.js";

function bounds(text: string, name: string) {
  // Expand common competitive-programming bounds before matching whole literals.
  // Avoid interpreting a digit from an unsupported expression as a full bound.
  const expanded = text
    .replaceAll("≤", "<=")
    .replace(
      /(?<![\w.^*])(?:(\d+)\s*[*×]\s*)?10\s*\^\s*\{?(\d{1,2})\}?(?![\w^])/g,
      (_, factor, exponent) =>
        String(Number(factor ?? 1) * 10 ** Number(exponent)),
    );
  const match = expanded.match(
    new RegExp(
      String.raw`(?:^|[,;:\n])\s*(-?\d+)\s*<=\s*${name}\s*<=\s*(-?\d+)\s*(?=$|[,;\n])`,
      "i",
    ),
  );
  return match &&
    Number.isSafeInteger(+match[1]) &&
    Number.isSafeInteger(+match[2])
    ? [+match[1], +match[2]]
    : null;
}
const amountSigned = (x: number) => x.toLocaleString("en-US");
// Filter only claims about 32-bit arithmetic on the pair sum itself.
// Index products, pair counts and narrower types can still overflow.
function checkNumericClaims(ai: Review, range: string): Review {
  const conflicting = (s: string) =>
    /overflow/i.test(s) &&
    /32.bit|int32|integer|pair sum/i.test(s) &&
    !/16.bit|short|index|indices|pair count|number of pairs|unsigned/i.test(s);
  const keep = (s: string) => !conflicting(s);
  return {
    ...ai,
    summary: keep(ai.summary) ? ai.summary : range,
    findings: ai.findings.filter((f) =>
      keep(f.title + " " + f.description + " " + f.impact),
    ),
    edgeCases: ai.edgeCases.filter((e) =>
      keep(e.title + " " + e.purpose + " " + e.bug),
    ),
    strengths: ai.strengths.filter(keep),
    publicationRecommendations: ai.publicationRecommendations.filter(keep),
    sampleReviews: ai.sampleReviews.filter(keep),
    editorialReview: ai.editorialReview.filter(keep),
    testCoverage: ai.testCoverage.filter(keep),
    unintendedApproaches: ai.unintendedApproaches.filter(keep),
  };
}
export function analyze(p: Problem, budget = 100, ai?: Review) {
  const items: Finding[] = [],
    edges: Edge[] = [],
    samples: string[] = [],
    strengths: string[] = [];
  function add(
    i: number,
    severity: Finding["severity"],
    title: string,
    evidence: string,
    description: string,
    impact: string,
    recommendation: string,
    math = false,
    possible = false,
  ) {
    items.push({
      id: i + "-" + norm(title),
      category: categories[i],
      severity,
      title,
      evidence,
      description,
      impact,
      recommendation,
      confidence: possible ? "low" : "high",
      source: math ? "Mathematical Check" : "Rule-Based Check",
    });
  }
  const labels: Record<string, string> = {
    input: "input format",
    output: "output format",
    time: "time limit",
    memory: "memory limit",
    rating: "proposed rating",
    n: "maximum N",
    complexity: "time complexity",
    space: "space complexity",
    code: "reference code",
    proof: "correctness proof",
    strategy: "test strategy",
    edges: "existing edge cases",
  };
  const missing = Object.entries(p)
    .filter(([k, v]) => !v.length || (k === "code" && !String(v).trim()))
    .map(([k]) => labels[k] || k);
  p.samples.forEach((s, i) =>
    Object.entries(s).forEach(([k, v]) => {
      if (!v) missing.push("Sample " + (i + 1) + " " + k);
    }),
  );
  const text = p.statement + " " + p.input + " " + p.output;
  const pair =
    /maximum (?:possible )?sum of two (?:elements|integers)/i.test(
      p.statement,
    ) && /array/i.test(text);
  const supportedPair =
    pair &&
    !/same (?:element|index|position) (?:can|may|twice)|(?:reuse|repeat) (?:an? |the )?(?:element|index|position)|not necessarily distinct|with replacement|adjacent|non.adjacent|modulo|multiple test|each test case|distinct values/i.test(
      text,
    );
  const graph = /\b(graph|vertices|edges|tree)\b/i.test(text);
  const arr = /array|sequence/i.test(text);
  const n = bounds(p.constraints, "N"),
    values = bounds(p.constraints, "A\\[i\\]");
  const negative = values
    ? values[0] < 0
    : p.samples.some((s) => /-\d/.test(s.input));
  for (const key of ["input", "output", "constraints"] as const)
    if (!p[key])
      add(
        0,
        "Medium",
        "Missing " + key + " definition",
        key + " field is empty",
        "The specification is incomplete.",
        "Readers may infer different valid cases.",
        "Supply the " + key + " specification.",
      );
  const checks: [RegExp, RegExp, string, string][] = [
    [
      /\b(?:several|few|large enough|reasonable)\b/i,
      /$^/,
      "Ambiguous quantity",
      "Replace vague terms with numeric limits.",
    ],
    [
      /\b(?:index|indices|position)\b/i,
      /zero.based|one.based|[01].indexed|[01]\s*<=\s*i/i,
      "Indexing may be unclear",
      "Specify the index origin if positions are exposed.",
    ],
    [
      /\bmod(?:ulo)?\b/i,
      /mod(?:ulo)?\s*\d/i,
      "Check the modulus",
      "Define the modulus explicitly.",
    ],
    [
      /\b(?:optimal|best|shortest) (?:path|string|sequence)\b/i,
      /ties|any|lexicograph/i,
      "Tie rule unclear",
      "Specify how to choose among equal optima.",
    ],
    [
      /decimal|floating.point|real number/i,
      /error|precision|decimal places/i,
      "Missing precision rule",
      "State an absolute or relative tolerance.",
    ],
    [
      /\bN\b/,
      /\bN\b.*(?:integer|length)|integer N|N\s*(?:<=|≤|is|denotes)/i,
      "Possibly undefined N",
      "Declare N and give its range.",
    ],
  ];
  for (const [trigger, exclusion, title, fix] of checks) {
    const hit = text.match(trigger);
    if (
      hit &&
      !exclusion.test(text + " " + p.constraints) &&
      !(pair && title.startsWith("Index"))
    )
      add(
        0,
        "Low",
        title,
        hit[0],
        "A definition may be missing.",
        "Implementations could disagree.",
        fix,
        false,
        true,
      );
  }
  if (
    /\bN\b/.test(p.statement) &&
    /\bn\b/.test(p.input) &&
    !/\bN\b/.test(p.input)
  )
    add(
      0,
      "Low",
      "Inconsistent notation",
      "N in statement, n in input",
      "Variable case changes.",
      "Readers may assume separate variables.",
      "Use one name throughout.",
    );
  if (
    supportedPair &&
    !/distinct (?:indices|positions)|different (?:indices|positions)|i\s*(!=|≠)\s*j/i.test(
      text,
    )
  )
    add(
      0,
      "High",
      "Distinct indices are unspecified",
      p.statement,
      "The same position might be chosen twice.",
      "Reusing the largest element changes the answer.",
      "State that indices must differ and clarify equal values.",
    );
  if (
    supportedPair &&
    n &&
    n[0] < 2 &&
    !/if (?:n\s*(?:=|<)|there (?:is|are) no)|no (?:valid )?pair|when n\s*(?:=|<)/i.test(
      text,
    )
  )
    add(
      1,
      "Critical",
      "Too few elements for a pair",
      p.constraints,
      "At N = " + n[0] + ", no two distinct indices exist.",
      "No distinct pair exists for that size.",
      "Require N ≥ 2 or define a fallback.",
      true,
    );
  if (n && (n[0] > n[1] || (p.n && n[1] !== +p.n)))
    add(
      1,
      "High",
      "Conflicting size bounds",
      p.constraints + " / maximum N " + p.n,
      "The declared range is inconsistent.",
      "Runtime or validity checks may use the wrong size.",
      "Align the range and maximum N.",
      true,
    );
  const runtime = estimate(+p.n, +p.time, p.complexity, budget);
  if (runtime?.risk === "High")
    add(
      1,
      "High",
      "Operation estimate exceeds budget",
      p.complexity + " at N = " + p.n,
      amount(runtime.count) +
        " estimated operations versus " +
        amount(runtime.limit) +
        " budgeted.",
      "The intended approach risks timing out.",
      "Benchmark worst cases and revisit the bounds or intended complexity.",
      true,
    );
  else if (runtime)
    strengths.push("Estimated operations fit the configured budget.");
  const bug = p.code.match(/\b(ans|answer|best|maxSum)\s*=\s*0\b/i);
  if (supportedPair && negative && bug)
    add(
      5,
      "High",
      "Zero initialization risks negative answers",
      bug[0],
      "A maximum starting at zero can exceed every valid pair sum.",
      "All-negative arrays can produce an impossible zero.",
      "Initialize from a valid pair or a safe negative sentinel.",
      false,
      true,
    );
  const seen = new Map<string, string>();
  p.samples.forEach((s, i) => {
    const name = "Sample " + (i + 1),
      input = s.input.replace(/\s+/g, " ");
    function problem(
      title: string,
      msg: string,
      fix: string,
      severity: Finding["severity"] = "High",
    ) {
      add(
        2,
        severity,
        name + " · " + title,
        s.input + " → " + s.output,
        msg,
        "Examples can mislead readers and reviewers.",
        fix,
        true,
      );
      samples.push(name + " · " + msg);
    }
    if (!input || !s.output)
      return problem(
        "Incomplete example",
        "Input or output missing.",
        "Provide both fields.",
        "Medium",
      );
    if (seen.has(input))
      problem(
        "Repeated input",
        seen.get(input) === s.output
          ? "Duplicate example."
          : "Conflicting outputs for identical inputs.",
        "Use a distinct example and verify its answer.",
        seen.get(input) === s.output ? "Low" : "High",
      );
    seen.set(input, s.output);
    if (!supportedPair)
      return samples.push(name + " · Calculation unverified locally.");
    if (
      /first line/i.test(p.input) &&
      /second line/i.test(p.input) &&
      (s.input.split(/\r?\n/).length !== 2 ||
        !/^[0-9]+[ \t]*\r?\n/.test(s.input))
    )
      problem(
        "Line layout",
        "Expected a length line and a separate value line.",
        "Place N on the first line and all values on the second.",
        "Medium",
      );
    const [size, ...a] = input.split(" ").map(Number);
    if (
      !/^-?\d+( -?\d+)*$/.test(input) ||
      ![size, ...a].every(Number.isSafeInteger) ||
      size !== a.length ||
      size < 2 ||
      (n && (size < n[0] || size > n[1])) ||
      (values && a.some((x) => x < values[0] || x > values[1]))
    )
      return problem(
        "Invalid array",
        "Check integer values, array length and pair bounds.",
        "Use N followed by N in-range integers with N ≥ 2.",
      );
    a.sort((x, y) => y - x);
    const sum = String(BigInt(a[0]) + BigInt(a[1]));
    if (!/^[+-]?\d+$/.test(s.output) || BigInt(sum) !== BigInt(s.output))
      problem(
        "Incorrect pair sum",
        name +
          " gives " +
          s.output +
          ", but " +
          a[0] +
          " + " +
          (a[1] < 0 ? "(" + a[1] + ")" : a[1]) +
          " = " +
          sum +
          " using distinct indices.",
        "Change the expected output to " + sum + ".",
        "Critical",
      );
    else
      samples.push(
        name +
          " · " +
          sum +
          " matches the two largest values at distinct indices.",
      );
    const explained = s.explanation.match(/=\s*(-?\d+)\s*\.?$/);
    if (explained && explained[1] !== sum)
      problem(
        "Explanation mismatch",
        "Explanation ends with " + explained[0] + ", expected " + sum + ".",
        "Reconcile the explanation with the calculation.",
      );
  });
  const claim =
    p.editorial.match(
      /(?:time|complexity)\s*(?:is|:|=)?\s*(O\([^)]+\))/i,
    )?.[1] ??
    (!/space/i.test(p.editorial)
      ? p.editorial.match(/O\([^)]+\)/i)?.[0]
      : undefined);
  const canon = (x: string) =>
    x
      .toLowerCase()
      .replaceAll("^2", "²")
      .replaceAll("^3", "³")
      .replace(/\s/g, "");
  if (claim && p.complexity && canon(claim) !== canon(p.complexity))
    add(
      3,
      "High",
      "Complexity claims differ",
      claim + " versus " + p.complexity,
      "The first editorial bound differs from the submitted time bound.",
      "Readers may misjudge feasibility.",
      "Label time and space separately and justify the bound.",
    );
  if (p.editorial && !p.proof)
    add(
      3,
      "Medium",
      "No separate correctness proof",
      "Proof field is empty",
      "The reasoning has no dedicated proof.",
      "Hidden assumptions can pass review.",
      "Give an invariant or exhaustive argument covering boundary cases.",
    );
  if (
    p.editorial &&
    !/edge|bound|negative|tie|minimum|empty|special/i.test(p.editorial)
  )
    add(
      3,
      "Low",
      "Boundary discussion may be missing",
      p.editorial.slice(0, 160),
      "No explicit boundary discussion detected.",
      "Exceptional inputs may be overlooked.",
      "Explain relevant special cases.",
      false,
      true,
    );
  const tests = p.strategy + " " + p.edges;
  const documented = tests.replace(
    /\b(?:no|without|missing|exclude[ds]?|omit(?:ted)?|not (?:testing|covering|including))\s+[^.;,\n]+/gi,
    "",
  );
  const checklist: [string, RegExp, boolean][] = [
    ["Boundary sizes", /minimum|maximum|boundary|limits/i, true],
    ["Stress tests", /stress|brute force/i, true],
    ["Special cases", /equal|duplicate|special|empty|singleton/i, true],
    ["Random generation", /random/i, true],
    ["Adversarial inputs", /adversarial|worst.case/i, true],
    [
      "Numeric overflow",
      /overflow|integer limit/i,
      /integer|sum|product/i.test(text),
    ],
    [
      "Structural diversity",
      /disconnected|chain|star|cycle|revers/i,
      graph || arr,
    ],
    ["Negative values", /negative/i, negative],
  ];
  const coverage = checklist.map(([name, re, applies]) => ({
    name,
    status: !applies
      ? "Not applicable"
      : !tests.trim()
        ? "Unverified"
        : re.test(documented)
          ? "Covered"
          : "Missing",
  }));
  const absent = coverage
    .filter((x) => x.status === "Missing")
    .map((x) => x.name);
  if (absent.length)
    add(
      4,
      absent.length >= 3 ? "High" : "Medium",
      "Gaps in documented tests",
      tests,
      "Missing mentions of " + absent.join(", ") + ".",
      "Incorrect submissions may pass weak tests.",
      "Add focused generators for each missing family.",
    );
  if (negative && /only positive/i.test(tests))
    add(
      4,
      "High",
      "Positive-only generation",
      tests,
      "Negative inputs are relevant.",
      "Sign errors can escape detection.",
      "Include all-negative and mixed-sign arrays.",
    );
  const concepts = supportedPair
    ? ["Arrays", "Linear scan", "Order statistics"]
    : [
        ...new Set(
          (p.algorithm + " " + p.tags).match(
            /dynamic programming|\bDP\b|segment tree|binary search|greedy|sorting|arrays?|graphs?|DFS|BFS|number theory|combinatorics|implementation|shortest path|flow|geometry|strings?|trees?|two pointers/gi,
          ) || [],
        ),
      ];
  const advanced = /dynamic|\bDP\b|segment|flow|combinatorics/i.test(
    concepts.join(" "),
  );
  const base = supportedPair
    ? 800
    : (advanced ? 1500 : 1000) +
      Math.min(400, 100 * (concepts.length - 1)) +
      (runtime?.risk === "High" ? 200 : 0);
  const difficulty =
    ai?.difficulty ??
    (concepts.length
      ? {
          min: base,
          max: base + (supportedPair ? 300 : 500),
          confidence: supportedPair ? "medium" : "low",
          concepts,
          reasoning: supportedPair
            ? "Selecting two maxima requires one scan and careful handling of ties and negative values."
            : "Heuristic based on recognized prerequisites, concept count and optimization pressure. Observation and implementation difficulty need human review.",
        }
      : null);
  if (
    difficulty &&
    p.rating &&
    (+p.rating > difficulty.max + 200 || +p.rating < difficulty.min - 200)
  )
    add(
      5,
      "Medium",
      "Proposed rating outside estimated range",
      p.rating + " vs " + difficulty.min + "–" + difficulty.max,
      difficulty.reasoning,
      "The problem may be misplaced in the contest.",
      "Validate the rating with independent testers.",
      false,
      true,
    );
  function edge(
    title: string,
    input: string,
    purpose: string,
    bug: string,
    expectedOutput: string | null = null,
    constraintStatus = "Unverified",
  ) {
    edges.push({
      title,
      input,
      purpose,
      bug,
      expectedOutput,
      constraintStatus,
    });
  }
  edge(
    "Minimum size",
    n
      ? "Set N = " + n[0] + ". Fill remaining fields at legal minima."
      : "Use the smallest legal instance.",
    "Exercise initialization.",
    "Off-by-one errors",
  );
  if (p.n || n)
    edge(
      "Maximum size",
      "Generate N = " + (p.n || n?.[1]) + " with worst-case values.",
      "Stress runtime and memory.",
      "Timeout or size overflow",
    );
  if (arr) {
    if (n && n[0] <= 1)
      edge(
        "Single element",
        "Use one legal value.",
        "Check degenerate behavior.",
        "Invalid second access",
      );
    if (n && n[0] === 0)
      edge("Empty array", "0", "Check empty behavior.", "Invalid first access");
    for (const a of [
      [4, 4],
      [-5, -2, -8],
      [0, 0],
      [1, 2, 3],
      [3, 2, 1],
    ]) {
      if (
        (values && a.some((x) => x < values[0] || x > values[1])) ||
        (n && (a.length < n[0] || a.length > n[1]))
      )
        continue;
      const sorted = [...a].sort((a, b) => b - a);
      edge(
        a[0] < 0
          ? "All negative"
          : !a[0]
            ? "All zero"
            : a[0] === 4
              ? "Duplicate maxima"
              : a[0] === 1
                ? "Sorted"
                : "Reverse sorted",
        supportedPair
          ? a.length + "\n" + a.join(" ")
          : "Use values " + a.join(", "),
        "Check sign, order and equality handling.",
        "Incorrect initialization or skipped values",
        supportedPair ? String(sorted[0] + sorted[1]) : null,
        supportedPair && values && n ? "Within parsed bounds" : "Unverified",
      );
    }
  }
  if (graph)
    edge(
      "Graph structure",
      "Use disconnected components if allowed, otherwise a long chain.",
      "Check traversal coverage.",
      "Missed vertices or deep recursion",
    );
  const sumFits = !!(
    supportedPair &&
    values &&
    values[0] <= values[1] &&
    values[0] >= -1073741824 &&
    values[1] <= 1073741823
  );
  if (sumFits && values) {
    const range =
      "Pair sums range from " +
      amountSigned(2 * values[0]) +
      " to " +
      amountSigned(2 * values[1]) +
      " and fit signed 32-bit integers.";
    strengths.push(range);
    if (!n || n[1] >= 2)
      edge(
        "Numeric extremes",
        "Use two maximum values (" +
          values[1] +
          ") and fill remaining positions with the minimum legal value.",
        range,
        "Incorrect handling of equal maximum values",
        String(2 * values[1]),
        n ? "Within parsed bounds" : "Unverified",
      );
    if (ai) ai = checkNumericClaims(ai, range);
  } else if (/sum|product|integer/i.test(text))
    edge(
      "Numeric extremes",
      "Use the largest permitted magnitudes together.",
      "Check intermediate arithmetic.",
      "Integer overflow",
    );
  if (p.proof) strengths.push("A correctness argument is supplied.");
  if (seen.size > 1 && !items.some((f) => f.category === "Samples"))
    strengths.push("Multiple distinct examples are available.");
  if (!supportedPair && p.samples.length && !ai?.sampleReviews.length)
    missing.push("sample calculations");
  if (!claim && p.editorial) missing.push("editorial time bound");
  const extra: Finding[] =
    ai?.findings.map((f) => ({
      ...f,
      source: "AI Analysis",
      id: categories.indexOf(f.category) + "-" + norm(f.title),
    })) ?? [];
  const checked = [
    true,
    !!runtime && !!p.constraints,
    p.samples.some((s) => s.input && s.output) &&
      (supportedPair || !!ai?.sampleReviews.length),
    !!p.editorial,
    !!tests.trim(),
    !!difficulty,
  ];
  const complete = !!(
    p.input &&
    p.output &&
    p.samples.every((s) => s.input && s.output)
  );
  const result = score([...items, ...extra], checked, complete);
  return {
    ...result,
    missing,
    runtime,
    difficulty,
    coverageList: coverage,
    edges: [
      ...edges,
      ...(ai?.edgeCases.map((e) => ({ ...e, ai: true })) ?? []),
    ],
    samples,
    strengths: [...strengths, ...(ai?.strengths ?? [])],
    ai: ai ? { ...ai, findings: extra } : undefined,
    budget,
  };
}
export type Result = ReturnType<typeof analyze>;
