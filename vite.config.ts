import { auditPlugin } from "./audit.mjs";
import { defineConfig } from "vite";
import { api } from "./api.mjs";
function add(server: any) {
  auditPlugin(server);
  server.middlewares.use("/api", async (req, res) => {
    const r = await api(new URL(req.originalUrl, "http://localhost"));
    res.statusCode = r.status;
    res.setHeader("content-type", "application/json");
    res.end(await r.text());
  });
}
export default defineConfig({
  plugins: [
    { name: "keyword-data", configureServer: add, configurePreviewServer: add },
  ],
  build: {
    rollupOptions: {
      input: [
        "index.html",
        "guides.html",
        ...["amazon-seo", "long-tail", "tiktok-trends", "youtube-vseo"].map(
          (x) => "article-" + x + ".html",
        ),
      ],
    },
  },
});
