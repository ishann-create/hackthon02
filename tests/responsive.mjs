import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  p.setDefaultTimeout(5000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (["warning", "error"].includes(m.type())) errors.push(m.text());
  });
  const click = (t) =>
    p.getByText(t, { exact: true }).filter({ visible: true }).first().click();
  const shot = async (n) => {
    await p.waitForTimeout(300);
    await p.screenshot({ path: "/tmp/" + n + ".png" });
    let diff = await p.evaluate(
      () => document.documentElement.scrollWidth - innerWidth,
    );
    if (diff > 0) errors.push([n, diff]);
  };
  await p.goto((process.env.URL || "http://localhost:3000") + "/settings");
  await p.getByLabel("Always use local checks only").check();
  await p.getByLabel("Millions").fill("75");
  await click("Save budget");
  await p.reload();
  assert.equal(await p.getByLabel("Millions").inputValue(), "75");
  await p.getByLabel("Toggle sidebar").click();
  await click("New Audit");
  await click("Load demo problem");
  await shot("formmobile");
  await click("Clear form");
  await p.getByLabel("Problem title").fill("Short");
  await p.getByLabel("Problem statement").fill("Find all numbers.");
  await click("Run Local Audit");
  await p
    .getByText("Insufficient Information")
    .filter({ visible: true })
    .waitFor();
  await shot("incomplete");
  await p.getByLabel("Toggle sidebar").click();
  await click("Dashboard");
  await p.locator("main").getByText("New Audit", { exact: true }).click();
  await click("Load demo problem");
  await click("Run Local Audit");
  await p.getByText("Executive summary").waitFor();
  await shot("reportmobile");
  for (const t of [
    "Findings",
    "Complexity",
    "Difficulty",
    "Edge Cases",
    "Samples",
    "Editorial",
    "Test Coverage",
    "Overview",
  ]) {
    await p.locator(".tabs").getByText(t, { exact: true }).click();
    if (t === "Complexity") {
      await p.getByLabel("Growth").selectOption("O(N!)");
      await p.getByText("Above 10³⁰⁸ estimated operations").waitFor();
      await p.getByLabel("Maximum N").fill("1");
    }
    await shot("phone" + t.replace(" ", ""));
  }
  await click("Audit corrected demo");
  await click("Compare revisions");
  await shot("comparemobile");
  for (const width of [320, 768, 970, 1160, 1366]) {
    await p.setViewportSize({ width, height: 920 });
    await shot("compare" + width);
    await click("View report");
    await shot("report" + width);
    await p.goBack();
  }
  console.log(errors);
  assert.equal(errors.length, 0);
} finally {
  await b.close();
}
