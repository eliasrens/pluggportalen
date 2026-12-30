// Egen Chrome med egen profil, styrd över CDP (#980). Hittas i puppeteers mapp, eller med CHROME=<sökväg>.
// TMPDIR är kort: sökvägen till Chromes socket får inte bli för lång.
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const MAPP = join(homedir(), ".cache/puppeteer/chrome");
const BIN = process.env.CHROME || (existsSync(MAPP) ? readdirSync(MAPP).filter((m) => m.startsWith("linux-")).map((m) => join(MAPP, m, "chrome-linux64/chrome")).at(-1) : "google-chrome");

/** nvidia = det egna grafikkortet, intel = det inbyggda (Mesa), mjuk = processorn ritar */
export function kortval(kort) {
  if (kort === "mjuk") return [["--enable-unsafe-swiftshader", "--use-angle=swiftshader"], {}];
  const vendor = { nvidia: "10_nvidia.json", intel: "50_mesa.json" }[kort];
  if (!vendor) throw new Error("kort: nvidia, intel eller mjuk");
  return [["--use-gl=angle", "--use-angle=gl-egl"], { __EGL_VENDOR_LIBRARY_FILENAMES: "/usr/share/glvnd/egl_vendor.d/" + vendor }];
}
export async function starta(flaggor = [], env = {}) {
  mkdirSync("/tmp/h980", { recursive: true });
  const dir = mkdtempSync("/tmp/h980/p-");
  const p = spawn(BIN, ["--headless=new", "--no-first-run", "--ignore-gpu-blocklist", "--user-data-dir=" + dir, "--remote-debugging-port=0", ...flaggor, "about:blank"],
    { env: { ...process.env, TMPDIR: "/tmp/h980", ...env }, stdio: ["ignore", "ignore", "pipe"] });
  let err = "";
  const ws = await new Promise((r) => {
    p.stderr.on("data", (d) => { err += d; const m = err.match(/ws:\S+/); if (m) r(m[0]); });
    p.on("exit", () => r(null)); setTimeout(r, 15000, null);
  });
  const stang = async () => { p.kill("SIGTERM"); await new Promise((r) => { if (p.exitCode !== null) r(); p.on("exit", r); setTimeout(r, 4000); }); p.kill("SIGKILL"); for (let i = 0; i < 10; i++) try { rmSync(dir, { recursive: true, force: true }); break; } catch { await new Promise((r) => setTimeout(r, 200)); } };
  if (!ws) { await stang(); throw new Error("startade inte: " + err.slice(0, 400)); }
  const lista = await (await fetch(`http://127.0.0.1:${new URL(ws).port}/json`)).json();
  const s = new WebSocket(lista.find((x) => x.type === "page").webSocketDebuggerUrl);
  await new Promise((r) => { s.onopen = r; });
  let n = 0; const vantar = new Map(), logg = [];
  s.onmessage = (e) => { const m = JSON.parse(e.data); if (vantar.has(m.id)) { vantar.get(m.id)(m); vantar.delete(m.id); } else if (m.method === "Runtime.exceptionThrown") logg.push(m.params.exceptionDetails.exception?.description); };
  const cdp = (method, params = {}) => new Promise((r, x) => { const id = ++n; const t = setTimeout(() => x(new Error("inget svar: " + method)), 90000); vantar.set(id, (m) => { clearTimeout(t); m.error ? x(new Error(JSON.stringify(m.error))) : r(m.result); }); s.send(JSON.stringify({ id, method, params })); });
  await cdp("Runtime.enable"); await cdp("Page.enable");
  const js = async (expression) => { const r = await cdp("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description); return r.result.value; };
  return { cdp, js, stang, logg, err: () => err };
}
