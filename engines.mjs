export const engines = {
  google: "Google",
  youtube: "YouTube",
  apple: "App Store",
  amazon: "Amazon",
  shopping: "Shopping",
  wiki: "Wikipedia",
  tiktok: "TikTok",
  instagram: "Instagram",
  x: "X",
  pinterest: "Pinterest",
  reddit: "Reddit",
  bing: "Bing",
  naver: "Naver",
  etsy: "Etsy",
  ebay: "eBay",
  play: "Play Store",
  chatgpt: "ChatGPT",
  copilot: "Copilot",
  perplexity: "Perplexity",
  trends: "Google Trends",
};
export const stores = {
  US: ["ATVPDKIKX0DER", "com", "en_US"],
  GB: ["A1F83G8C2ARO7P", "co.uk", "en_GB"],
  CA: ["A2EUQ1WTGCTBG2", "ca", "en_CA"],
  IN: ["A21TJRUUN4KGV", "in", "en_IN"],
  AU: ["A39IBJ37TRP1C6", "com.au", "en_AU"],
  DE: ["A1PA6795UKMFR9", "de", "de_DE"],
  FR: ["A13V1IB3VIYZZH", "fr", "fr_FR"],
  IT: ["APJ6JRA9NG5V4", "it", "it_IT"],
  ES: ["A1RKKUPIHCS9HS", "es", "es_ES"],
  JP: ["A1VC38T7YXB528", "co.jp", "ja_JP"],
  BR: ["A2Q3Y263D00KWC", "com.br", "pt_BR"],
  MX: ["A1AM78C64UM0Y8", "com.mx", "es_MX"],
};
export const assisted = (p) =>
  !["google", "youtube", "amazon", "apple", "shopping", "wiki"].includes(p);
export const qualifier = (p) =>
  p === "x"
    ? "twitter"
    : p === "play"
      ? "google play"
      : engines[p].toLowerCase();
export const sourceFor = (p) =>
  assisted(p)
    ? engines[p] + " · Google suggestions"
    : engines[p] +
      (p === "wiki" || p === "apple" ? " titles" : " Autocomplete");
export const engineOf = (source) =>
  Object.keys(engines).find((p) => sourceFor(p) === source) || "google";
export function destination(p, term, geo) {
  const q = encodeURIComponent(term);
  switch (p) {
    case "tiktok":
      return "https://www.tiktok.com/search?q=" + q;
    case "instagram":
      return (
        "https://www.instagram.com/explore/tags/" +
        encodeURIComponent(term.replace(/[^\p{L}\p{N}_]/gu, "")) +
        "/"
      );
    case "x":
      return "https://x.com/search?q=" + q + "&src=typed_query";
    case "reddit":
      return "https://www.reddit.com/search/?q=" + q;
    case "pinterest":
      return "https://www.pinterest.com/search/pins/?q=" + q;
    case "bing":
      return "https://www.bing.com/search?q=" + q + "&cc=" + geo;
    case "naver":
      return "https://search.naver.com/search.naver?query=" + q;
    case "etsy":
      return "https://www.etsy.com/search?q=" + q;
    case "ebay":
      return "https://www.ebay.com/sch/i.html?_nkw=" + q;
    case "play":
      return (
        "https://play.google.com/store/search?c=apps&gl=" + geo + "&q=" + q
      );
    case "chatgpt":
      return "https://chatgpt.com/?q=" + q;
    case "copilot":
      return "https://copilot.microsoft.com/?q=" + q;
    case "perplexity":
      return "https://www.perplexity.ai/search?q=" + q;
    case "trends":
      return "https://trends.google.com/trends/explore?geo=" + geo + "&q=" + q;
    case "youtube":
      return "https://www.youtube.com/results?search_query=" + q + "&gl=" + geo;
    case "apple":
      return (
        "https://apps.apple.com/" + geo.toLowerCase() + "/search?term=" + q
      );
    case "amazon":
      return "https://www.amazon." + stores[geo][1] + "/s?k=" + q;
    case "wiki":
      return "https://en.wikipedia.org/wiki/Special:Search?search=" + q;
    default:
      return (
        "https://www.google.com/search?q=" +
        q +
        "&gl=" +
        geo +
        (p === "shopping" ? "&tbm=shop" : "")
      );
  }
}
export async function suggestions(p, q, geo, read) {
  let url;
  if (p === "amazon") {
    const [mid, , lop] = stores[geo];
    url =
      "https://completion.amazon.com/api/2017/suggestions?" +
      new URLSearchParams({
        prefix: q,
        limit: "10",
        mid,
        lop,
        alias: "aps",
        "client-info": "RankKV",
      });
  } else if (p === "apple")
    url =
      "https://itunes.apple.com/search?" +
      new URLSearchParams({
        term: q,
        country: geo,
        entity: "software",
        limit: "20",
      });
  else if (p === "wiki")
    url =
      "https://en.wikipedia.org/w/api.php?" +
      new URLSearchParams({
        action: "opensearch",
        search: q,
        format: "json",
        limit: "20",
      });
  else
    url =
      "https://suggestqueries.google.com/complete/search?" +
      new URLSearchParams({
        client: "firefox",
        q,
        hl: "en",
        gl: geo.toLowerCase(),
        ...(p === "youtube"
          ? { ds: "yt" }
          : p === "shopping"
            ? { ds: "sh" }
            : {}),
      });
  const result = JSON.parse(await read(url, 1800));
  const terms =
    p === "apple"
      ? result.results?.map((x) => x.trackName)
      : p === "amazon"
        ? result.suggestions
            ?.filter((s) => s.type === "KEYWORD")
            .map((s) => s.value)
        : result[1];
  if (!Array.isArray(terms)) throw Error();
  return terms.filter(
    (x) =>
      typeof x === "string" && x.trim() && x.length <= 100 && !x.includes("�"),
  );
}
