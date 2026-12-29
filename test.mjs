import { chromium } from "playwright";
import { zipSync, strToU8 } from "fflate";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "chrome", headless: true });
try {
  const p = await b.newPage({ viewport: { width: 1360, height: 900 } });
  p.setDefaultTimeout(11000);
  p.on("pageerror", console.error);
  await p.goto("http://127.0.0.1:4297/");
  await p.waitForSelector(".term,[role=status]:not(.empty)");
  console.log((await p.locator("main").innerText()).slice(0, 200));
  await p.screenshot({ path: "../desktop.png" });
  await p.setViewportSize({ width: 390, height: 844 });
  await p.screenshot({ path: "../phone.png" });
  assert(await p.evaluate(() => document.documentElement.scrollWidth === 390));
  await p.locator("form input").fill("running shoes");
  await p.locator("form button").click();
  await p.locator("h2").filter({ hasText: "keyword ideas" }).waitFor();
  await p.locator(".term").first().waitFor();
  console.log("suggestions", await p.locator(".term").count());
  await p.locator(".actions button").first().click();
  await p.locator(".saved").click();
  await p.locator(".term").first().click();
  await p.locator(".close").click();
  for (const [name, buffer] of [
    [
      "export.zip",
      Buffer.from(
        zipSync({
          "Queries.csv": strToU8(
            "Top queries,Clicks,Impressions,CTR,Position\ntest,54,870,6%,6.7",
          ),
        }),
      ),
    ],
    [
      "ads.csv",
      Buffer.from(
        "\ufeffreport\r\nKeyword\tAvg. monthly searches\tCompetition\r\ntest\t850\tLow",
        "utf16le",
      ),
    ],
  ]) {
    if (await p.locator(".tip button").count())
      await p.locator(".tip button").click();
    else await p.locator(".import").click();
    await p
      .locator("[type=file]")
      .setInputFiles({ name, buffer, mimeType: "application/octet-stream" });
    await p.getByText(name, { exact: false }).first().waitFor();
    console.log(await p.locator(".row").last().innerText());
    const download = p.waitForEvent("download");
    await p.locator('[title="Export CSV"]').click();
    console.log((await download).suggestedFilename());
  }
} finally {
  await b.close();
}
