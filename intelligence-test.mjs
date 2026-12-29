import { chromium } from "playwright";
import { calculate } from "./difficulty.mjs";
import assert from "node:assert/strict";
import { markets } from "./markets.mjs";
import { api } from "./api.mjs";
const sites = [10, 20, 30, 40, 50].map((dr, i) => ({
  url: "https://test" + i + ".com/",
  site: { dr },
  title: "running shoes",
}));
assert.equal(calculate("running shoes", sites).score, 51);
assert.equal(calculate("running shoes", sites.slice(0, 4)).score, null);
assert.equal(calculate("running shoes", sites.concat(sites)).sites.length, 5);
for (const geo of markets) {
  const data = await (
    await api(new URL("https://www.rankkv.com/api/metrics?q=canva&geo=" + geo))
  ).json();
  assert.equal(data.history.length, data.volume == null ? 0 : 12);
  assert.equal(data.volume, data.markets[geo] ?? null);
}
const b = await chromium.launch({ channel: "chrome" });
try {
  const p = await b.newPage({ viewport: { width: 375, height: 812 } });
  p.setDefaultTimeout(18000);
  p.on("pageerror", console.error);
  await p.route("https://api.seodata.dev/**", (r) =>
    r.fulfill({ status: 404, json: {} }),
  );
  await p.goto(process.argv[2] || "http://127.0.0.1:4298/");
  const search = async (q) => {
    await p.getByLabel("Keyword", { exact: true }).fill(q);
    await p.locator("form button").click();
  };
  await search("Canva");
  await p.locator(".monthChart").waitFor();
  await p.locator(".compare").locator("..").locator("summary").click();
  await p
    .locator(".compare button")
    .filter({ hasText: "United Kingdom" })
    .click();
  await p.getByText("2,740,000", { exact: true }).first().waitFor();
  assert.equal(await p.locator("form select option").count(), 250);
  await p.locator("form select").selectOption("NG");
  await p.getByText("No estimate for this market").first().waitFor();
  await search("running shoes");
  await p
    .locator(".intel summary")
    .filter({ hasText: "How difficult" })
    .click();
  console.log(await p.locator(".facts").innerText());
  assert(await p.evaluate(() => document.documentElement.scrollWidth <= 375));
  await p.screenshot({ path: "../rankkv-check.png" });
} finally {
  await b.close();
}
