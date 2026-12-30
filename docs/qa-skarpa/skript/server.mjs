// En liten filserver på en ledig port, och sidorna som mäts (#980).
import { createServer } from "node:http"; import { readFile } from "node:fs/promises"; import { extname, join, normalize } from "node:path";
const MIME = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".json": "application/json", ".webp": "image/webp", ".png": "image/png", ".woff2": "font/woff2" };
export const serva = (rot) => new Promise((r) => {
  const s = createServer(async (q, a) => {
    try { const f = join(rot, normalize(decodeURIComponent(new URL(q.url, "http://x").pathname))); const d = await readFile(f); a.writeHead(200, { "content-type": MIME[extname(f)] || "application/octet-stream", "cache-control": "no-store" }); a.end(d); }
    catch { a.writeHead(404); a.end(); }
  }).listen(0, "127.0.0.1", () => r({ port: s.address().port, stang: () => s.close() }));
});
// Gruvan får samma yta som Havshoppet: 264 px till vänster är menyns plats.
export const gruvStil = (b, h) => `#yta .adventure-stage{position:fixed!important;left:264px;top:0;width:${b - 264}px!important;height:${h}px!important;max-width:none!important;max-height:none!important;aspect-ratio:auto!important}.rad{display:none!important}`;
