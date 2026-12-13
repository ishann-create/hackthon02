<div align="center">

<img src="docs/banner.svg" alt="AlgoLens AI: Find flaws before contestants do" width="100%">

<img src="https://img.shields.io/badge/TypeScript-14100e?style=for-the-badge&labelColor=14100e&color=a3e635" alt="TypeScript"> <img src="https://img.shields.io/badge/React-14100e?style=for-the-badge&labelColor=14100e&color=a3e635" alt="React"> <img src="https://img.shields.io/badge/Vite-14100e?style=for-the-badge&labelColor=14100e&color=a3e635" alt="Vite"> <img src="https://img.shields.io/badge/Express-14100e?style=for-the-badge&labelColor=14100e&color=a3e635" alt="Express"> <img src="https://img.shields.io/badge/Gemini-14100e?style=for-the-badge&labelColor=14100e&color=a3e635" alt="Gemini">

</div>

![AlgoLens AI screenshot](docs/screenshot.png)

---

**Find flaws before contestants do.** HOLOCRON 2026 · Problem statement 3

A pre-publication review tool for competitive programming setters. Run the Maximum Pair Sum demo from the dashboard, open Findings, then select **Audit corrected demo → Compare revisions**. For a narrated walkthrough and judging notes, see [DEMO.md](DEMO.md).

## Run locally

Use Node 22.12+ or 24 and npm. Development runs Vite on http://localhost:5173 with a proxy to Express on port 3001 by default.

```sh
npm install
cp .env.example .env
npm run dev
```

Leaving GEMINI_API_KEY blank enables local analysis. To use semantic review, configure GEMINI_API_KEY on the server and restart. GEMINI_MODEL defaults to gemini-3.8-flash following the installed Google Gen AI SDK examples. Check availability in your Google project and set a supported Flash model there if needed. Never prefix the key with VITE_. Settings lets a reviewer force local analysis even when the server has a key.

## Verify

```sh
npm run typecheck
npm test
npm run build
npm start
```

Open http://localhost:3001 or the configured PORT. In a second terminal, run the browser regression with a clean local-mode server and Chromium installed.

```sh
URL=http://localhost:3001 CHROMIUM=/usr/bin/chromium npm run browser
```

The browser suite selects local checks in a fresh browser profile even when Gemini is configured. It exercises the dashboard, archive, print layout, settings, all report tabs and layouts from 320 to 1440 pixels. The scripted Chromium run uses a temporary browser context and writes dashboard, mobile and report screenshots and a PDF under /tmp. Run it only against a trusted local build in an isolated development environment. Unit and HTTP tests exercise real local checks, a stubbed SDK transport, invalid data, rate limits and fallback. Live model quality requires an API key and separate review.

## Deploy a single Node service

Use a Node host with the project root as its working directory. Set the build command to `npm ci && npm run build` with dev dependencies enabled. Start with `npm start`. Keep dist, build, package.json and runtime dependencies together. Supply PORT through the host, or use 3001. Bindings listen on all interfaces. Route TLS traffic through the host and use GET /api/health as a health check. A dashboard refresh at any route returns the SPA. No database or sign-in is required.

For unpublished material, use a private service with access controls. The API uses an in-memory per-IP limit of 20 audits per minute. Configure trusted proxy addresses to suit a deployment before relying on per-client limits behind a reverse proxy. Multiple instances have independent limits. Keep the API private to control provider costs. Do not upload contest material to a provider without permission.

## Architecture

- React Router connects dashboard, four-section form, reports, comparison and preferences. React Hook Form manages inputs. Shared Zod schemas in src/model.ts validate browser and server data.
- POST /api/audit accepts JSON such as `{"problem":{"title":"Example","statement":"Review this definition."},"budget":100,"ai":false}`. Budget units are millions of operations per second. The request limit is 256 KiB. GET /api/health reports configuration, without testing provider availability or exposing credentials.
- server/local.ts evaluates the specification and documentation. src/math.ts provides bounded growth estimates shared by the server and the interactive playground. The local validator sorts submitted pair-sum values and adds the top two with integer arithmetic. It never runs submitted source.
- server/gemini.ts submits one structured review to Google when enabled, with a 30-second request timeout and one retry on selected transient failures. Model output goes through Zod. The service returns the local result with a warning on failure. Retry reuses the submission, reruns deterministic checks and replaces the same report.
- src/score.ts merges matching findings using category, normalized title and issue-specific patterns. It applies deductions of 35, 20, 10, 5 and 0 in severity order. Statement and constraints carry 20% each. Samples, editorial, test coverage and design carry 15% each. The weighted mean excludes unassessed categories. Coverage measures evaluated category weights. Scores are provisional below 85%, when constraints or samples lack assessment, when input or output definitions are absent or when examples are incomplete. Critical issues take priority. Ready requires sufficient assessment, no high or critical findings and at least 90. A high issue or score under 75 calls for major revision when coverage is sufficient.
- Browser storage holds preferences, metadata, problem text and reports. Reference code is omitted by default after refresh. Report evidence can contain snippets. Clear history from Settings. Browser storage is unencrypted and quota-limited. No submissions are persisted by Express. Print export uses the browser's Save as PDF destination.

## Limits

Local semantic rules are heuristics. Bounds parsing recognizes chained integer inequalities including common powers of ten for N and A[i]. The specialized sample calculator assumes one array and two distinct positions for recognized maximum-pair wording. Check unusual formats and variants manually. Other problems receive structural checks and optional AI review. Coverage checks detect mentions in documentation. They do not inspect actual test files. Growth ignores constants, compiler, hardware and language. Huge factorials and powers saturate. Ratings are unofficial estimates with no historical dataset. AI can miss issues, quote inaccurately or predict wrong outputs. Normalized matching can miss paraphrases or group related evidence. Re-check apparent resolutions when inputs or analysis modes differ. Even a 100 score requires independent validation.
