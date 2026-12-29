import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({ viewport: { width: 375, height: 812 } });
  p.on("pageerror", console.error);
  p.on("response", (r) => {
    if (r.url().includes("seodata.dev") || r.url().includes("difficulty?"))
      console.log(r.status(), r.url());
  });
  await p.goto(process.argv[2] || "http://127.0.0.1:4298/");
  await p.locator("form select").selectOption("NG");
  await p.locator("form input").fill("running shoes");
  await p.locator("form button").click();
  for (const c of ["NG", "US"]) {
    if (c === "US") await p.locator("form select").selectOption(c);
    await p.locator(".facts").waitFor();
    await p.waitForFunction(
      () => !document.querySelector(".facts")?.innerText.includes("Checking…"),
    );
    console.log(await p.locator(".facts").innerText());
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= 375));
  }
} finally {
  await browser.close();
}
