import volumes from "./volumes.json" with { type: "json" };
const locations = {
  US: 2840,
  NG: 2566,
  GB: 2826,
  CA: 2124,
  IN: 2356,
  AU: 2036,
  BR: 2076,
  DE: 2276,
  FR: 2250,
  ZA: 2710,
  JP: 2392,
  AE: 2784,
  AR: 2032,
  AT: 2040,
  BE: 2056,
  BG: 2100,
  CH: 2756,
  CL: 2152,
  CO: 2170,
  CZ: 2203,
  DK: 2208,
  EG: 2818,
  ES: 2724,
  FI: 2246,
  GR: 2300,
  HK: 2344,
  HU: 2348,
  ID: 2360,
  IE: 2372,
  IL: 2376,
  IT: 2380,
  KE: 2404,
  KR: 2410,
  MX: 2484,
  MY: 2458,
  NL: 2528,
  NO: 2578,
  NZ: 2554,
  PE: 2604,
  PH: 2608,
  PK: 2586,
  PL: 2616,
  PT: 2620,
  RO: 2642,
  SA: 2682,
  SE: 2752,
  SG: 2702,
  TH: 2764,
  TR: 2792,
  TW: 2158,
  UA: 2804,
  VN: 2704,
};
const cache = new Map();
export async function metric(q, geo, env = {}) {
  const term = q.trim().toLowerCase().replace(/\s+/g, " ");
  const fallback = {
    volume: volumes[term]?.[geo] ?? null,
    kd: null,
    source: volumes[term]?.[geo] != null ? "Cleanor" : null,
  };
  if (!env.MANGOOLS_TOKEN || !locations[geo]) return fallback;
  const key = geo + ":" + term;
  const old = cache.get(key);
  if (old?.until > Date.now()) return old.result;
  try {
    const r = await fetch(
      "https://api.mangools.com/v3/kwfinder/keyword-imports",
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-access-token": env.MANGOOLS_TOKEN,
        },
        body: JSON.stringify({
          keywords: [term],
          location_id: locations[geo],
          language_id: 1000,
        }),
        signal: AbortSignal.timeout(6000),
      },
    );
    if (!r.ok) return fallback;
    const data = await r.json();
    const row = data.keywords?.find(
      (x) => x.kw?.toLowerCase() === term && x.lid === locations[geo],
    );
    if (!row) return fallback;
    const rank = row.rank ?? row.seo?.rank ?? row.seo;
    const result = {
      volume: Number.isFinite(row.sv) && row.sv >= 0 ? row.sv : fallback.volume,
      kd: Number.isFinite(rank) && rank >= 0 && rank <= 100 ? rank : null,
      source:
        Number.isFinite(row.sv) && row.sv >= 0 ? "Mangools" : fallback.source,
    };
    if (cache.size >= 1000) cache.delete(cache.keys().next().value);
    cache.set(key, { result, until: Date.now() + 86400000 });
    return result;
  } catch {
    return fallback;
  }
}
