import snapshots from "./snapshot.json";
import { api } from "./api.mjs";
import { parse, valid } from "./page-parser.mjs";
async function read(url, env, head = false, depth = 0) {
  valid(url);
  if (
    depth > 4 ||
    /\.(local|localhost|internal|invalid|test|arpa|lan|home)$/.test(
      url.hostname,
    )
  )
    throw Error();
  const own = ["www.rankkv.com", "rankkv.com", "rankkv.pages.dev"].includes(
    url.hostname,
  );
  const req = new Request(url.href, {
    redirect: "manual",
    method: head ? "HEAD" : "GET",
    signal: AbortSignal.timeout(6000),
    headers: { Accept: "text/html", "User-Agent": "RankKV/1.0 SEO page check" },
  });
  const res = own ? await env.ASSETS.fetch(req) : await fetch(req);
  if (
    [301, 302, 303, 307, 308].includes(res.status) &&
    res.headers.has("location")
  ) {
    await res.body?.cancel();
    return read(
      new URL(res.headers.get("location"), url),
      env,
      head,
      depth + 1,
    );
  }
  if (head) return { status: res.status };
  if (
    res.status !== 200 ||
    !res.headers.get("content-type")?.includes("text/html")
  )
    throw Error();
  const reader = res.body.getReader(),
    decoder = new TextDecoder();
  let size = 0,
    html = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > 2000000) {
      await reader.cancel();
      throw Error();
    }
    html += decoder.decode(value, { stream: true });
  }
  return parse(html + decoder.decode(), url, res.headers.get("x-robots-tag"));
}
export default {
  async fetch(request, env) {
    const u = new URL(request.url);
    if (u.hostname === "rankkv.com") {
      u.hostname = "www.rankkv.com";
      return Response.redirect(u.href, 301);
    }
    if (!u.pathname.startsWith("/api/")) return env.ASSETS.fetch(request);
    if (request.method !== "GET") return new Response(null, { status: 405 });
    if (u.pathname === "/api/trends") {
      const r = await api(u);
      const backup = snapshots[u.searchParams.get("geo") || "US"];
      return r.ok || !backup ? r : Response.json(backup);
    }
    if (u.pathname !== "/api/page") return api(u,env);
    try {
      const doc = await read(new URL(u.searchParams.get("url")), env);
      const check = u.searchParams.get("check");
      if (check && !doc.links.some((l) => l.url === check)) throw Error();
      return Response.json(
        check ? await read(new URL(check), env, true) : doc,
        { headers: { "Cache-Control": "no-store" } },
      );
    } catch {
      return Response.json({}, { status: 422 });
    }
  },
};

