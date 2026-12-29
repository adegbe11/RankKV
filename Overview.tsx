import React, { useEffect, useState } from "react";
import { intent } from "./research";
import { Globe2, ChevronDown, ChartNoAxesCombined } from "lucide-react";
const names = new Intl.DisplayNames(["en"], { type: "region" });
const fmt = (n: number) => n.toLocaleString("en-US");
type Data = {
  volume: number | null;
  source: string | null;
  history: [string, number][];
  markets: Record<string, number>;
};
type Score = {
  score: number | null;
  sites: { host: string; match: boolean; dr: number | null }[];
  strength: number;
  exact: number;
  rated: number;
  offline?: boolean;
};
function useLookup<T>(path: string, q: string, geo: string) {
  const [value, set] = useState<T | null>(),
    [attempt, retry] = useState(0);
  useEffect(() => {
    const ac = new AbortController();
    set(undefined);
    fetch("/api/" + path + "?" + new URLSearchParams({ q, geo }), {
      signal: ac.signal,
    })
      .then((r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then((v) => {
        if (!ac.signal.aborted) set(v.offline ? null : v);
      })
      .catch(() => {
        if (!ac.signal.aborted) set(null);
      });
    return () => ac.abort();
  }, [path, q, geo, attempt]);
  return [value, () => retry((n) => n + 1)] as const;
}
export default function Overview({
  term,
  geo,
  change,
}: {
  term: string;
  geo: string;
  change: (c: string) => void;
}) {
  const [m, refresh] = useLookup<Data>("metrics", term, geo);
  const [d, again] = useLookup<Score>("difficulty", term, geo);
  const months = m?.history?.filter(([, n]) => Number.isFinite(n)) || [];
  const peak = Math.max(1, ...months.map((x) => x[1]));
  const options = Object.entries(m?.markets || {}).sort((a, b) => b[1] - a[1]);
  return (
    <section className="overview" aria-live="polite">
      <small>Keyword overview · {names.of(geo)}</small>
      <h2>{term}</h2>
      <div className="facts">
        <div>
          Monthly searches
          <strong>
            {m === undefined
              ? "Checking…"
              : m?.volume != null
                ? fmt(m.volume)
                : "Unavailable"}
          </strong>
          {m === null ? (
            <button onClick={refresh}>Retry lookup</button>
          ) : m === undefined ? (
            ""
          ) : m.source === "Cleanor" ? (
            "Google Ads · Nov 2026 snapshot"
          ) : m.source === "Mangools" ? (
            "Mangools · 12-month average"
          ) : (
            "No estimate for this market"
          )}
        </div>
        <div>
          RankKV difficulty · Global
          <strong>
            {d === undefined
              ? "Checking…"
              : d?.score != null
                ? d.score + " / 100"
                : "Unavailable"}
          </strong>
          {d === null ? (
            <button onClick={again}>Retry web analysis</button>
          ) : d === undefined ? (
            ""
          ) : d.score != null ? (
            "Estimated from " + d.sites.length + " competing sites"
          ) : d.sites.length ? (
            d.exact +
            " of " +
            d.sites.length +
            " titles match · Too few ratings"
          ) : (
            "Too few rated results"
          )}
        </div>
        <div>
          Search intent<strong>{intent(term)}</strong>Estimated from phrasing
        </div>
      </div>
      {months.length > 0 && (
        <div className="monthChart">
          <h3>
            <ChartNoAxesCombined size={17} />
            Monthly search history
          </h3>
          <div>
            {months.map(([date, n]) => (
              <div key={date} title={date + " · " + fmt(n)}>
                <span>
                  {new Intl.NumberFormat("en", {
                    notation: "compact",
                    maximumFractionDigits: 1,
                  }).format(n)}
                </span>
                <b style={{ height: Math.max(n ? 2 : 0, (80 * n) / peak) }} />
                <span>
                  {new Date(date + "-01T12:00Z").toLocaleString("en", {
                    month: "short",
                  })}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
      {options.length > 0 && (
        <details className="intel">
          <summary>
            <Globe2 size={16} />
            Compare {options.length} markets
            <ChevronDown size={16} />
          </summary>
          <div className="compare">
            {options.map(([c, n]) => (
              <button key={c} disabled={geo === c} onClick={() => change(c)}>
                {names.of(c)}
                <b>{fmt(n)}</b>
              </button>
            ))}
          </div>
        </details>
      )}
      {d && (
        <details className="intel">
          <summary>
            How difficult is this keyword?
            <ChevronDown size={16} />
          </summary>
          <p>
            RankKV estimates competition across the web from{" "}
            <a
              href="https://freeserp.ai/web-search-api"
              target="_blank"
              rel="noreferrer"
            >
              FreeSerp
            </a>{" "}
            results. The same score applies across countries. Google rankings
            may differ.
          </p>
          <p>
            We use the first ten distinct hosts with titles in the top 30
            results. Median domain rating contributes 70% and the share of
            titles containing the phrase contributes 30%. We require five hosts
            and three ratings. Missing ratings are excluded. Higher scores
            indicate stronger competition.
          </p>
          {d.sites.length > 0 && (
            <div className="sheet">
              <table>
                <thead>
                  <tr>
                    <th>Competing site</th>
                    <th>Rating</th>
                    <th>Title match</th>
                  </tr>
                </thead>
                <tbody>
                  {d.sites.map((s) => (
                    <tr key={s.host}>
                      <td>{s.host}</td>
                      <td>{s.dr ?? "—"}</td>
                      <td>{s.match ? "Yes" : "No"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </details>
      )}
      {options.length > 0 && (
        <p>
          Google Ads estimates from the{" "}
          <a
            href="https://github.com/cleanor-app/search-index"
            target="_blank"
            rel="noreferrer"
          >
            Cleanor Search Index
          </a>
          , filtered by market and phrase ·{" "}
          <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>
        </p>
      )}
    </section>
  );
}
