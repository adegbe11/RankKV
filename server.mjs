import { createServer } from "node:http";
import { readFile, readdir } from "node:fs/promises";
import { extname } from "node:path";
import { api } from "./api.mjs";
import { auditPlugin } from "./audit.mjs";
let audit;
auditPlugin({
  middlewares: {
    use(_path, middleware) {
      audit = middleware;
    },
  },
});
const files = new Set(
  (await readdir("dist", { recursive: true })).map(
    (f) => "/" + f.replaceAll("\\", "/"),
  ),
);
const mime = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css",
  ".js": "text/javascript",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".svg": "image/svg+xml",
};
let active = 0;
createServer(async (req, res) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  if (!["GET", "HEAD"].includes(req.method)) {
    res.writeHead(405).end();
    return;
  }
  if (active >= 30) {
    res.writeHead(503).end();
    return;
  }
  active++;
  try {
    const u = new URL(req.url, "http://localhost");
    if (u.pathname === "/api/page") {
      req.originalUrl = req.url;
      return await audit(req, res);
    }
    if (u.pathname.startsWith("/api/")) {
      const r = await api(u);
      res
        .writeHead(r.status, Object.fromEntries(r.headers))
        .end(await r.text());
      return;
    }
    let path = u.pathname === "/" ? "/index.html" : u.pathname;
    if (files.has(path + ".html")) path += ".html";
    if (!files.has(path) || !mime[extname(path)]) {
      res.writeHead(404).end();
      return;
    }
    const body = await readFile("dist" + path);
    res
      .writeHead(200, {
        "Content-Type": mime[extname(path)],
        "Cache-Control": path.startsWith("/assets/")
          ? "public,max-age=31536000,immutable"
          : "no-cache",
      })
      .end(body);
  } catch {
    res.writeHead(500).end();
  } finally {
    active--;
  }
}).listen(Number(process.env.PORT || 4299), process.env.HOST || "127.0.0.1");
