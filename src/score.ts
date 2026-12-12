import { categories, levels, type Finding } from "./model.js";
export const norm = (x: string) =>
  x.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
// Match differently worded reviews of the same defect, keeping distinct samples apart.
function topic(f: Finding) {
  const t = f.title.toLowerCase();
  if (/editorial/.test(t) || f.category === "Editorial") {
    if (/complexity|time bound|time analysis/.test(t)) return "editorial-time";
    if (/proof|correctness argument/.test(t)) return "proof";
  }
  if (
    /exceeds budget|time.?out|time limit|too slow|infeasible complexity|quadratic.*(?:slow|infeasible)|\btle\b/.test(
      t,
    )
  )
    return "time";
  if (
    /zero init|initiali[sz].*(zero|maximum|answer|0)|negative.*(?:answer|initial|reference)/.test(
      t,
    )
  )
    return "initialization";
  if (
    /too few elements|single.element|n\s*(?:=|<|≤)+\s*1\b|minimum.*(?:size|bound).*pair/.test(
      t,
    )
  )
    return "minimum-pair";
  if (
    /distinct (?:indices|positions)|same (?:index|position)|index distinct/.test(
      t,
    )
  )
    return "distinct";
  if (
    /difficulty|rating/.test(t) &&
    /excessive|over|high|outside|miscalibrat|mismatch/.test(t)
  )
    return "rating";
  if (/positive.only|lack.*negative|missing negative/.test(t))
    return "sign-tests";
  if (
    /gaps in documented tests|weak test|test.*(?:coverage|generat).*?(weak|limited|insufficient)|(?:vague|weak|limited|insufficient).*test/.test(
      t,
    )
  )
    return "coverage";
  if (f.category === "Samples" && /incorrect|wrong|miscalculat/.test(t)) {
    const sample = t.match(/sample(?: test| case)?\s*#?([0-9]+)/);
    if (sample) return "sample-output-" + sample[1];
  }
  return null;
}
function equivalent(a: Finding, b: Finding) {
  if (
    a.id === b.id ||
    (a.category === b.category && norm(a.title) === norm(b.title))
  )
    return true;
  const key = topic(a);
  return (
    !!key && key === topic(b) && [a.source, b.source].includes("AI Analysis")
  );
}
export function unique(items: Finding[]) {
  const result: Finding[] = [];
  for (const f of items) {
    const prev = result.findIndex((a) => equivalent(a, f));
    if (prev < 0) result.push(f);
    else if (
      levels.indexOf(f.severity) < levels.indexOf(result[prev].severity)
    ) {
      result[prev] = { ...f, id: result[prev].id };
    }
  }
  return result.sort(
    (a, b) => levels.indexOf(a.severity) - levels.indexOf(b.severity),
  );
}
export function score(items: Finding[], checked: boolean[], complete = true) {
  const findings = unique(items);
  let coverage = 0,
    total = 0;
  const scores = categories.map((c, i) => {
    if (!checked[i]) return null;
    const weight = i < 2 ? 20 : 15;
    coverage += weight;
    const points = Math.max(
      0,
      100 -
        findings
          .filter((f) => f.category === c)
          .reduce(
            (a, f) => a + [35, 20, 10, 5, 0][levels.indexOf(f.severity)],
            0,
          ),
    );
    total += weight * points;
    return points;
  });
  const quality = coverage ? Math.round(total / coverage) : null;
  const counts = levels.map(
    (l) => findings.filter((f) => f.severity === l).length,
  );
  const provisional = !complete || coverage < 85 || !checked[1] || !checked[2];
  const status = counts[0]
    ? "Critical Issues"
    : provisional
      ? "Insufficient Information"
      : counts[1] || quality! < 75
        ? "Major Revision"
        : quality! >= 90
          ? "Ready for Publication"
          : "Minor Revision";
  return { quality, scores, coverage, provisional, status, counts, findings };
}
export function compare(a: Finding[], b: Finding[]) {
  const has = (x: Finding[], f: Finding) => x.some((i) => equivalent(i, f));
  return {
    "Resolved or no longer detected": a.filter((f) => !has(b, f)),
    Remaining: b.filter((f) => has(a, f)),
    "Newly detected": b.filter((f) => !has(a, f)),
  };
}
