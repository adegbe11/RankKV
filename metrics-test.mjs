import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "chrome" });
try {
  const p = await b.newPage({ viewport: { width: 390, height: 844 } });
  await p.route("https://api.seodata.dev/**", (r) =>
    r.fulfill({ status: 404, json: {} }),
  );
  await p.goto(process.argv[2] || "http://127.0.0.1:4298/");
  await p.locator('input[aria-label="Keyword"]').fill("Canva");
  await p.locator("form button").click();
  await p.getByText("24,900,000", { exact: true }).waitFor({ timeout: 10000 });
  console.log(await p.locator(".facts").innerText());
  assert(await p.evaluate(() => document.documentElement.scrollWidth <= 390));
  await p.locator("form select").selectOption("NG");
  await p
    .getByText("No estimate for this market", { exact: false })
    .waitFor({ timeout: 10000 });
  console.log(await p.locator(".facts").innerText());
} finally {
  await b.close();
}
