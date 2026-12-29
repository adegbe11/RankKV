import React, { useEffect, useState } from "react";
import { intent } from "./research";
export default function Overview({ term, geo }: { term: string; geo: string }) {
  const [m, set] = useState<{
    volume: number | null;
    kd: number | null;
    source: string | null;
  } | null>(null);
  useEffect(() => {
    const ac = new AbortController();
    fetch("/api/metrics?" + new URLSearchParams({ q: term, geo }), {
      signal: ac.signal,
    })
      .then((r) => r.json())
      .then((x) => {
        if (!ac.signal.aborted) set(x);
      })
      .catch(() => {
        if (!ac.signal.aborted) set({ volume: null, kd: null, source: null });
      });
    return () => ac.abort();
  }, [term, geo]);
  return (
    <section className="overview" aria-live="polite">
      <div>
        <small>
          Keyword overview ·{" "}
          {new Intl.DisplayNames(["en"], { type: "region" }).of(geo)}
        </small>
        <h2>{term}</h2>
      </div>
      <div className="facts">
        <div>
          Monthly searches
          <strong>
            {!m
              ? "Checking…"
              : m.volume != null
                ? m.volume.toLocaleString("en-US")
                : "Unavailable"}
          </strong>
          {m?.source === "Cleanor"
            ? "Google Ads · Nov 2026 snapshot"
            : m?.source === "Mangools"
              ? "Mangools · 12-month average"
              : "No estimate for this market"}
        </div>
        <div>
          SEO difficulty
          <strong>
            {!m ? "Checking…" : m.kd != null ? m.kd + " / 100" : "Unavailable"}
          </strong>
          {m?.kd != null
            ? "Mangools · Organic competition"
            : "No verified organic score"}
        </div>
        <div>
          Search intent<strong>{intent(term)}</strong>Estimated from phrasing
        </div>
      </div>
      {m?.source === "Cleanor" && (
        <p>
          Average monthly searches from the{" "}
          <a
            href="https://github.com/cleanor-app/search-index"
            target="_blank"
            rel="noreferrer"
          >
            Cleanor Search Index
          </a>
          , filtered by country and keyword ·{" "}
          <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>
        </p>
      )}
    </section>
  );
}
