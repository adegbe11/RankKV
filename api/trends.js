import { api } from "../api.mjs";
export default async function serve(req, res) {
  const u = new URL(req.url, "https://www.rankkv.com");
  u.pathname = "/api/trends";
  const r = await api(u);
  res.statusCode = r.status;
  res.setHeader("content-type", "application/json");
  res.setHeader("cache-control", r.headers.get("cache-control"));
  res.end(await r.text());
}
