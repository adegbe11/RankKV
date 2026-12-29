import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "chrome" });
try {
  const p = await b.newPage();
  p.setDefaultTimeout(13000);
  p.on("pageerror", console.error);
  await p.route("https://api.seodata.dev/**", (r) => r.abort());
  await p.goto(process.argv[2] || "http://127.0.0.1:4298/");
  await p.locator(".platforms").waitFor();
  for (const width of [1280, 320, 375]) {
    await p.setViewportSize({ width, height: 800 });
    await p.screenshot({ path: "../after" + width + ".png" });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  }
  await p.locator("form input").fill("running shoes");
  for (const platform of [
    "YouTube",
    "Amazon",
    "Shopping",
    "App Store",
    "Wikipedia",
    "Google",
  ]) {
    const result = p.waitForResponse((r) => r.url().includes("/api/ideas?"));
    await p.getByText("All platforms", { exact: true }).click();
    await p
      .locator(".pickGrid button")
      .filter({ hasText: new RegExp("^" + platform + "(Titles|Autocomplete)") })
      .click();
    if (platform === "YouTube") await p.locator("form button").click();
    const r = await result;
    const d = await r.json();
    console.log(platform, r.status(), d.terms?.length, d.terms?.[0]);
    assert(d.terms?.length, platform);
    await p.locator(".term").first().click();
    console.log(
      await p.locator("dialog .links a").first().getAttribute("href"),
    );
    await p.locator(".close").click();
    assert.equal(
      await p.locator(".overview").count(),
      platform === "Google" ? 1 : 0,
    );
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  }
} finally {
  await b.close();
}
