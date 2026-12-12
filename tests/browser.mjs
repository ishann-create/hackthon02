import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 940 },
    permissions: ["clipboard-read", "clipboard-write"],
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (["error", "warning"].includes(m.type())) errors.push(m.text());
  });
  const click = (name) =>
    page
      .getByText(name, { exact: true })
      .filter({ visible: true })
      .first()
      .click({ timeout: 4000 });
  const check = async (s) =>
    page
      .getByText(s, { exact: false })
      .filter({ visible: true })
      .first()
      .waitFor({ timeout: 4000 });
  await page.goto(process.env.URL || "http://localhost:3000");
  await page
    .getByRole("link", { name: "Settings", exact: true })
    .first()
    .click();
  await page.getByLabel("Always use local checks only").check();
  await click("Dashboard");
  await check("Run Demo Audit");
  await page.getByLabel("Compact sidebar").click();
  await page.getByLabel("Expand window").click();
  assert.equal(
    await page.locator("aside").evaluate((e) => e.getBoundingClientRect().left),
    0,
  );
  await page.getByLabel("Expand window").click();
  await page.getByLabel("Hide sidebar").click();
  assert(await page.locator("aside").isHidden());
  await page.getByLabel("Toggle sidebar").click();
  assert(await page.locator("aside").isVisible());
  await page.waitForTimeout(450);
  await page.screenshot({ path: "/tmp/dashboard.png" });
  await click("New Audit");
  await click("Run Local Audit");
  await check("Enter a title");
  await click("Load Demo");
  await click("Original · Flawed");
  await click("2. Sample tests");
  await click("Add sample");
  await page.getByLabel("Remove sample").last().click();
  await click("Run Local Audit");
  await check("Executive summary");
  await page
    .locator(".recharts-radar-polygon")
    .first()
    .waitFor({ timeout: 4000 });
  await page.waitForTimeout(800);
  await page.screenshot({ path: "/tmp/report.png" });
  await click("All findings (11)");
  await page.getByLabel("Category", { exact: true }).selectOption("Samples");
  assert.equal(await page.locator("details").count(), 1);
  await page.getByLabel("Category", { exact: true }).selectOption("");
  await page.getByLabel("Severity").selectOption("Critical");
  assert.equal(await page.locator("details").count(), 2);
  await page
    .locator("summary")
    .filter({ hasText: "Incorrect pair sum" })
    .click();
  await check("Change the expected output to -7");
  await click("Complexity");
  await check("40,000,000,000");
  await page.getByLabel("Maximum N").fill("10");
  await check("100 estimated operations");
  await click("Edge Cases");
  await click("Copy");
  await check("Input copied");
  assert((await page.evaluate(() => navigator.clipboard.readText())).length);
  for (const t of ["Samples", "Editorial", "Test Coverage", "Difficulty"])
    await page.locator(".tabs").getByText(t, { exact: true }).click();
  await page.evaluate(() => (window.print = () => (window.printed = true)));
  await click("Export Report");
  assert(await page.evaluate(() => window.printed));
  await page.pdf({ path: "/tmp/export.pdf" });
  await page.reload();
  await check("Executive summary");
  assert(
    !(await page.evaluate(() => localStorage.audits.includes("#include"))),
  );
  await click("Edit & Re-audit");
  await click("load the corrected demo");
  await click("Run Local Audit");
  await check("Ready for Publication");
  await click("Compare revisions");
  await check("Score change · +36");
  await check("Resolved or no longer detected · 11");
  await check("Remaining · 0");
  await check("Newly detected · 0");
  await page.locator(".comparison select").first().selectOption({ index: 0 });
  await check("Score change · -36");
  await click("Dashboard");
  await check("Quality score trend");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  await check("Recent audits");
  assert(
    await page.evaluate(() => document.documentElement.scrollWidth <= 390),
  );
  await page.getByLabel("Toggle sidebar").click();
  await click("Audit History");
  await click("Clear history");
  await click("Delete all audits");
  await check("No audits yet");
  await page.goto(process.env.URL || "http://localhost:3000");
  await check("Run Demo Audit");
  await page.waitForTimeout(350);
  await page.screenshot({ path: "/tmp/mobile.png" });
  await click("Run Demo Audit");
  await check("Executive summary");
  assert(
    await page.evaluate(() => document.documentElement.scrollWidth <= 390),
  );
  assert.deepEqual(errors, []);
  console.log("Browser flow passed");
} finally {
  await browser.close();
}
