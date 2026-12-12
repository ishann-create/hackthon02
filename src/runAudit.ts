import { analyze, type Result } from "../server/local.js";
import type { Problem } from "./model.js";

type Report = Result & { error?: string };

export async function runAudit(
  problem: Problem,
  budget: number,
  ai: boolean,
): Promise<Report> {
  // Local review must also work on a static host. Never send guest code in local mode.
  if (!ai) return analyze(problem, budget);
  let message = "Gemini could not be reached.";
  try {
    const response = await fetch("/api/audit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ problem, budget, ai: true }),
      signal: AbortSignal.timeout(70000),
    });
    if (response.status === 401)
      window.dispatchEvent(new Event("session-change"));
    if (response.headers.get("content-type")?.includes("application/json")) {
      const data = await response.json();
      if (
        response.ok &&
        data?.ai &&
        Array.isArray(data.findings) &&
        Array.isArray(data.scores)
      )
        return data;
      message =
        typeof data?.error === "string"
          ? data.error
          : "Gemini review unavailable.";
    }
  } catch {
    // Missing routes, network timeouts and invalid responses all fall back to the same local engine.
  }
  return {
    ...analyze(problem, budget),
    error: message + " Showing browser checks.",
  };
}
