import names from "./region-names.json" with { type: "json" };
const memo = new Map();
const clean = (s) =>
  s
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
export function calculate(term, results) {
  const sites = new Map(),
    target = clean(term);
  if (!target) return { score: null, sites: [] };
  for (const row of results) {
    let host;
    try {
      const u = new URL(row.url);
      if (!["http:", "https:"].includes(u.protocol)) continue;
      host = u.hostname.replace(/^www\./, "");
    } catch {
      continue;
    }
    if (sites.has(host) || !row.title?.trim()) continue;
    const dr = row.site?.dr;
    sites.set(host, {
      host,
      dr: Number.isFinite(dr) && dr >= 0 && dr <= 100 ? dr : null,
      match: (" " + clean(row.title) + " ").includes(" " + target + " "),
    });
    if (sites.size === 10) break;
  }
  const list = [...sites.values()],
    ratings = list
      .map((x) => x.dr)
      .filter((x) => x != null)
      .sort((a, b) => a - b);
  const n = ratings.length;
  const strength = n
    ? (ratings[Math.floor((n - 1) / 2)] + ratings[Math.floor(n / 2)]) / 2
    : null;
  const exact = list.filter((x) => x.match).length;
  const score =
    n >= 3 && list.length >= 5
      ? Math.round(0.7 * strength + (30 * exact) / list.length)
      : null;
  return { score, sites: list, strength, exact, rated: n };
}
export async function estimate(term, geo) {
  const region = names[geo],
    suffix = geo.toLowerCase() === "gb" ? "uk" : geo.toLowerCase();
  const q = term.toLowerCase(),
    local = clean(region);
  const query = (" " + clean(q) + " ").includes(" " + local + " ")
    ? q
    : q + " " + region;
  const k = geo + ":" + q,
    prev = memo.get(k);
  if (prev?.until > Date.now()) return prev.value;
  const url =
    "https://freeserp.ai/api.php?" +
    new URLSearchParams({ index: "web", q: query, size: "50" });
  const cacheKey =
    "https://www.rankkv.com/api/difficulty?" +
    new URLSearchParams({ q, geo, version: "3" });
  const store = globalThis.caches?.default;
  try {
    const hit = await store?.match(cacheKey).catch(() => null);
    if (hit) return hit.json();
    const res = await fetch(url, {
      headers: {
        Accept: "application/json",
        "User-Agent": "RankKV/1.0 (https://www.rankkv.com/)",
      },
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) throw Error();
    const json = await res.json();
    if (!Array.isArray(json.results)) throw Error();
    const value = {
      ...calculate(
        term,
        json.results.filter((row) => {
          const context =
            " " + clean([row.title, row.snippet, row.url].join(" ")) + " ";
          const tokens = clean(q).split(" ").filter(Boolean);
          if (
            !tokens.length ||
            tokens.filter((t) => context.includes(t)).length <
              Math.ceil(tokens.length * 0.7)
          )
            return false;
          let host = "";
          try {
            host = new URL(row.url).hostname;
          } catch {
            return false;
          }
          return (
            context.includes(" " + local + " ") || host.endsWith("." + suffix)
          );
        }),
      ),
      geo,
      query,
      checked: new Date().toISOString(),
    };
    if (memo.size >= 400) memo.delete(memo.keys().next().value);
    memo.set(k, { until: Date.now() + 3600000, value });
    if (store)
      await store
        .put(
          cacheKey,
          Response.json(value, {
            headers: { "Cache-Control": "public, max-age=3600" },
          }),
        )
        .catch(() => {});
    return value;
  } catch {
    return { score: null, sites: [], offline: true };
  }
}
