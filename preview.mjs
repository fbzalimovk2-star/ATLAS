import { createServer } from "node:http";
import fs from "node:fs";
import path from "node:path";
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css",
  ".js": "text/javascript",
  ".woff2": "font/woff2",
  ".webp": "image/webp",
  ".mp3": "audio/mpeg",
  ".svg": "image/svg+xml",
  ".txt": "text/plain",
  ".json": "application/json",
};
const root = path.resolve("out"),
  prefix = process.env.NEXT_PUBLIC_BASE_PATH || "",
  port = Number(process.env.PORT || 4173);
createServer((req, res) => {
  try {
    let url = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    if (!url.startsWith(prefix + "/")) throw Error();
    let p = path.resolve(
      root,
      "." + url.slice(prefix.length) + (url.endsWith("/") ? "index.html" : ""),
    );
    if (!p.startsWith(root + path.sep) || !fs.statSync(p).isFile())
      throw Error();
    let size = fs.statSync(p).size,
      start = 0,
      end = size - 1;
    let r = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || "");
    if (r) {
      start = Number(r[1]);
      end = Math.min(end, Number(r[2] || end));
      if (start > end) {
        res.writeHead(416);
        res.end();
        return;
      }
      res.setHeader("Content-Range", "bytes " + start + "-" + end + "/" + size);
    }
    res.writeHead(r ? 206 : 200, {
      "Content-Type": types[path.extname(p)] || "application/octet-stream",
      "Content-Length": end - start + 1,
      "Accept-Ranges": "bytes",
      "Cache-Control": "no-cache",
    });
    if (req.method === "HEAD") res.end();
    else fs.createReadStream(p, { start, end }).pipe(res);
  } catch {
    res.writeHead(404);
    res.end("Not found");
  }
}).listen(port, "127.0.0.1", () =>
  console.log("ATLAS http://127.0.0.1:" + port + prefix + "/"),
);
