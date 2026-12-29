import { compact } from "./compact.mjs";
import fs from "node:fs";
const root = "https://raw.githubusercontent.com/cleanor-app/search-index/main/";
async function get(path) {
  const r = await fetch(root + path);
  if (!r.ok) throw Error(path);
  return r.json();
}
const config = await get("config/popularity-config.json");
const out = {},
  history = {};
for (const [cat, info] of Object.entries(config.categories)) {
  const s = await get("data/popularity/" + cat + "/2026-11.json");
  for (const [geo, market] of Object.entries(s.data)) {
    if (geo === "WW") continue;
    for (const b of info.brands) {
      if (b.keys.length !== 1) continue;
      const row = market.brands[b.name];
      if (!Number.isFinite(row?.avg)) continue;
      const key = b.keys[0].toLowerCase();
      out[key] ??= {};
      out[key][geo] = row.avg;
      history[key] ??= {};
      history[key][geo] = row.monthly.map(({ ym, v }) => [ym, v]);
    }
  }
}
console.log(
  Object.keys(out).length,
  Object.keys(out.chatgpt),
  Object.keys(out).slice(0, 18),
);
fs.writeFileSync("history.json", JSON.stringify(compact(history)));
fs.writeFileSync("volumes.json", JSON.stringify(out));
