import { z } from "zod";
export const growth = [
  "O(1)",
  "O(log N)",
  "O(N)",
  "O(N log N)",
  "O(N²)",
  "O(N³)",
  "O(2^N)",
  "O(N!)",
] as const;
export const languages = [
  "C++",
  "Python",
  "Java",
  "JavaScript",
  "Other",
] as const;
const field = z.string().trim().max(16000).default("");
const numeric = (max: number, min = 1) =>
  z
    .string()
    .trim()
    .refine(
      (x) =>
        !x ||
        (/^\d+(\.\d+)?$/.test(x) &&
          +x >= min &&
          +x <= max &&
          (min < 1 || Number.isInteger(+x))),
      "Enter a number between " + min + " and " + max,
    )
    .default("");
export const sample = z.object({
  input: field,
  output: field,
  explanation: field,
});
export const problem = z.object({
  title: z.string().trim().min(1, "Enter a title").max(150),
  statement: z.string().trim().min(1, "Enter a statement").max(32000),
  input: field,
  output: field,
  constraints: field,
  time: numeric(86400, 0.001),
  memory: numeric(1e9),
  rating: numeric(5000),
  tags: field,
  samples: z.array(sample).max(30).default([]),
  algorithm: field,
  complexity: z.enum(["", ...growth]).default(""),
  space: field,
  n: numeric(1e15),
  language: z.enum(["", ...languages]).default(""),
  code: z.string().max(50000).default(""),
  editorial: field,
  proof: field,
  strategy: field,
  edges: field,
});
export type Problem = z.infer<typeof problem>;
export const empty = {
  ...problem.parse({ title: "-", statement: "-" }),
  title: "",
  statement: "",
};
export const categories = [
  "Statement",
  "Constraints",
  "Samples",
  "Editorial",
  "Test coverage",
  "Design",
] as const;
export const levels = ["Critical", "High", "Medium", "Low", "Info"] as const;
const confidence = z.enum(["low", "medium", "high"]);
const s = z.string().min(1).max(3000);
const finding = z.object({
  category: z.enum(categories),
  severity: z.enum(levels),
  title: s,
  description: s,
  evidence: s,
  impact: s,
  recommendation: s,
  confidence,
});
const edge = z.object({
  title: s,
  input: s,
  expectedOutput: s.nullable(),
  purpose: s,
  bug: s,
  constraintStatus: s,
});
const difficulty = z.object({
  min: z.int().min(0).max(5000),
  max: z.int().min(0).max(5000),
  confidence,
  reasoning: s,
  concepts: z.array(s),
});
export const review = z.object({
  summary: s,
  difficulty: difficulty.nullable(),
  findings: z.array(finding).max(60),
  edgeCases: z.array(edge).max(20),
  sampleReviews: z.array(s),
  editorialReview: z.array(s),
  testCoverage: z.array(s),
  unintendedApproaches: z.array(s),
  strengths: z.array(s),
  publicationRecommendations: z.array(s),
});
export type Review = z.infer<typeof review>;
export type Finding = z.infer<typeof finding> & {
  source: "Mathematical Check" | "Rule-Based Check" | "AI Analysis";
  id: string;
};
export type Edge = z.infer<typeof edge> & { ai?: boolean };
export const request = z.object({
  problem,
  budget: z.number().min(1).max(10000).default(100),
  ai: z.boolean().default(true),
});
