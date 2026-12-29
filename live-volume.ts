export type Live = {
  volume?: number;
  date?: string;
  similar?: { keyword: string; volume: number }[];
  status: string;
};
const pending = new Map<string, Promise<Live>>();
const normalize = (q: string) => q.trim().toLowerCase().replace(/\s+/g, " ");
const valid = (v: unknown) =>
  typeof v === "number" && Number.isFinite(v) && v >= 0;
export function verified(data: any, q: string, country: string): Live {
  if (
    data?.country?.toLowerCase() !== country ||
    typeof data.keyword !== "string" ||
    normalize(data.keyword) !== q ||
    !valid(data.volume)
  )
    return { status: "No matching estimate returned" };
  const date = Date.parse(data.cached_at);
  return {
    status: "ok",
    volume: data.volume,
    date: Number.isFinite(date)
      ? new Date(date).toLocaleDateString("en", {
          month: "short",
          year: "numeric",
        })
      : undefined,
    similar: Array.isArray(data.similar)
      ? data.similar
          .filter(
            (s: any) =>
              typeof s?.keyword === "string" &&
              s.keyword.length <= 100 &&
              valid(s.volume) &&
              normalize(s.keyword) !== q,
          )
          .slice(0, 8)
          .map((s: any) => ({ keyword: s.keyword, volume: s.volume }))
      : [],
  };
}
export function lookup(term: string, geo: string): Promise<Live> {
  const q = normalize(term),
    country = geo.toLowerCase(),
    key = "rankkv:volume:" + country + ":" + q;
  if (!q || q.includes("@") || /https?:\/\/|\d{7,}/i.test(q))
    return Promise.resolve({ status: "Use a public search phrase" });
  const active = pending.get(key);
  if (active) return active;
  try {
    const item = JSON.parse(sessionStorage.getItem(key) || "null");
    if (item?.until > Date.now()) return Promise.resolve(item.value);
  } catch {}
  const job = (async (): Promise<Live> => {
    try {
      const res = await fetch(
        "https://api.seodata.dev/v1/keyword?" +
          new URLSearchParams({ q, country }),
        {
          referrerPolicy: "no-referrer",
          credentials: "omit",
          signal: AbortSignal.timeout(13000),
        },
      );
      if (res.status === 429) return { status: "Free daily limit reached" };
      if ([400, 404, 422].includes(res.status))
        return { status: "No estimate for this market" };
      if (!res.ok) return { status: "Volume service unavailable" };
      const value = verified(await res.json(), q, country);
      if (value.status === "ok")
        try {
          sessionStorage.setItem(
            key,
            JSON.stringify({ value, until: Date.now() + 86400000 }),
          );
        } catch {}
      return value;
    } catch {
      return { status: "Volume service unavailable" };
    }
  })();
  pending.set(key, job);
  job.finally(() => pending.delete(key));
  return job;
}
