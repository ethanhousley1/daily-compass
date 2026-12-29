import http from "node:http";
import { readFile, stat } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { openStore } from "./store.mjs";
import { loadJobHunt, openJobHuntFile } from "./jobhunt.mjs";
const root = fileURLToPath(new URL("..", import.meta.url));
const port = Number(process.env.PORT || 4317);
const host = process.env.HOST || "127.0.0.1";
const store = openStore(
  resolve(
    process.env.COMPASS_DATA_DIR || resolve(root, "data"),
    "compass.sqlite",
  ),
);
const jobHuntDir = resolve(
  process.env.JOB_HUNT_DIR || resolve(root, "../job-hunt"),
);
const dev = process.argv.includes("--dev");
const vite = dev
  ? await (
      await import("vite")
    ).createServer({ root, server: { middlewareMode: true }, appType: "spa" })
  : null;
const types = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".woff2": "font/woff2",
  ".json": "application/json",
};
function json(res, status, data) {
  res.writeHead(status, {
    "Content-Type": "application/json",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  });
  res.end(JSON.stringify(data));
}
const server = http.createServer(async (req, res) => {
  try {
    const allowedHosts = new Set([
      `127.0.0.1:${port}`,
      `localhost:${port}`,
      `[::1]:${port}`,
    ]);
    if (!allowedHosts.has(req.headers.host))
      return json(res, 403, { error: "Invalid host" });
    const url = new URL(req.url, `http://${req.headers.host}`);
    if (url.pathname === "/api/state") {
      if (req.method === "GET") return json(res, 200, store.read());
      if (req.method !== "PUT")
        return json(res, 405, { error: "Method not allowed" });
      if (req.headers.origin !== url.origin)
        return json(res, 403, { error: "Invalid origin" });
      if (!req.headers["content-type"]?.startsWith("application/json"))
        return json(res, 415, { error: "Expected JSON" });
      const chunks = [];
      let size = 0;
      for await (const chunk of req) {
        size += chunk.length;
        if (size > 1500000)
          return json(res, 413, {
            error: "Board is full. Export a backup and remove a few images.",
          });
        chunks.push(chunk);
      }
      try {
        const { state, revision } = JSON.parse(
          Buffer.concat(chunks).toString("utf8"),
        );
        const result = store.save(state, revision);
        return result
          ? json(res, 200, result)
          : json(res, 409, {
              error:
                "Another tab saved newer changes. Export your changes or reload before continuing.",
            });
      } catch {
        return json(res, 400, { error: "Invalid backup or state" });
      }
    }
    if (
      url.pathname === "/api/job-hunt" ||
      url.pathname === "/api/job-hunt/file"
    ) {
      if (req.method !== "GET")
        return json(res, 405, { error: "Method not allowed" });
      if (url.pathname === "/api/job-hunt") {
        const asked = url.searchParams.get("today") || "";
        const today = /^\d{4}-\d{2}-\d{2}$/.test(asked)
          ? asked
          : new Date().toISOString().slice(0, 10);
        return json(res, 200, await loadJobHunt(jobHuntDir, today));
      }
      const file = await openJobHuntFile(
        jobHuntDir,
        url.searchParams.get("path") || "",
      );
      if (!file) return json(res, 404, { error: "Not found" });
      if (file.type === "text") return json(res, 200, { text: file.body });
      res.writeHead(200, {
        "Content-Type": file.type,
        "Content-Disposition": "inline",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      });
      return res.end(file.body);
    }
    if (vite)
      return vite.middlewares(req, res, () =>
        json(res, 404, { error: "Not found" }),
      );
    if (!["GET", "HEAD"].includes(req.method))
      return json(res, 405, { error: "Method not allowed" });
    const dist = resolve(root, "dist");
    let path = resolve(dist, "." + decodeURIComponent(url.pathname));
    if (!path.startsWith(dist + sep) && path !== dist)
      return json(res, 403, { error: "Invalid path" });
    try {
      if (!(await stat(path)).isFile()) path = resolve(dist, "index.html");
    } catch {
      path = resolve(dist, "index.html");
    }
    const file = await readFile(path);
    res.writeHead(200, {
      "Content-Type": types[extname(path)] || "application/octet-stream",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-cache",
    });
    res.end(req.method === "HEAD" ? undefined : file);
  } catch (error) {
    console.error(error.message);
    json(res, 500, { error: "Could not load your workspace" });
  }
});
server.listen(port, host, () =>
  console.log(`Daily Compass → http://localhost:${port}`),
);
async function close() {
  await vite?.close();
  server.close(() => {
    store.close();
    process.exit(0);
  });
}
process.on("SIGINT", close);
process.on("SIGTERM", close);
