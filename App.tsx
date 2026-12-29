import { assisted, qualifier } from "./engines.mjs";
import {
  Music2,
  Camera,
  AtSign,
  Pin,
  MessagesSquare,
  Globe,
  ShoppingBasket,
  Store,
  MessageCircle,
  SearchCheck,
  ChartSpline,
  LayoutGrid,
  Bot,
  Compass,
} from "lucide-react";
const groups: { [k: string]: Engine[] } = {
  Social: ["tiktok", "instagram", "x", "pinterest", "reddit"],
  Search: ["google", "youtube", "bing", "naver", "trends", "wiki"],
  "Shopping & apps": ["amazon", "shopping", "etsy", "ebay", "apple", "play"],
  "AI assistants": ["chatgpt", "copilot", "perplexity"],
};
const extras = {
  tiktok: Music2,
  instagram: Camera,
  x: AtSign,
  pinterest: Pin,
  reddit: MessagesSquare,
  bing: SearchCheck,
  naver: Globe,
  etsy: Store,
  ebay: ShoppingBasket,
  play: Play,
  chatgpt: MessageCircle,
  copilot: Bot,
  perplexity: Compass,
  trends: ChartSpline,
};
function sourceLink(p: Engine) {
  return p === "instagram"
    ? "Open hashtag"
    : ["chatgpt", "copilot", "perplexity"].includes(p)
      ? "Ask " + engines[p]
      : "Open " + engines[p];
}
import {
  engines,
  stores,
  engineOf,
  destination,
  sourceFor,
} from "./engines.mjs";
import {
  ShoppingBag,
  ShoppingCart,
  BookOpen,
  Play,
  AppWindow,
} from "lucide-react";
import Overview from "./Overview";
import { Studio } from "./Studio";
import React, { useEffect, useRef, useState } from "react";
import {
  Search,
  Bookmark,
  ArrowUpRight,
  ArrowDownUp,
  ChevronDown,
  ChevronRight,
  Download,
  Upload,
  TrendingUp,
  Globe2,
  X,
  ArrowLeft,
  ChartNoAxesCombined,
  FileUp,
  SlidersHorizontal,
} from "lucide-react";
import Papa from "papaparse";
import { Row, readFile, trends, intent, number, advise } from "./research";
import "@fontsource-variable/inter";
import "./style.css";

import { markets } from "./markets.mjs";
const trendCountries =
  "US NG GB CA IN AU BR DE FR ZA JP AE AR AT BE BG CH CL CO CZ DK EG ES FI GR HK HU ID IE IL IT KE KR MX MY NL NO NZ PE PH PK PL PT RO SA SE SG TH TR TW UA VN".split(
    " ",
  );
