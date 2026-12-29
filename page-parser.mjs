import { load } from "cheerio/slim";
export function valid(url) {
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
export function parse(buf, url, robots) {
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
