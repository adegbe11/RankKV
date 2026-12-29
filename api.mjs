import { estimate } from "./difficulty.mjs";
import history from "./history.json" with { type: "json" };
import volumes from "./volumes.json" with { type: "json" };
import { markets } from "./markets.mjs";
import { metric } from "./metrics.mjs";
import { links } from "./links.mjs";
const cache = new Map();
async function read(url, ttl) {
  const old = cache.get(url);
  if (old?.until > Date.now()) return old.value;
  const res = await fetch(url, {
    headers: {
      Accept: url.includes("trending/rss")
        ? "application/rss+xml, application/xml"
        : "*/*",
      "User-Agent": "RankKV/1.0 (https://www.rankkv.com/)",
    },
    signal: AbortSignal.timeout(7000),
  });
  if (!res.ok) throw Error("Source unavailable");
  const value = await res.text();
  if (cache.size >= 400) cache.delete(cache.keys().next().value);
  cache.set(url, { value, until: Date.now() + ttl * 1000 });
  return value;
}
export async function api(url, env = {}) {
  const country = url.searchParams.get("geo") || "US",
    q = url.searchParams.get("q")?.trim();
  const json = (data, status = 200) =>
    Response.json(data, {
      status,
      headers: {
        "Cache-Control": status === 200 ? "public, max-age=300" : "no-store",
      },
    });
  if (!/^[A-Z]{2}$/.test(country)) return json({}, 400);
  try {
    if (url.pathname === "/api/metrics" && q && q.length <= 100) {
      const k = q.toLowerCase().replace(/\s+/g, " ");
      const stats = await metric(q, country, env);
      return json({
        ...stats,
        history:
          history.terms[k]?.[country]?.map((v, i) => [history.months[i], v]) ??
          [],
        markets: Object.hasOwn(volumes, k) ? volumes[k] : {},
      });
    }
    if (
      url.pathname === "/api/difficulty" &&
      q &&
      q.length <= 100 &&
      markets.includes(country)
    )
      return json(await estimate(q, country));
    if (url.pathname === "/api/links")
      return json(await links(q, url.searchParams.get("lang") || "en"));
    if (url.pathname === "/api/trends") {
      const xml = await read(
        "https://trends.google.com/trending/rss?geo=" + country,
        300,
      );
      if (!xml.includes("<rss")) throw Error();
      return json({ xml });
    }
    if (url.pathname !== "/api/ideas" || !q || q.length > 100)
      return json({}, 400);
    const seeds = url.searchParams.has("questions")
      ? [
          "how " + q,
          "what " + q,
          "why " + q,
          "where " + q,
          "can " + q,
          "which " + q,
        ]
      : [q, q + " for", "how to " + q, "best " + q];
    const result = await Promise.allSettled(
      seeds.map(async (seed) => {
        const p = new URLSearchParams({
          client: "firefox",
          hl: "en",
          gl: country.toLowerCase(),
          q: seed,
        });
        const terms = JSON.parse(
          await read(
            "https://suggestqueries.google.com/complete/search?" + p,
            1800,
          ),
        )[1];
        if (!Array.isArray(terms)) throw Error();
        return terms.filter((x) => typeof x === "string" && !x.includes("�"));
      }),
    );
    const ok = result.filter((x) => x.status === "fulfilled");
    if (!ok.length) throw Error();
    return json({
      terms: [...new Set(ok.flatMap((x) => x.value))],
      partial: ok.length < seeds.length,
    });
  } catch {
    return json({}, 502);
  }
}
export default {
  fetch(request, env) {
    const url = new URL(request.url);
    return url.pathname.startsWith("/api/")
      ? api(url)
      : env.ASSETS.fetch(request);
  },
};