const names = new Intl.DisplayNames(["en"], { type: "region" });
const countries = [...markets].sort((a, b) =>
  names.of(a)!.localeCompare(names.of(b)!),
);
const id = (r: Row) => r.term.toLowerCase() + "-" + r.geo + "-" + r.source;
const G = () => (
  <svg width="20" height="20" viewBox="0 0 24 24">
    <path
      fill="#4285f4"
      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5 5 0 0 1-2.2 3.32v2.76h3.57c2.09-1.92 3.27-4.75 3.27-8.09"
    />
    <path
      fill="#34a853"
      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.76A6.6 6.6 0 0 1 5.52 14H1.84v2.84A11 11 0 0 0 12 23"
    />
    <path
      fill="#fbbc05"
      d="M5.52 14a6.8 6.8 0 0 1 0-4V7.16H1.84a11 11 0 0 0 0 9.68z"
    />
    <path
      fill="#ea4335"
      d="M12 5.38c1.62 0 3.07.56 4.21 1.65l3.15-3.15A10.6 10.6 0 0 0 12 1 11 11 0 0 0 1.84 7.16L5.52 10A6.8 6.8 0 0 1 12 5.38"
    />
  </svg>
);
function Landscape() {
  return (
    <svg
      className="art"
      viewBox="0 0 1500 500"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="wave">
          <stop stopColor="#15e6ce" />
          <stop offset=".29" stopColor="#0095aa" stopOpacity=".28" />
          <stop offset=".5" stopColor="#0d938c" stopOpacity=".11" />
          <stop offset=".72" stopColor="#11bbb6" stopOpacity=".33" />
          <stop offset="1" stopColor="#62facc" />
        </linearGradient>
      </defs>
      {Array.from({ length: 72 }, (_, i) => {
        let a = i / 71;
        return (
          <path
            key={i}
            fill="none"
            stroke="url(#wave)"
            strokeOpacity={0.72 - 0.42 * a}
            strokeWidth=".85"
            d={`M-20 ${200 + 320 * a} C 170 ${230 + 410 * a}, 245 ${590 - 320 * a}, 580 ${457 + 90 * a} S 910 ${492 - 120 * a}, 1100 ${410 + 90 * a} S 1370 ${150 + 530 * a}, 1520 ${181 + 230 * a}`}
          />
        );
      })}
      {Array.from({ length: 110 }, (_, i) => (
        <circle
          key={i}
          cx={(i * 769.23) % 1500}
          cy={95 + ((i * i * 17.98) % 400)}
          r={(i % 3) * 0.45 + 0.45}
          fill="#60ffda"
          opacity={(i % 5) * 0.11}
        />
      ))}
    </svg>
  );
}
function Modal({
  close,
  children,
}: {
  close: () => void;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <section>
        <button className="close" aria-label="Close" onClick={close}>
          <X />
        </button>
        {children}
      </section>
    </dialog>
  );
}
function load(): Row[] {
  try {
    return JSON.parse(localStorage.rankkv || "[]");
  } catch {
    return [];
  }
}
type Engine = keyof typeof engines;
function Brand({ p }: { p: Engine }) {
  if (p === "google") return <G />;
  if (p === "youtube")
    return (
      <span className="ytmark">
        <Play size={11} fill="white" color="white" />
      </span>
    );
  if (p === "apple") return <AppWindow size={18} color="#60aafa" />;
  if (p === "amazon") return <ShoppingCart size={18} color="#f0a239" />;
  if (p === "shopping") return <ShoppingBag size={18} color="#499af5" />;
  if (p === "wiki") return <BookOpen size={18} />;
  const Icon = extras[p];
  return <Icon size={17} />;
}
export default function App() {
  const [platform, choose] = useState<Engine>("google");
  const [picker, pick] = useState(false);
  const visibleEngines: Engine[] = [
    "google",
    "youtube",
    "tiktok",
    "instagram",
    ["google", "youtube", "tiktok", "instagram"].includes(platform)
      ? "amazon"
      : platform,
  ];
  const [amazon, store] = useState("US");
  const [hash, setHash] = useState(location.hash);
  useEffect(() => {
    const change = () => {
      setHash(location.hash);
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);
  const studio = /^#tool(s|-[0-9]+)$/.test(hash);

  const [geo, country] = useState("US"),
    [query, type] = useState(""),
    [mode, set] = useState("trends"),
    [seed, search] = useState(""),
    [saved, save] = useState(load),
    [rows, data] = useState<Row[]>([]),
    [detail, show] = useState<Row>(),
    [upload, open] = useState(false),
    [error, fail] = useState(""),
    [notice, note] = useState(""),
    [busy, wait] = useState(true),
    [filter, filterBy] = useState(""),
    [sort, order] = useState(""),
    [limit, more] = useState(10),
    [tick, retry] = useState(0),
    [imports, remember] = useState<Row[]>([]),
    [fileName, file] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const home = mode === "trends",
    ideas = mode === "ideas",
    list = mode === "saved",
    report = mode === "report",
    gsc = report && imports[0]?.position != null;
  const market = platform === "amazon" ? amazon : geo;
  function chooseEngine(p: Engine) {
    pick(false);
    if (platform === p) return;
    if (p === "amazon" && stores[geo]) store(geo);
    choose(p);
    if (ideas) run(query.trim() || seed);
    else input.current?.focus();
  }
  function go(m: string, q = "") {
    if (location.hash) {
      history.pushState(null, "", location.pathname);
      setHash("");
    }
    data([]);
    wait(m === "ideas" || m === "trends");
    set(m);
    search(q);
    filterBy("");
    order("");
    more(10);
    note("");
    show(undefined);
    retry((v) => v + 1);
    window.scrollTo(0, 0);
  }
  function run(q: string) {
    q = q.trim();
    if (!q) {
      input.current?.focus();
      return;
    }
    type(q);
    go("ideas", q);
  }
  function start() {
    choose("google");
    type("");
    go("trends");
  }
  function toggle(r: Row) {
    const next = saved.some((x) => id(x) === id(r))
      ? saved.filter((x) => id(x) !== id(r))
      : [r, ...saved];
    try {
      localStorage.rankkv = JSON.stringify(next);
      save(next);
    } catch {
      alert("Storage unavailable. Export your keywords to keep a copy.");
    }
  }
  useEffect(() => {
    if (home && !trendCountries.includes(geo)) {
      data([]);
      wait(false);
      note(
        "Trending searches are unavailable in this market. Enter a keyword above to research it.",
      );
      return;
    }
    if (list || report) {
      wait(false);
      return;
    }
    const ac = new AbortController();
    wait(true);
    data([]);
    note("");
    fetch(
      "/api/" +
        mode +
        "?" +
        new URLSearchParams({
          geo: home ? geo : market,
          q: seed,
          ...(ideas ? { platform } : {}),
        }),
      {
        signal: ac.signal,
      },
    )
      .then((r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then((d) => {
        if (ac.signal.aborted) return;
        if (ideas && platform !== "google" && d.platform !== platform)
          throw Error();
        const items = home
          ? trends(d.xml, geo)
          : d.terms.map((term: string) => ({
              term,
              geo: platform === "wiki" ? undefined : market,
              source: sourceFor(platform),
            }));
        if (home)
          items.sort((a: Row, b: Row) => number(b.traffic) - number(a.traffic));
        data(items);
        if (d.snapshot)
          note(
            "Live feed unavailable. Google Trends snapshot from " +
              new Date(d.snapshot).toLocaleString() +
              ".",
          );
        if (d.partial)
          note(
            "Some suggestion requests were unavailable. Showing the responses received.",
          );
        if (!items.length) note("No results returned. Try a broader phrase.");
      })
      .catch(() => {
        if (!ac.signal.aborted)
          note(
            (home ? "Google Trends" : engines[platform]) +
              " is unavailable right now. Please try again.",
          );
      })
      .finally(() => {
        if (!ac.signal.aborted) wait(false);
      });
    return () => ac.abort();
  }, [mode, seed, geo, tick, platform, market]);
  const source = list ? saved : report ? imports : rows;
  const visible = source.filter(
    (r) =>
      !filter ||
      (gsc ? r.position! > 3 && r.position! <= 20 : intent(r.term) === filter),
  );
  const score = (r: Row) =>
    sort === "position"
      ? -r.position!
      : sort === "clicks"
        ? r.clicks!
        : home
          ? number(r.traffic)
          : gsc
            ? r.impressions!
            : number(r.volume) || 0;
  if (sort === "az") visible.sort((a, b) => a.term.localeCompare(b.term));
  else if (sort || report) visible.sort((a, b) => score(b) - score(a));
  function download() {
    const url = URL.createObjectURL(
      new Blob(
        [
          "\ufeff",
          Papa.unparse(visible, {
            columns: [
              "term",
              "source",
              "geo",
              "traffic",
              "date",
              "clicks",
              "impressions",
              "position",
              "volume",
              "competition",
            ],
            escapeFormulae: true,
          }),
        ],
        { type: "text/csv" },
      ),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "rankkv-" + mode + ".csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
  const imp = () => {
    fail("");
    open(true);
  };
  const select = (
    <label className="region">
      <Globe2 size={17} />
      <span className="marketName">{names.of(market)}</span>
      <ChevronDown size={15} />
      <select
        aria-label="Country"
        value={market}
        onChange={(e) => {
          if (platform === "amazon") {
            store(e.target.value);
            if (ideas) go("ideas", seed);
            return;
          }
          country(e.target.value);
          go(ideas ? "ideas" : "trends", seed);
        }}
      >
        {(platform === "amazon" ? Object.keys(stores) : countries).map((c) => (
          <option key={c} value={c}>
            {names.of(c)}
          </option>
        ))}
      </select>
    </label>
  );
  return (
    <>
      <header className={home && !studio ? "hero" : ""}>
        {home && !studio && <Landscape />}
        <nav>
          <button className="logo" onClick={start}>
            <img src="/mark.svg" alt="" />
            RankKV
          </button>
          <button
            className={"nav " + (!studio && (home || ideas) ? "active" : "")}
            onClick={start}
          >
            Keyword Explorer
          </button>

          <a className="toolnav" href="#tools">
            Tools <ChevronDown size={14} />
          </a>
          <a className="nav" href="/guides.html">
            Guides
          </a>
          <button className="saved" onClick={() => go("saved")}>
            <Bookmark size={17} />
            Saved{saved.length ? " · " + saved.length : ""}
          </button>
          <button
            className="import"
            onClick={() => (imports.length ? go("report") : imp())}
          >
            <ChartNoAxesCombined size={16} /> Reports
          </button>
        </nav>
        {!studio && (
          <div className="intro">
            {home && (
              <>
                <h1>
                  Find keywords that <em>rank.</em>
                </h1>
                <p>Explore search ideas across platforms.</p>
              </>
            )}
            <div
              className="platforms"
              role="group"
              aria-label="Search platform"
            >
              {visibleEngines.map((p) => (
                <button
                  key={p}
                  aria-pressed={p === platform}
                  onClick={() => chooseEngine(p)}
                >
                  <Brand p={p} />
                  {engines[p]}
                </button>
              ))}
              <button onClick={() => pick(true)} aria-haspopup="dialog">
                <LayoutGrid size={16} />
                All platforms
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                run(query);
              }}
            >
              <span className="currentBrand">
                <Brand p={platform} />
              </span>
              <input
                ref={input}
                aria-label="Keyword"
                placeholder={
                  platform === "apple"
                    ? "Find app titles"
                    : platform === "wiki"
                      ? "Find article titles"
                      : "Search " + engines[platform] + " keywords"
                }
                required
                maxLength={100}
                value={query}
                onChange={(e) => type(e.target.value)}
              />
              {platform === "wiki" ? (
                <span className="langOnly">English titles</span>
              ) : (
                select
              )}
              <button className="primary">
                <Search size={19} />
                Search
              </button>
            </form>
            {assisted(platform) && (
              <p className="scope">
                Google suggestions for {engines[platform]} topics ·{" "}
                {names.of(geo)}
              </p>
            )}
            {platform === "amazon" && (
              <p className="scope">
                Amazon marketplace · {names.of(market)}. Choose any supported
                store.
              </p>
            )}
          </div>
        )}
      </header>
      {studio ? (
        <Studio key={hash} n={Number(hash.split("-")[1] ?? -1)} geo={geo} />
      ) : (
        <>
          <main>
            {!home && (
              <button className="back" onClick={start}>
                <ArrowLeft size={16} />
                Back to trends
              </button>
            )}
            {ideas && platform !== "google" && (
              <section className="surface">
                <div>
                  <small>{engines[platform]}</small>
                  <h2>{seed}</h2>
                  <p>
                    Native monthly volume and difficulty are unavailable.{" "}
                    <button
                      className="webcompare"
                      onClick={() => chooseEngine("google")}
                    >
                      Check Google web estimates ↗
                    </button>
                  </p>
                </div>
                <a
                  className="primary"
                  href={destination(platform, seed, market)}
                  target="_blank"
                  rel="noreferrer"
                >
                  {sourceLink(platform)} <ArrowUpRight size={17} />
                </a>
              </section>
            )}
            {ideas && platform === "google" && (
              <Overview
                change={country}
                explore={run}
                key={geo + seed}
                term={seed}
                geo={geo}
              />
            )}
            <div className="heading">
              <div>
                <h2>
                  {home ? (
                    <>
                      <TrendingUp className="rise" />
                      {notice ? "Search trends" : "Trending now"}{" "}
                      <small>
                        <i />
                        Google Trends
                      </small>
                    </>
                  ) : ideas ? (
                    engines[platform] +
                    (platform === "wiki" || platform === "apple"
                      ? " titles"
                      : " keyword ideas")
                  ) : list ? (
                    "Saved keywords"
                  ) : gsc ? (
                    "Search performance"
                  ) : (
                    "Keyword Planner"
                  )}
                </h2>
                <p>
                  {home
                    ? "Searches in " +
                      names.of(geo) +
                      " · Approximate traffic, not monthly volume"
                    : ideas
                      ? assisted(platform)
                        ? "Google Autocomplete · " +
                          names.of(geo) +
                          " · Phrases mentioning “" +
                          qualifier(platform) +
                          "”"
                        : platform === "wiki"
                          ? "English Wikipedia · Matching article titles"
                          : platform === "apple"
                            ? "Matching apps · " + names.of(market)
                            : (platform === "amazon"
                                ? "Amazon marketplace"
                                : platform === "shopping"
                                  ? "Google Shopping"
                                  : "Autocomplete") +
                              " · " +
                              names.of(market) +
                              " · Intent is estimated."
                      : list
                        ? "Stored in this browser on this device."
                        : fileName +
                          " · " +
                          imports.length.toLocaleString() +
                          " keywords"}
                </p>
              </div>
              <div className="tools">
                {home ? null : report && !gsc ? (
                  <button onClick={imp}>
                    <FileUp />
                    Import
                  </button>
                ) : (
                  <label>
                    <SlidersHorizontal />
                    {filter || "All keywords"}
                    <ChevronDown />
                    <select
                      aria-label="Filter results"
                      value={filter}
                      onChange={(e) => filterBy(e.target.value)}
                    >
                      <option value="">All keywords</option>
                      {(gsc
                        ? ["Positions 4–20"]
                        : [
                            "Question",
                            "Comparison",
                            "Local",
                            "Purchase",
                            "General",
                          ]
                      ).map((t) => (
                        <option key={t}>{t}</option>
                      ))}
                    </select>
                  </label>
                )}
                <label title="Sort keywords">
                  <ArrowDownUp />
                  {sort === "az" ? "A–Z" : sort || "Sort"}
                  <select
                    aria-label="Sort keywords"
                    value={sort}
                    onChange={(e) => order(e.target.value)}
                  >
                    <option value="">
                      {home
                        ? "Traffic"
                        : report
                          ? gsc
                            ? "Impressions"
                            : "Volume"
                          : "Original order"}
                    </option>
                    <option value="az">A–Z</option>
                    {gsc && (
                      <>
                        <option value="position">Position</option>
                        <option value="clicks">Clicks</option>
                      </>
                    )}
                  </select>
                </label>
                <button
                  title="Export CSV"
                  aria-label="Export CSV"
                  disabled={!visible.length}
                  onClick={download}
                >
                  <Download />
                  <span>Export</span>
                </button>
              </div>
            </div>
            {report && (
              <div className="tip">
                <ChartNoAxesCombined />
                {gsc
                  ? "Start with positions 4–20. Look for high impressions and few clicks, then open a query to plan an update."
                  : "Monthly searches are Google Ads estimates. Competition refers to advertisers."}
                <button onClick={imp}>Replace file</button>
              </div>
            )}
            {notice && (
              <p role="status">
                {notice} <button onClick={() => go(mode, seed)}>Retry</button>
              </p>
            )}
            <div className="table">
              <div className="row labels">
                <span>#</span>
                <span>Keyword</span>
                <span>
                  {home
                    ? "Search traffic"
                    : gsc
                      ? "Impressions"
                      : report
                        ? "Monthly searches"
                        : list
                          ? "Source"
                          : "Intent"}
                </span>
                <span className="extra">
                  {home
                    ? "Published"
                    : gsc
                      ? "Clicks"
                      : report
                        ? "Ad competition"
                        : "Market"}
                </span>
                {gsc && <span>Position</span>}
                <span />
              </div>
              {busy ? (
                <div className="empty" role="status">
                  Loading {home ? "Google Trends" : engines[platform]}…
                </div>
              ) : !visible.length ? (
                <div className="empty">
                  {list && !saved.length
                    ? "Bookmark a keyword to keep it here."
                    : "No matching keywords."}
                  <button onClick={filter ? () => filterBy("") : start}>
                    {filter ? "Clear filter" : "Explore keywords"}
                  </button>
                </div>
              ) : (
                visible.slice(0, limit).map((r, i) => {
                  const pinned = saved.some((x) => id(x) === id(r)),
                    value = number(r.traffic);
                  return (
                    <div key={id(r) + i} className="row">
                      <span className="index">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <button className="term" onClick={() => show(r)}>
                        {r.term}
                      </button>
                      <span className="metric">
                        {home ? (
                          <>
                            {r.traffic || "—"}
                            <b
                              style={{
                                width:
                                  Math.max(
                                    3,
                                    Math.round(
                                      76 *
                                        Math.sqrt(
                                          value / number(rows[0]?.traffic),
                                        ),
                                    ),
                                  ) + "px",
                              }}
                            />
                          </>
                        ) : gsc ? (
                          r.impressions?.toLocaleString()
                        ) : report ? (
                          r.volume
                        ) : list ? (
                          r.source
                        ) : (
                          intent(r.term)
                        )}
                      </span>
                      <span className="extra">
                        {home
                          ? new Date(r.date!).toLocaleString("en", {
                              month: "short",
                              day: "numeric",
                              hour: "numeric",
                              minute: "2-digit",
                            })
                          : gsc
                            ? r.clicks?.toLocaleString()
                            : report
                              ? r.competition || "—"
                              : r.source === "Wikipedia titles"
                                ? "English"
                                : r.geo
                                  ? names.of(r.geo)
                                  : "Imported"}
                      </span>
                      {gsc && <span>{r.position}</span>}
                      <span className="actions">
                        <button
                          aria-label={(pinned ? "Remove " : "Save ") + r.term}
                          onClick={() => toggle(r)}
                        >
                          <Bookmark fill={pinned ? "#0c9676" : "none"} />
                        </button>
                        <button
                          aria-label={"Details for " + r.term}
                          onClick={() => show(r)}
                        >
                          <ChevronRight />
                        </button>
                      </span>
                    </div>
                  );
                })
              )}
            </div>
            {limit < visible.length && (
              <button className="more" onClick={() => more(limit + 50)}>
                Show more
                <ChevronDown />
              </button>
            )}
            <footer>
              RankKV <a href="/guides.html">SEO guides</a>
              <a
                href="https://trends.google.com/trending"
                target="_blank"
                rel="noreferrer"
              >
                Google Trends ↗
              </a>
            </footer>
          </main>
        </>
      )}
      {picker && (
        <Modal close={() => pick(false)}>
          <div className="pick">
            <h2>Choose a platform</h2>
            <p>See where each platform’s ideas come from.</p>
            {Object.entries(groups).map(([label, ids]) => (
              <div key={label}>
                <h3>{label}</h3>
                <div className="pickGrid">
                  {ids.map((id) => (
                    <button
                      key={id}
                      aria-pressed={platform === id}
                      onClick={() => chooseEngine(id)}
                    >
                      <Brand p={id} />
                      <span>
                        {engines[id]}
                        <em>
                          {assisted(id)
                            ? "Google ideas"
                            : ["apple", "wiki"].includes(id)
                              ? "Titles"
                              : "Autocomplete"}
                        </em>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Modal>
      )}
      {upload && (
        <Modal close={() => open(false)}>
          <FileUp />
          <h2>Import keyword data</h2>
          <p>
            Choose an English export. Files are processed in this browser. Only
            bookmarked rows are saved on this device.
          </p>
          <a
            href="https://search.google.com/search-console/performance/search-analytics"
            target="_blank"
            rel="noreferrer"
          >
            Google Search Console ↗
          </a>
          <p>
            Open Performance → Search results → Export → CSV. Select the ZIP or
            Queries.csv.
          </p>
          <a
            href="https://ads.google.com/home/tools/keyword-planner/"
            target="_blank"
            rel="noreferrer"
          >
            Google Keyword Planner ↗
          </a>
          <p>Download keyword ideas as CSV with average monthly searches.</p>
          <input
            aria-label="Upload report"
            type="file"
            accept=".csv,.zip,.tsv"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              e.target.value = "";
              try {
                remember(await readFile(f));
                file(f.name);
                open(false);
                go("report");
              } catch (err) {
                fail(String(err));
              }
            }}
          />
          {error && <p role="alert">{error}</p>}
        </Modal>
      )}
      {detail && (
        <Modal close={() => show(undefined)}>
          <small>
            {detail.source} {detail.geo && " · " + names.of(detail.geo)}
          </small>
          <h2>{detail.term}</h2>
          <p>
            {detail.traffic
              ? "Approximate trend traffic: " +
                detail.traffic +
                " · " +
                new Date(detail.date!).toLocaleString()
              : detail.position
                ? "Average position " +
                  detail.position +
                  " · " +
                  detail.clicks +
                  " clicks · " +
                  detail.impressions +
                  " impressions · " +
                  (
                    (100 * detail.clicks!) /
                    Math.max(detail.impressions!, 1)
                  ).toFixed(2) +
                  "% CTR"
                : detail.volume
                  ? "Average monthly searches: " + detail.volume
                  : detail.source +
                    " · Explore related searches on this platform."}
          </p>
          <strong>What to do next</strong>
          <p>{advise(detail)}</p>
          <div className="links">
            <a
              target="_blank"
              rel="noreferrer"
              href={destination(
                engineOf(detail.source),
                detail.term,
                detail.geo || geo,
              )}
            >
              {sourceLink(engineOf(detail.source) as Engine)} ↗
            </a>
            <a
              target="_blank"
              rel="noreferrer"
              href={
                "https://trends.google.com/trends/explore?geo=" +
                (detail.geo || geo) +
                "&q=" +
                encodeURIComponent(detail.term)
              }
            >
              Google Trends ↗
            </a>
          </div>
          <button
            className="primary"
            onClick={() => {
              const next = engineOf(detail.source) as Engine;
              choose(next);
              if (next === "amazon") store(detail.geo || "US");
              else country(detail.geo || geo);
              run(detail.term);
            }}
          >
            Explore related keywords <ArrowUpRight />
          </button>
        </Modal>
      )}
    </>
  );
}
