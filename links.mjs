const editions = [
  "en",
  "de",
  "fr",
  "es",
  "pt",
  "it",
  "nl",
  "ja",
  "ar",
  "zh",
  "hi",
  "pl",
];
export async function links(host, lang) {
  if (
    !editions.includes(lang) ||
    host.length > 253 ||
    !/^([a-z0-9-]+\.)+[a-z]{2,63}$/.test(host)
  )
    throw Error();
  const base = "https://" + lang + ".wikipedia.org";
  const sources = [host, ...(host.startsWith("www.") ? [] : ["www." + host])];
  const result = await Promise.allSettled(
    sources.flatMap((h) =>
      ["https", "http"].map(async (protocol) => {
        const p = new URLSearchParams({
          action: "query",
          list: "exturlusage",
          euquery: h,
          euprotocol: protocol,
          eunamespace: "0",
          eulimit: "50",
          format: "json",
        });
        const r = await fetch(base + "/w/api.php?" + p, {
          headers: { "User-Agent": "RankKV/1.0 (https://www.rankkv.com/)" },
          signal: AbortSignal.timeout(7000),
        });
        if (!r.ok) throw Error();
        const data = await r.json();
        return data.query.exturlusage
          .filter((row) => new URL(row.url).hostname === h)
          .map((row) => ({
            Article: row.title,
            Source: base + "/?curid=" + row.pageid,
            Target: row.url,
          }));
      }),
    ),
  );
  const ok = result.filter((r) => r.status === "fulfilled");
  if (!ok.length) throw Error();
  return {
    rows: ok.flatMap((r) => r.value),
    partial: ok.length < result.length,
  };
}
