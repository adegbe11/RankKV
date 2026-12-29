import { lookup } from "node:dns/promises";
import { get } from "node:https";
import ip from "ipaddr.js";
import { load } from "cheerio";
const cache = new Map();
function valid(url) {
  if (
    url.protocol !== "https:" ||
    url.port ||
    url.username ||
    url.password ||
    !/^([a-z0-9-]+\.)+[a-z]{2,63}$/.test(url.hostname) ||
    url.href.length > 1500
  )
    throw Error("Use a public HTTPS page.");
  url.hash = "";
  return url;
}
async function request(url, head = false, redirect = 0) {
  valid(url);
  if (redirect > 4) throw Error("Too many redirects.");
  const key = (head ? "H" : "G") + url.href,
    old = cache.get(key);
  if (old?.until > Date.now()) return old.result;
  const { address } = await lookup(url.hostname, { family: 4 });
  if (ip.parse(address).range() !== "unicast" || address === "168.63.129.16")
    throw Error("Only public addresses are supported.");
  const result = await new Promise((resolve, reject) => {
    const req = get(
      url,
      {
        method: head ? "HEAD" : "GET",
        agent: false,
        family: 4,
        lookup: (_h, _o, cb) => cb(null, address, 4),
        signal: AbortSignal.timeout(6000),
        headers: {
          "User-Agent": "RankKV/1.0 SEO page check",
          Accept: "text/html",
        },
      },
      (res) => {
        const status = res.statusCode,
          loc = res.headers.location;
        if ([301, 302, 303, 307, 308].includes(status) && loc) {
          res.destroy();
          try {
            resolve(request(new URL(loc, url), head, redirect + 1));
          } catch (e) {
            reject(e);
          }
          return;
        }
        if (head) {
          res.destroy();
          resolve({ status });
          return;
        }
        if (
          status !== 200 ||
          !res.headers["content-type"]?.includes("text/html")
        ) {
          res.destroy();
          reject(Error("Expected HTML. HTTP " + status));
          return;
        }
        let size = 0;
        const chunks = [];
        res.on("data", (chunk) => {
          size += chunk.length;
          if (size > 2000000) {
            res.destroy();
            reject(Error("Page exceeds 2 MB."));
          } else chunks.push(chunk);
        });
        res.on("error", reject);
        res.on("end", () => {
          try {
            resolve(
              parse(Buffer.concat(chunks), url, res.headers["x-robots-tag"]),
            );
          } catch (e) {
            reject(e);
          }
        });
      },
    );
    req.on("error", reject);
  });
  if (cache.size >= 100) cache.delete(cache.keys().next().value);
  cache.set(key, { result, until: Date.now() + 300000 });
  return result;
}
function parse(buf, url, robots) {
  const $ = load(buf.toString("utf8"));
  $(
    'script:not([type="application/ld+json"]),style,template,noscript,svg',
  ).remove();
  const links = new Map();
  $("a[href]").each((_, e) => {
    try {
      const u = new URL($(e).attr("href"), url);
      u.hash = "";
      if (
        !["https:", "http:"].includes(u.protocol) ||
        u.username ||
        u.password ||
        links.size >= 300 ||
        u.href.length > 1000
      )
        return;
      links.set(u.href, {
        url: u.href,
        text: $(e).text().trim().slice(0, 100),
        internal: u.hostname === url.hostname,
      });
    } catch {}
  });
  const headings = $("h1,h2,h3")
    .toArray()
    .map((e) => $(e).text().trim().slice(0, 180))
    .filter(Boolean);
  $("script").remove();
  const words =
    $("body")
      .text()
      .toLowerCase()
      .match(/[\p{L}\p{N}]+/gu) || [];
  return {
    url: url.href,
    title: $("title").first().text().trim().slice(0, 500),
    description:
      $('meta[name="description" i]').attr("content")?.slice(0, 700) || "",
    canonical: $('link[rel="canonical" i]').attr("href") || "",
    robots: [
      robots,
      $('meta[name="robots" i]').attr("content"),
      $('meta[name="googlebot" i]').attr("content"),
    ]
      .filter(Boolean)
      .join(", "),
    h1: $("h1").length,
    headings: headings.slice(0, 40),
    images: $("img").length,
    missing: $("img:not([alt])").length,
    words: words.length,
    links: [...links.values()],
  };
}
let active = 0;
export function auditPlugin(server) {
  server.middlewares.use("/api/page", async (req, res) => {
    res.setHeader("content-type", "application/json");
    res.setHeader("cache-control", "no-store");
    if (active >= 5) {
      res.statusCode = 429;
      res.end("{}");
      return;
    }
    active++;
    try {
      const p = new URL(req.originalUrl, "http://localhost").searchParams;
      const page = await request(new URL(p.get("url")));
      if (p.has("check")) {
        const link = page.links.find((l) => l.url === p.get("check"));
        if (!link || !link.url.startsWith("https:")) throw Error();
        res.end(JSON.stringify(await request(new URL(link.url), true)));
      } else res.end(JSON.stringify(page));
    } catch {
      res.statusCode = 422;
      res.end("{}");
    } finally {
      active--;
    }
  });
}
