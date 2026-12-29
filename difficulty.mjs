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
export async function estimate(term) {
  const k = term.toLowerCase(),
    prev = memo.get(k);
  if (prev?.until > Date.now()) return prev.value;
  const url =
    "https://freeserp.ai/api.php?" +
    new URLSearchParams({ index: "web", q: k, size: "30" });
  const store = globalThis.caches?.default;
  try {
    const hit = await store?.match(url).catch(() => null);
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
      ...calculate(term, json.results),
      checked: new Date().toISOString(),
    };
    if (memo.size >= 400) memo.delete(memo.keys().next().value);
    memo.set(k, { until: Date.now() + 3600000, value });
    if (store)
      await store
        .put(
          url,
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
