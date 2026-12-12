import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(7000);
  let posts = 0;
  await page.route("**/api/**", (route) => {
    if (route.request().method() === "POST") posts++;
    return route.fulfill({ status: 404, body: "NOT_FOUND" });
  });
  const url = process.env.URL || "http://localhost:3000";
  await page.goto(url + "/new");
  await page.getByText("Load demo problem", { exact: true }).click();
  await page.getByText("Run Local Audit", { exact: true }).click();
  await page.getByText("Executive summary").waitFor();
  assert.equal(await page.locator(".scoreRing strong").innerText(), "64");
  await page.getByText("Audit corrected demo", { exact: true }).click();
  await page.getByText("Compare revisions", { exact: true }).click();
  await page.getByText("Score change · +36").waitFor();
  assert.equal(posts, 0);
  await page.route("**/api/health", (route) =>
    route.fulfill({
      json: { ai: true, clientId: "", user: null, bundle: false },
    }),
  );
  await page.goto(url + "/new");
  await page.getByText("Load demo problem", { exact: true }).click();
  await page.getByText("Run AI Audit", { exact: true }).click();
  await page.getByText("Executive summary").waitFor();
  await page.getByText("Retry AI", { exact: true }).click();
  await page.waitForFunction(
    () => document.querySelector('[role="dialog"]') === null,
  );
  assert.equal(await page.locator(".scoreRing strong").innerText(), "64");
  assert.equal(posts, 2);
  console.log(
    "Local audits with both API routes missing and AI 404 fallback passed",
  );
} finally {
  await browser.close();
}
