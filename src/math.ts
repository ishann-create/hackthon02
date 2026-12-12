import { growth } from "./model.js";
export function ops(n: number, index: number) {
  if (index === 7) {
    if (n > 170) return Number.MAX_VALUE;
    let x = 1;
    for (let j = 2; j <= n; j++) x *= j;
    return x;
  }
  // Count at least one step at N=1 so logarithmic charts remain defined.
  const l = Math.max(1, Math.log2(n));
  return Math.min(
    Number.MAX_VALUE,
    [1, l, n, n * l, n * n, n ** 3, 2 ** n][index],
  );
}
export function amount(n: number) {
  return n === Number.MAX_VALUE
    ? "Above 10³⁰⁸"
    : n > 1e14
      ? n.toExponential(2)
      : Math.round(n).toLocaleString("en-US");
}
export function estimate(n: number, time: number, c: string, budget: number) {
  const i = growth.findIndex((x) => x === c);
  if (
    i < 0 ||
    n < 1 ||
    !Number.isSafeInteger(n) ||
    time <= 0 ||
    budget <= 0 ||
    !Number.isFinite(time * budget * 1e6)
  )
    return null;
  const count = ops(n, i),
    limit = time * budget * 1e6;
  const target = growth
    .slice(0, i)
    .filter((_, j) => ops(n, j) <= limit)
    .pop();
  return {
    count,
    limit,
    target,
    risk: count > limit ? "High" : count > 0.6 * limit ? "Moderate" : "Low",
  };
}
