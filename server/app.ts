import { existsSync } from "node:fs";
import express from "express";
import { rateLimit } from "express-rate-limit";
import { request } from "../src/model.js";
import { analyze } from "./local.js";
import { semantic } from "./gemini.js";
export function createApp(ai: boolean, review = semantic) {
  const app = express();
  app.get("/api/health", (_, res) =>
    res.json({ ai, bundle: existsSync("dist/AlgoLens-AI.zip") }),
  );
  app.post(
    "/api/audit",
    rateLimit({
      windowMs: 60000,
      limit: 20,
      message: { error: "Too many audits. Try again in one minute." },
    }),
    express.json({ limit: "256kb" }),
    async (req, res) => {
      const body = request.safeParse(req.body);
      if (!body.success)
        return res.status(400).json({
          error: "Check required fields, numeric limits and text lengths.",
        });
      const { problem, budget } = body.data;
      const local = analyze(problem, budget);
      if (ai && body.data.ai) {
        try {
          return res.json(
            analyze(
              problem,
              budget,
              await review(
                problem,
                local.findings.map((f) => f.title),
              ),
            ),
          );
        } catch (error: any) {
          const reason =
            error.status === 429
              ? "quota or rate limit reached"
              : error.status === 504 ||
                  ["TimeoutError", "AbortError"].includes(error.name)
                ? "request timed out"
                : [400, 401, 403, 404].includes(error.status)
                  ? "check server credentials and model settings"
                  : ["ZodError", "SyntaxError"].includes(error.name)
                    ? "invalid response format"
                    : "service unavailable";
          return res.json({
            ...local,
            error: `Gemini review failed (${reason}). Local checks are preserved.`,
          });
        }
      }
      res.json(local);
    },
  );
  app.use(((err, req, res, next) =>
    res.status(err.status === 413 ? 413 : 400).json({
      error:
        err.status === 413
          ? "Problem exceeds 256 KB. Shorten the submission."
          : "Could not process this request.",
    })) as express.ErrorRequestHandler);
  app.use(express.static("dist"));
  app.get("/{*path}", (_, res) => res.sendFile("index.html", { root: "dist" }));
  return app;
}
