import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "chrome" });
try {
  const p = await b.newPage({ viewport: { width: 1360, height: 860 } });
  p.setDefaultTimeout(16000);
  p.on("pageerror", console.error);
  const base = "http://127.0.0.1:4298/";
  await p.goto(base + "#tools");
  await p.locator(".cards a").first().waitFor();
  await p.screenshot({ path: "../rankkv-tools.png" });
  for (let i = 0; i < 11; i++) {
    await p.goto(base + "#tool-" + i);
    const board = p.locator(".board");
    await p.locator(".studio .back").waitFor();
    await p.waitForFunction((n) => location.hash === "#tool-" + n, i);
    const input = board.locator("input");
    if (i <= 2) await input.first().fill("https://www.rankkv.com");
    if (i === 1 || i === 2)
      await input.last().fill("https://www.rankkv.com/guides");
    if (i === 3 || i === 4) await input.first().fill("running shoes");
    if (i >= 5 && i <= 7) {
      for (let j = 0; j < (await input.count()); j++)
        await input
          .nth(j)
          .setInputFiles({
            name: "Queries.csv",
            mimeType: "text/csv",
            buffer: Buffer.from(
              "Top queries,Clicks,Impressions,CTR,Position\nresearch,1,100,1%," +
                (9 - j) +
                "\nterm" +
                j +
                ",1,100,1%,30",
            ),
          });
    }
    if (i === 8 || i === 10) {
      await input.first().fill("RankKV");
      await board
        .locator("textarea")
        .fill("RankKV helps research.\n---\nAnother answer");
    }
    if (i === 9)
      await input
        .first()
        .setInputFiles({
          name: "links.csv",
          mimeType: "text/csv",
          buffer: Buffer.from("URL\nhttps://www.rankkv.com/guides"),
        });
    if (i !== 8) await board.locator("form button").click();
    await board.locator("table,[role=alert]").first().waitFor();
    console.log(
      i,
      (await board.locator("section").last().innerText()).slice(0, 86),
    );
    assert.equal(await board.locator("[role=alert]").count(), 0);
    await p.setViewportSize({ width: 375, height: 812 });
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= 375));
    await p.locator(".back").click();
    await p.locator(".cards a").first().waitFor();
  }
} finally {
  await b.close();
}
