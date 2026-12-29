# RankKV
Free keyword research. No subscription, account, model key or paid data API required.

## Run
Use Node 22+, npm ci, npm run dev. For production testing run npm run build followed by npm run preview -- --host 127.0.0.1 --port 4297. In another terminal run node test.mjs with Chrome installed. The test fetches real feeds and imports synthetic local reports. Screenshots are saved in the parent directory.

## Deployment
Run npm run build then npm start on Node 22+ (default localhost:4299). Use server.mjs for the complete toolkit. Page analysis uses Node DNS and HTTPS, pins validated public IPv4 addresses and checks redirects. The optional Worker configuration handles only trends and autocomplete, without page analysis. Apply per-client rate limits at the edge before public release. Run node studio-test.mjs with the Vite server on port 4298. Vite dev and preview have middleware. Bare static hosting cannot serve /api/ideas or /api/trends. wrangler.json proposes a separate unbound Worker, with public preview disabled. Validate the existing production bindings, rate limits, acceptable use of upstream data and hosting allowances before assigning any production routes. The separate current sitemap handler must be updated for the guide URLs on release.

## Sources and privacy
Google Trends RSS provides approximate traffic for individual trends, not monthly keyword volume. Google autocomplete provides English ideas for the selected market with four seed variations. These public feeds may change, rate-limit or omit markets. The server sends the query and selected country to Google. In-memory cache lasts five minutes for trends and thirty for suggestions. No synthetic fallback. Avoid confidential search terms.
Search Console query ZIP/CSV or Keyword Planner CSV data is processed in the browser. Bookmarking stores the selected row locally. Export produces a CSV for the filtered list. Different sources have different columns. No Google account linkage. The old AI and pricing components are unused.

## Research decisions
- https://help.ahrefs.com/en/articles/2138010-what-is-the-difference-between-traffic-potential-and-search-volume-in-keywords-explorer — separate demand from possible visits.
- https://www.semrush.com/kb/1434-how-is-personal-keyword-difficulty-calculated — a domain matters. Use its own positions instead of fabricating difficulty.
- https://docs.surferseo.com/en/articles/9182497-content-audit — prioritize existing queries with impressions and room to improve.
- https://developers.google.com/webmaster-tools/v1/searchanalytics/query — Search Console metrics.
- https://github.com/fiftyone/openseo — open-source platform reviewed for comparison. No source copied.
- https://dataforseo.com/pricing/keywords-data/google-ads — excluded paid lookups to keep this release free.


## Cloudflare Pages production
Run node snapshot.mjs and npm run build:pages. Direct-upload dist as a Pages advanced-mode project. edge.mjs handles API routes and static assets. If Trends is unavailable, the UI labels the last build snapshot with its timestamp. Refresh the snapshot on release. No Git integration or Vercel functions are needed for Pages.
## Automatic keyword metrics
RankKV checks /api/metrics for the submitted query and market. volumes.json is a filtered and reorganized subset of Cleanor Search Index, November 2026 snapshot, by Cleanor (https://github.com/cleanor-app/search-index), licensed CC BY 4.0 https://creativecommons.org/licenses/by/4.0/. Regenerate with node volume-data.mjs. Only single-key terms are matched. No advertiser competition value is used as organic difficulty.
Optional Cloudflare Pages secret MANGOOLS_TOKEN enables a KWFinder keyword-imports call per uncached search. Before enabling, verify authorization for public display, account limits and cost controls, and apply per-client abuse limits. Missing values remain unavailable. This integration has not been tested with a live token.
## RankKV intelligence
The market selector includes ISO countries and territories plus Kosovo. Monthly search histories are filtered by exact keyword and market from the attributed Cleanor snapshot. No cross-country substitution. The global difficulty estimate uses FreeSerp's independent index (https://freeserp.ai/web-search-api). It takes the median of available ratings (70%) and phrase-in-title share (30%) among up to ten unique hosts in the first 30 results. Minimum five hosts and three ratings. This descriptive heuristic is not calibrated to Google rankings. The score endpoint caches results for one hour. Searches send the keyword to FreeSerp. Run node intelligence-test.mjs https://www.rankkv.com/ to verify.
## Live volume and geographic competition (supersedes global scoring above)
After a visitor submits a public phrase, their browser requests an estimate from https://www.seodata.dev/llms.txt. Anonymous quota is 20 lookups per IP daily. No sign-in, paid API, key, or automatic upgrade. Results are accepted only for matching phrase, country and non-negative numeric volume. Session results expire after a day. On errors or missing coverage the UI uses an exact local snapshot if available. The related estimates use the same response. See https://www.seodata.dev/terms.
For competition the independent FreeSerp query includes the English market name. Up to ten distinct hosts from the first 50 results must show local evidence (country mention or country domain) and at least 70% phrase token overlap. This is a market proxy, not Google geolocated results. If the authority sample is inadequate the UI shows observed title targeting separately.
