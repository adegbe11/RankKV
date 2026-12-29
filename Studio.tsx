import React, { useState } from "react";
import {
  ArrowUpRight,
  ArrowLeft,
  ScanSearch,
  Columns2,
  Link2,
  MessagesSquare,
  Network,
  ChartSpline,
  NotebookPen,
  Lightbulb,
  FilePenLine,
  Globe,
  Download,
  ChevronRight,
  LayoutGrid,
} from "lucide-react";
import { readFile, Row, intent } from "./research";
import Papa from "papaparse";
import "./studio.css";
const tools = [
  ["Page audit", "Inspect titles, headings and indexing signals.", ScanSearch],
  [
    "Compare pages",
    "See what another page covers that yours misses.",
    Columns2,
  ],
  ["Link checker", "Review internal links and test destinations.", Link2],
  ["Questions", "Find questions on Google for your topic.", MessagesSquare],
  ["Topic clusters", "Group search suggestions into content ideas.", Network],
  ["Rank changes", "Compare two Search Console reports.", ChartSpline],
  ["Keyword gap", "Find phrases missing from your own report.", Globe],
  [
    "Publishing plan",
    "Prioritize queries with existing impressions.",
    Lightbulb,
  ],
  [
    "Content editor",
    "Check a draft and preview its search listing.",
    FilePenLine,
  ],
  ["Backlink report", "Group referring pages from a link export.", Link2],
  ["AI mentions", "Review brand mentions in saved AI answers.", NotebookPen],
  ["Live backlinks", "Find public links from Wikipedia articles.", Link2],
  [
    "Volume reports",
    "Explore real Google Ads estimates from a CSV.",
    ChartSpline,
  ],
  [
    "Daily rank tracker",
    "Track Google positions by country in your own Google Sheet.",
    Globe,
  ],
] as const;
const norm = (s: string) => s.toLowerCase().trim().replace(/\s+/g, " ");
const words = (s: string) => norm(s).match(/[\p{L}\p{N}]+/gu) || [];
function download(rows: any[]) {
  const blob = URL.createObjectURL(
    new Blob([Papa.unparse(rows, { escapeFormulae: true })], {
      type: "text/csv",
    }),
  );
  const a = document.createElement("a");
  a.href = blob;
  a.download = "rankkv-analysis.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(blob), 1000);
}
export function ToolsBar() {
  return (
    <div className="kitbar">
      {[0, 11, 3, 13, -1].map((n) => {
        const [title, , Icon] = tools[n] || ["All tools", "", LayoutGrid];
        return (
          <a key={n} href={n < 0 ? "#tools" : "#tool-" + n}>
            <Icon size={18} />
            {title}
          </a>
        );
      })}
    </div>
  );
}
async function page(raw: string, check = "") {
  const url = new URL(/^https?:\/\//i.test(raw) ? raw : "https://" + raw);
  if (url.protocol !== "https:" || url.username || url.password)
    throw Error("Use a public HTTPS address without credentials.");
  const p = new URLSearchParams({ url: url.href });
  if (check) p.set("check", check);
  const res = await fetch("/api/page?" + p);
  if (!res.ok)
    throw Error(
      "Could not read the public HTML. Check the URL or try a smaller page that allows automated access.",
    );
  return res.json();
}
function grid(rows: any[]) {
  if (!rows.length) return <p>No matching data in this sample.</p>;
  return (
    <>
      <div className="summary">
        {rows.length.toLocaleString()} results{" "}
        <button onClick={() => download(rows)}>
          <Download size={15} />
          Export CSV
        </button>
      </div>
      <div className="sheet">
        <table>
          <thead>
            <tr>
              {Object.keys(rows[0]).map((k) => (
                <th key={k}>{k}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, 200).map((r, i) => (
              <tr key={i}>
                {Object.values(r).map((v: any, j) => (
                  <td key={j}>{v}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length > 200 && (
        <p>Showing the first 200. Export for the full list.</p>
      )}
    </>
  );
}
function Links({ doc }: { doc: any }) {
  const [checks, change] = useState<Record<string, string>>({});
  const [pending, set] = useState(false);
  const links = doc.links;
  async function test() {
    set(true);
    for (const link of links
      .filter((l: any) => l.url.startsWith("https:"))
      .slice(0, 10)) {
      let status = "Unconfirmed";
      try {
        const r = await page(doc.url, link.url);
        status =
          r.status +
          (r.status === 404 || r.status === 410
            ? " · Missing"
            : r.status === 405
              ? " · HEAD blocked"
              : "");
      } catch {}
      change((s) => ({ ...s, [link.url]: status }));
    }
    set(false);
  }
  return (
    <>
      <p>
        {links.length
          ? "First 300 unique links in the HTML."
          : "No links found in the initial HTML. JavaScript may load links later."}{" "}
        Test up to ten HTTPS destinations with HEAD requests. Some sites block
        these checks.
      </p>
      <button
        className="primary"
        disabled={pending || !links.length}
        onClick={test}
      >
        {pending ? "Checking…" : "Check destinations"}
      </button>
      {grid(
        links.map((l: any) => ({
          Link: l.url,
          Anchor: l.text || "No text",
          Type: l.internal ? "Internal" : "External",
          Status: checks[l.url] || "Untested",
        })),
      )}
    </>
  );
}
function audit(a: any, b: any) {
  const checks = (p: any) => [
    p.title || "Missing",
    p.description || "Missing",
    p.canonical || "Missing",
    p.robots || "No directive found",
    p.h1,
    p.words,
    p.images,
    p.missing,
    p.links.filter((l: any) => l.internal).length,
    p.links.filter((l: any) => !l.internal).length,
  ];
  const issues = [
    !a.title && "Write a unique title.",
    !a.description && "Summarize the page in a meta description.",
    !a.canonical && "Check whether this page needs a canonical URL.",
    a.h1 !== 1 && "Review the main heading structure.",
    a.missing > 0 && "Review images without alt attributes.",
    /noindex/i.test(a.robots) &&
      "Confirm this page should be excluded from search.",
    !a.words && "No visible text in the HTML. Check rendered content.",
  ].filter(Boolean);
  const fields = [
    "Title",
    "Description",
    "Canonical",
    "Robots",
    "H1 headings",
    "Words",
    "Images",
    "Missing alt",
    "Internal links",
    "External links",
  ];
  return (
    <>
      <h3>
        {issues.length ? "Review these first" : "No basic issues flagged"}
      </h3>
      {issues.map((v, i) => (
        <p key={i}>{v}</p>
      ))}
      <p>
        {a.url}
        {b ? " compared with " + b.url : ""}
      </p>
      {grid(
        fields.map((Signal, i) => ({
          Signal,
          "Your page": checks(a)[i],
          ...(b ? { "Other page": checks(b)[i] } : {}),
        })),
      )}
      <h3>{b ? "Other headings missing from your page" : "Page headings"}</h3>
      {grid(
        (b
          ? b.headings.filter(
              (x: string) => !a.headings.map(norm).includes(norm(x)),
            )
          : a.headings
        ).map((Heading: string) => ({ Heading })),
      )}
      <p>
        Source HTML only. Headings are compared by exact wording. Link counts
        cover up to 300 unique links. This cannot confirm Google indexing.
      </p>
    </>
  );
}
async function report(f: File) {
  const rows = await readFile(f);
  if (!rows[0].position)
    throw Error("Choose a Search Console Queries.csv or ZIP.");
  return rows;
}
function analyze(a: Row[], b: Row[], n: number) {
  const index = new Map(a.map((r) => [norm(r.term), r]));
  if (n === 6)
    return grid(
      b
        .filter((r) => !index.has(norm(r.term)))
        .map((r) => ({
          Keyword: r.term,
          Source: r.source,
          "Monthly searches": r.volume || "—",
          Impressions: r.impressions ?? "—",
        })),
    );
  if (n === 7) {
    const sorted = [...a].sort((x, y) => y.impressions! - x.impressions!);
    return (
      <>
        <h3>Update existing pages first</h3>
        <p>
          Queries in positions 4–20, ordered by impressions. Look up the landing
          page in Search Console before creating anything new.
        </p>
        {grid(
          sorted
            .filter((r) => r.position! > 3 && r.position! <= 20)
            .map((r) => ({
              Keyword: r.term,
              Impressions: r.impressions,
              Clicks: r.clicks,
              Position: r.position,
              Action:
                r.position! <= 10
                  ? "Review the title and snippet"
                  : "Improve the answer and internal links",
            })),
        )}
        <h3>Ideas for new content</h3>
        <p>
          Questions beyond position 20. Check for an existing answer before
          publishing.
        </p>
        {grid(
          sorted
            .filter((r) => r.position! > 20 && intent(r.term) === "Question")
            .map((r) => ({
              Question: r.term,
              Impressions: r.impressions,
              Position: r.position,
            })),
        )}
      </>
    );
  }
  const current = new Set(b.map((r) => norm(r.term)));
  return (
    <>
      <p>
        Positive movement means improved average position. Missing rows may
        reflect export limits.
      </p>
      {grid(
        b
          .map((r) => {
            const old = index.get(norm(r.term));
            return {
              Query: r.term,
              Previous: old?.position ?? "—",
              Current: r.position,
              Movement: old
                ? +(old.position! - r.position!).toFixed(2)
                : "New in export",
              "Click change": old ? r.clicks! - old.clicks! : "—",
            };
          })
          .concat(
            a
              .filter((r) => !current.has(norm(r.term)))
              .map((r) => ({
                Query: r.term,
                Previous: r.position,
                Current: undefined,
                Movement: "Absent",
                "Click change": "—",
              })),
          ),
      )}
    </>
  );
}
function editor(topic: string, title: string, desc: string, body: string) {
  const count = (s: string) =>
    topic.trim() ? norm(s).split(norm(topic)).length - 1 : 0;
  return (
    <>
      <h3>Search preview</h3>
      <div className="snippet">
        <strong>{title || "Page title"}</strong>
        <p>{desc || "Page description"}</p>
      </div>
      <p>Google can rewrite both fields. The preview is illustrative.</p>
      {grid([
        {
          Field: "Title",
          Length: title.length + " characters",
          Mentions: count(title),
        },
        {
          Field: "Description",
          Length: desc.length + " characters",
          Mentions: count(desc),
        },
        {
          Field: "Draft",
          Length: words(body).length + " words",
          Mentions: count(body),
        },
      ])}
      <p>
        {!count(title)
          ? "Check whether the main topic belongs in your title."
          : "Read the headline aloud and check that it clearly describes the page."}{" "}
        Answer the main question early. Avoid repeating phrases just to increase
        counts.
      </p>
    </>
  );
}
function backlink(text: string) {
  const rows = Papa.parse<string[]>(text, { skipEmptyLines: true }).data;
  const header =
    rows[0]?.findIndex((x) =>
      /^(source url|referring page url|linking page|referring page|source|url)$/i.test(
        x.trim(),
      ),
    ) ?? -1;
  const map = new Map<string, Set<string>>();
  for (const r of rows) {
    try {
      const u = new URL(r[Math.max(header, 0)]);
      if (!/^https?:$/.test(u.protocol)) continue;
      const pages = map.get(u.hostname) || new Set<string>();
      pages.add(u.href);
      map.set(u.hostname, pages);
    } catch {}
  }
  if (!map.size)
    throw Error(
      "No referring URLs found. Put source URLs in the first column.",
    );
  return grid(
    [...map]
      .map(([Host, s]) => ({
        Host,
        "Unique pages": s.size,
        Example: [...s][0],
      }))
      .sort((a, b) => b["Unique pages"] - a["Unique pages"]),
  );
}
async function ideas(q: string, n: number, geo: string) {
  const res = await fetch(
    "/api/ideas?" +
      new URLSearchParams({ q, geo, ...(n === 3 ? { questions: "1" } : {}) }),
  );
  if (!res.ok) throw Error("Suggestions unavailable. Try again later.");
  const d = await res.json(),
    terms: string[] = d.terms;
  const ignore = new Set(
    words(
      q + " a the to is it are for how of in what can why where do with and on",
    ),
  );
  const tokens = terms.map((t) => [
    ...new Set(words(t).filter((w) => !ignore.has(w))),
  ]);
  const freq = new Map<string, number>();
  for (const t of tokens.flat()) freq.set(t, (freq.get(t) || 0) + 1);
  return (
    <>
      <p>
        Google Autocomplete · {geo} · English.{" "}
        {d.partial ? "Partial results. " : ""}
        {n === 4 ? "Grouped by shared words, not measured search volume." : ""}
      </p>
      {n === 3
        ? grid(
            terms
              .filter((t) => intent(t) === "Question")
              .map((Question) => ({ Question })),
          )
        : grid(
            terms
              .map((Keyword, i) => ({
                Topic:
                  tokens[i].sort((a, b) => freq.get(b)! - freq.get(a)!)[0] || q,
                Keyword,
                Intent: intent(Keyword),
              }))
              .sort((a, b) => a.Topic.localeCompare(b.Topic)),
          )}
    </>
  );
}
export function Studio({ n, geo }: { n: number; geo: string }) {
  const [a, A] = useState(""),
    [b, B] = useState(""),
    [c, C] = useState(""),
    [body, write] = useState(""),
    [out, put] = useState<React.ReactNode>(null),
    [busy, wait] = useState(false);
  const [t, , Icon] = tools[n] || tools[0];
  if (n >= 11 && n <= 13) return <Extra n={n} />;
  if (!tools[n])
    return (
      <main className="studio">
        <small>Free SEO toolkit</small>
        <h1>What do you want to do?</h1>
        <p>Explore a topic, improve a page or see what changed.</p>
        <div className="cards">
          {tools.map(([title, desc, I], i) => (
            <a key={i} href={"#tool-" + i}>
              <I />
              <ArrowUpRight />
              <h3>{title}</h3>
              <p>{desc}</p>
            </a>
          ))}
        </div>
      </main>
    );
  const file = (label: string, key: string) => (
    <label>
      {label}
      <input type="file" name={key} required accept=".csv,.zip,.tsv" />
    </label>
  );
  const field = (
    label: string,
    val: string,
    fn: (v: string) => void,
    hint: string,
    max = 1500,
  ) => (
    <label>
      {label}
      <input
        required
        maxLength={max}
        value={val}
        onChange={(e) => fn(e.target.value)}
        placeholder={hint}
      />
    </label>
  );
  async function submit(d: FormData) {
    wait(true);
    put(null);
    try {
      const f = d.get("first") as File,
        g = d.get("second") as File;
      if (n <= 2) {
        const doc = await page(a.trim());
        put(
          n === 2 ? (
            <Links doc={doc} />
          ) : (
            audit(doc, n === 1 ? await page(b.trim()) : null)
          ),
        );
      } else if (n <= 4) {
        if (!a.trim()) throw Error("Enter a topic.");
        put(await ideas(a.trim(), n, geo));
      } else if (n <= 7)
        put(
          analyze(
            n === 6 ? await readFile(f) : await report(f),
            n === 7 ? [] : n === 6 ? await readFile(g) : await report(g),
            n,
          ),
        );
      else if (n === 9) {
        if (f.size > 8000000 || f.name.endsWith(".zip"))
          throw Error("Choose an uncompressed CSV under 8 MB.");
        put(backlink(await f.text()));
      } else if (n === 10) {
        if (!a.trim() || !body.trim())
          throw Error("Enter a brand and at least one answer.");
        const answers = body.trim().split(/\n\s*---\s*\n/);
        const results = answers.map((answer, i) => ({
          Answer: i + 1,
          Mentions: norm(answer).split(norm(a)).length - 1,
          Preview: answer.slice(0, 100),
        }));
        put(
          <>
            <h3>
              Found in {results.filter((r) => r.Mentions).length} of{" "}
              {answers.length} answers
            </h3>
            {grid(results)}
          </>,
        );
      }
    } catch (e) {
      put(<p role="alert">{String(e)}</p>);
    } finally {
      wait(false);
    }
  }
  return (
    <main className="studio">
      <a className="back" href="#tools">
        <ArrowLeft size={16} />
        All tools
      </a>
      <div className="board">
        <section>
          <Icon />
          <h2>{t}</h2>
          <p>{tools[n][1]}</p>
          <form
            onChange={() => put(null)}
            onSubmit={(e) => {
              e.preventDefault();
              submit(new FormData(e.currentTarget));
            }}
          >
            <fieldset disabled={busy}>
              {n <= 2 && (
                <>
                  {field("Your public page", a, A, "https://www.rankkv.com")}{" "}
                  {n === 1 &&
                    field(
                      "Other public page",
                      b,
                      B,
                      "https://example.com/article",
                    )}
                  <p>
                    HTTPS pages only. Avoid private links. Results may be cached
                    for five minutes.
                  </p>
                </>
              )}
              {(n === 3 || n === 4) &&
                field("Topic · " + geo, a, A, "Running shoes", 100)}
              {n >= 5 && n <= 7 && (
                <>
                  <p>
                    {n === 6
                      ? "Use two keyword lists from Search Console or Keyword Planner. Compare the same markets."
                      : "Use English Search Console Queries.csv or ZIP exports."}{" "}
                    Files stay in this browser.
                  </p>
                  {file(n === 5 ? "Earlier period" : "Your report", "first")}
                  {n !== 7 &&
                    file(
                      n === 5 ? "Later period" : "Comparison list",
                      "second",
                    )}
                </>
              )}
              {n === 8 && (
                <>
                  {field("Target phrase", a, A, "Main keyword")}
                  {field("Page title", b, B, "Write a title")}
                  {field("Description", c, C, "Summarize your page")}
                </>
              )}
              {n === 9 && (
                <>
                  <p>
                    Import a referring-page CSV with source URLs in the first
                    column. This measures your export only.
                  </p>
                  {file("Link export", "first")}
                </>
              )}
              {n === 10 && field("Brand", a, A, "RankKV")}
              {(n === 8 || n === 10) && (
                <label>
                  {n === 8 ? "Draft" : "Saved AI answers"}
                  <textarea
                    required
                    value={body}
                    placeholder={
                      n === 8
                        ? "Paste or write your draft"
                        : "Paste answers with --- on its own line between them. Counts exact text matches only."
                    }
                    onChange={(e) => write(e.target.value)}
                  />
                </label>
              )}
              {n !== 8 && (
                <button className="primary">
                  {busy
                    ? "Analyzing…"
                    : n <= 2
                      ? "Analyze page"
                      : n <= 4
                        ? "Discover ideas"
                        : "Analyze"}
                  <ChevronRight size={17} />
                </button>
              )}
            </fieldset>
          </form>
        </section>
        <section aria-live="polite">
          {n === 8
            ? editor(a, b, c, body)
            : out || (
                <div className="blank">
                  <Icon />
                  <h3>
                    {busy
                      ? "Checking your data…"
                      : "Your results will appear here"}
                  </h3>
                  <p>
                    {n <= 2
                      ? "Use a public page address to begin."
                      : n <= 4
                        ? "Try a product, service or subject."
                        : "Your information is processed on this device."}
                  </p>
                </div>
              )}
        </section>
      </div>
    </main>
  );
}
function Extra({ n }: { n: number }) {
  const [result, set] = useState<any[]>([]),
    [msg, note] = useState(""),
    [busy, wait] = useState(false),
    [filter, search] = useState("");
  const [title, desc, Icon] = tools[n];
  async function analyze(d: FormData) {
    wait(true);
    set([]);
    note("");
    search("");
    try {
      if (n === 11) {
        const host = new URL(
          "https://" +
            String(d.get("domain"))
              .trim()
              .replace(/^https?:\/\//i, ""),
        ).hostname;
        const lang = String(d.get("edition"));
        const r = await fetch(
          "/api/links?" + new URLSearchParams({ q: host, lang }),
        );
        if (!r.ok)
          throw Error(
            "Wikipedia is unavailable or the domain is invalid. Try again later.",
          );
        const data = await r.json();
        set(data.rows);
        note(
          lang +
            ".wikipedia.org · " +
            host +
            " · " +
            (data.partial ? "Partial response. " : "") +
            (data.rows.length
              ? "Open source pages to verify link placement."
              : "No links found in this edition. Other sites may link to you."),
        );
      } else {
        const f = d.get("file") as File;
        if (n === 12) {
          const rows = await readFile(f);
          if (!rows[0].volume) throw Error("Choose a Keyword Planner export.");
          set(
            rows.map((r) => ({
              Keyword: r.term,
              "Avg. monthly searches": r.volume,
              ...r.months,
            })),
          );
          note(
            Object.keys(rows[0].months || {}).length
              ? "Monthly history from your export."
              : "Only averages are available in this export. Include historical metrics for individual months.",
          );
        } else {
          if (f.size > 30000000) throw Error("Choose a report under 30 MB.");
          const parsed = Papa.parse<Record<string, string>>(await f.text(), {
            header: true,
            skipEmptyLines: true,
          });
          if (
            ![
              "Country",
              "Date",
              "Query",
              "Position",
              "Impressions",
              "Clicks",
            ].every((k) => parsed.meta.fields?.includes(k))
          )
            throw Error("Choose the daily tracker CSV.");
          const rows = parsed.data
            .filter((r) => r.Query && Number(r.Position) > 0)
            .sort((a, b) => a.Date.localeCompare(b.Date));
          const prev = new Map<string, number>();
          set(
            rows
              .map((r) => {
                const key = JSON.stringify([r.Country, r.Query]),
                  old = prev.get(key);
                prev.set(key, +r.Position);
                return {
                  Date: r.Date,
                  Country: r.Country,
                  Query: r.Query,
                  Position: (+r.Position).toFixed(2),
                  Movement: old ? (old - Number(r.Position)).toFixed(2) : "—",
                  Clicks: r.Clicks,
                  Impressions: r.Impressions,
                };
              })
              .reverse(),
          );
          note(
            "Newest first. Positive movement means an improved average position since the previous observation in this country.",
          );
        }
      }
    } catch (e) {
      note(String(e));
    } finally {
      wait(false);
    }
  }
  return (
    <main className="studio">
      <a className="back" href="#tools">
        <ArrowLeft size={16} />
        All tools
      </a>
      <div className="board">
        <section>
          <Icon />
          <h2>{title}</h2>
          <p>{desc}</p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              analyze(new FormData(e.currentTarget));
            }}
          >
            <fieldset disabled={busy}>
              {n === 11 ? (
                <>
                  <label>
                    Domain
                    <input name="domain" required placeholder="rankkv.com" />
                  </label>
                  <label>
                    Wikipedia edition
                    <select
                      style={{
                        position: "static",
                        opacity: 1,
                        padding: 12,
                        marginTop: 8,
                        borderRadius: 10,
                        height: 45,
                      }}
                      name="edition"
                    >
                      {"en de fr es pt it nl ja ar zh hi pl"
                        .split(" ")
                        .map((code) => (
                          <option key={code} value={code}>
                            {new Intl.DisplayNames(["en"], {
                              type: "language",
                            }).of(code)}
                          </option>
                        ))}
                    </select>
                  </label>
                  <p>
                    Article links only. Up to 50 results per protocol and
                    hostname, including www for bare domains.
                  </p>
                </>
              ) : (
                <>
                  {n === 12 ? (
                    <p>
                      Download an English historical metrics CSV from{" "}
                      <a
                        target="_blank"
                        rel="noreferrer"
                        href="https://ads.google.com/home/tools/keyword-planner/"
                      >
                        Google Keyword Planner ↗
                      </a>
                      . Google may supply ranges. RankKV preserves those ranges.
                    </p>
                  ) : (
                    <details>
                      <summary>Set up daily tracking</summary>
                      <p>
                        Use a dedicated Google Sheet for one verified domain.
                        Open Extensions → Apps Script. Link a Google Cloud
                        project with Search Console API enabled. Paste the{" "}
                        <a href="/rankkv-tracker.txt" target="_blank">
                          tracker script ↗
                        </a>{" "}
                        and replace example.com with your domain.
                      </p>
                      <p>
                        In Project Settings show appsscript.json. Replace its
                        contents with the{" "}
                        <a href="/rankkv-manifest.txt" target="_blank">
                          manifest ↗
                        </a>
                        . Review the script and permissions. Run installRankKV
                        once and authorize access in Google. Remove the trigger
                        in Apps Script to stop.
                      </p>
                      <p>
                        The script reads Search Console and writes up to 1,000
                        query and country rows per day into your sheet, starting
                        three days behind. Download the RankKV tab as CSV to
                        review here.
                      </p>
                    </details>
                  )}
                  <label>
                    {n === 12 ? "Keyword Planner CSV" : "Daily tracker CSV"}
                    <input
                      type="file"
                      name="file"
                      required
                      accept=".csv,.tsv"
                    />
                  </label>
                  <p>Reports stay in your browser.</p>
                </>
              )}
              <button className="primary">
                {busy ? "Checking…" : n === 11 ? "Find links" : "View report"}
              </button>
            </fieldset>
          </form>
        </section>
        <section aria-live="polite">
          {!msg ? (
            <div className="blank">
              <Icon />
              <h3>{busy ? "Checking…" : "Your results will appear here"}</h3>
            </div>
          ) : (
            <>
              <p>{msg}</p>
              {!!result.length && (
                <>
                  <label>
                    Filter results
                    <input
                      type="search"
                      value={filter}
                      onChange={(e) => search(e.target.value)}
                      placeholder="Keyword, country or URL"
                    />
                  </label>
                  {n === 11 && (
                    <p>
                      <a
                        href={result[0].Source}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Open first source ↗
                      </a>
                    </p>
                  )}
                  {grid(
                    result.filter((row) =>
                      Object.values(row).some((x) =>
                        String(x).toLowerCase().includes(filter.toLowerCase()),
                      ),
                    ),
                  )}
                </>
              )}
            </>
          )}
        </section>
      </div>
    </main>
  );
}

