import Papa from "papaparse";
export type Row = {
  term: string;
  source: string;
  geo?: string;
  traffic?: string;
  date?: string;
  clicks?: number;
  impressions?: number;
  position?: number;
  volume?: string;
  months?: Record<string, string>;
  competition?: string;
};
export const intent = (t: string) =>
  /^(how|why|what|where|when|who|can|is|does|do|which|are)\b/i.test(t)
    ? "Question"
    : /\b(near me|nearby)\b/i.test(t)
      ? "Local"
      : /\b(buy|price|cost|sale|discount|cheap|shop)\b/i.test(t)
        ? "Purchase"
        : /\b(vs|best|review|alternatives|top)\b/i.test(t)
          ? "Comparison"
          : "General";
export const number = (v: string = "") =>
  parseFloat(v.replace(/[, +%]/g, "")) *
  (/M/i.test(v) ? 1e6 : /K/i.test(v) ? 1e3 : 1);
export function trends(xml: string, geo: string): Row[] {
  const dom = new DOMParser().parseFromString(xml, "application/xml");
  return Array.from(dom.querySelectorAll("item"))
    .map((e) => {
      const get = (k: string) =>
        e.getElementsByTagName(k)[0]?.textContent?.trim() || "";
      return {
        source: "Google Trends",
        geo,
        term: get("title"),
        traffic: get("ht:approx_traffic"),
        date: get("pubDate"),
      };
    })
    .filter((x) => x.term);
}
export async function readFile(file: File): Promise<Row[]> {
  if (file.size > 15e6) throw Error("Choose a file smaller than 15 MB.");
  let bytes = new Uint8Array(await file.arrayBuffer());
  if (bytes[0] === 80 && bytes[1] === 75) {
    const { unzipSync } = await import("fflate");
    const files = unzipSync(bytes, {
      filter: (f) =>
        /(^|\/)queries\.csv$/i.test(f.name) && f.originalSize < 15e6,
    });
    if (Object.keys(files).length !== 1)
      throw Error("Choose a Search Console ZIP containing Queries.csv.");
    bytes = new Uint8Array(Object.values(files)[0]);
  }
  const text = new TextDecoder(
    bytes[0] === 255 || bytes[1] === 0 ? "utf-16le" : "utf-8",
  ).decode(bytes);
  const lines = text.split(/\r?\n/);
  const start = lines.findIndex((x) =>
    /^"?(top queries|query|queries|keyword)"?[,;\t]/i.test(x.trim()),
  );
  if (start < 0)
    throw Error(
      "Use an English Search Console Queries.csv or Keyword Planner CSV.",
    );
  const csv = Papa.parse<string[]>(lines.slice(start).join("\n"), {
    skipEmptyLines: true,
  }).data;
  const h = csv.shift()!.map((x) => x.trim().toLowerCase());
  const ads = h[0] === "keyword";
  const rows: Row[] = [];
  for (const r of csv) {
    const val = (k: string) => r[h.indexOf(k)]?.trim() || "";
    const term = r[0]?.trim();
    if (!term) continue;
    if (ads) {
      const volume =
        val("avg. monthly searches") || val("average monthly searches");
      if (volume)
        rows.push({
          term,
          source: "Keyword Planner",
          volume,
          competition: val("competition"),
          months: Object.fromEntries(
            h.flatMap((k, i) =>
              /^(searches: )?(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]* [0-9]{4}$/i.test(
                k,
              )
                ? [[k.replace(/^searches: /, ""), r[i]]]
                : [],
            ),
          ),
        });
    } else {
      const [clicks, impressions, position] = [
        "clicks",
        "impressions",
        "position",
      ].map((k) => number(val(k)));
      if (
        [clicks, impressions, position].every(Number.isFinite) &&
        position > 0 &&
        impressions >= clicks &&
        clicks >= 0
      )
        rows.push({
          term,
          source: "Search Console",
          clicks,
          impressions,
          position,
        });
    }
  }
  if (!rows.length)
    throw Error(
      "No valid rows. Include clicks, impressions and position, or Avg. monthly searches.",
    );
  return rows;
}
export const advise = (r: Row) =>
  r.position
    ? r.position <= 3
      ? "Protect this result. Check that the page still answers the query and refresh outdated details."
      : r.position <= 20
        ? "Open this query in Search Console and check the Pages tab. Update the best matching page, answer the query early and link to it from related pages."
        : "Review the leading results. Check for an existing page that matches the search before creating a new one."
    : r.volume
      ? "Compare these monthly estimates with related phrases. Ad competition measures advertisers, not organic ranking difficulty."
      : r.traffic
        ? "Check the trend history before writing. A short news spike may fade before a new page ranks."
        : "Review the search results and group phrases that answer the same question on one useful page. Verify demand with Keyword Planner.";
