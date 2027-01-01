// Öppnar 3D-rummet i den riktiga appen (preview-rum-3d-app.html, databas i minnet) och spelar det som ska mätas (#1013).
//   const s = await oppna({ rot, kort })     en webbläsare och en filserver
//   await s.rum({ antal, litet, niva, … })   en ny flik i samma webbläsare med det rummet, i helskärm 1366 × 768
//   await s.mat(namn, "snurra(8000)")        spelar in medan sida.js gör det. → rad
import { execFile, execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { cpus } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { kortval, starta } from "../../docs/qa-skarpa/skript/chrome.mjs";
import { serva } from "../../docs/qa-skarpa/skript/server.mjs";
import { GANGEN, husetsRum, lager } from "./matrum.mjs";
import { rutt } from "./rutt.mjs";

export const BREDD = 1366, HOJD = 768;
const SIDA = ["guide.js", "rakna.js", "sida.js"].map((f) => readFileSync(new URL(f, import.meta.url), "utf8")).join("\n");
const vanta = (ms) => new Promise((r) => { setTimeout(r, ms); });

/** Datorns last just nu: andra avläsningen i top (den första är ett snitt sedan starten). */
export function last() {
  const ut = execFileSync("top", ["-b", "-d", "3", "-n", "2", "-w", "200"], { encoding: "utf8", env: { ...process.env, LC_ALL: "C" } });
  const sista = ut.slice(ut.lastIndexOf("\ntop - ")), ledig = Number(/([\d.]+)\s*id/.exec(sista)?.[1]);
  const mest = sista.split("\n").map((r) => r.trim().split(/\s+/)).filter((f) => /^\d+$/.test(f[0]) && Number(f[8]) >= 10).map((f) => `${f[11]} ${f[8]} %`);
  return { upptaget: Number((100 - ledig).toFixed(1)), karnor: cpus().length, mest: mest.slice(0, 4) };
}

/** Vad allt annat än mätningen och dess Chrome använder, medan den pågår. Procent av hela datorn. */
export async function andrasLast() {
  const kor = promisify(execFile), env = { ...process.env, LC_ALL: "C" };
  const { stdout: ut } = await kor("top", ["-b", "-d", "3", "-n", "2", "-w", "200"], { env, maxBuffer: 1e7 });
  const { stdout: slakt } = await kor("ps", ["-eo", "pid=,ppid="], { env });
  const foralder = new Map(slakt.trim().split("\n").map((r) => r.trim().split(/\s+/)));
  const egen = (pid) => { for (; pid && pid !== "0"; pid = foralder.get(pid)) if (pid === String(process.pid)) return true; return false; };
  const andra = ut.slice(ut.lastIndexOf("\ntop - ")).split("\n").map((r) => r.trim().split(/\s+/)).filter((f) => /^\d+$/.test(f[0]) && f[11] !== "top" && !egen(f[0]));
  return Number((andra.reduce((summa, f) => summa + Number(f[8]), 0) / cpus().length).toFixed(1));
}

/**
 * 122 sekunder efter att Chrome har startat står allt still i ungefär 1,9 s på den här datorn, också på en tom sida utan
 * vår kod (docs/rum-3d/MATNING.md). Det säger inget om rummet, så mätningen börjar efteråt.
 */
const CHROMES_STOPP_MS = 126000;

export async function oppna({ rot, kort }) {
  const startad = Date.now();
  const [flaggor, env] = kortval(kort), srv = await serva(rot);
  const c = await starta([...flaggor, `--window-size=${BREDD},${HOJD}`], env);
  const { cdp, js } = c;
  await cdp("Emulation.setDeviceMetricsOverride", { width: BREDD, height: HOJD, deviceScaleFactor: 1, mobile: false });
  await cdp("Performance.enable");
  let skript = null, nr = 0;

  const tills = async (uttryck, vad, ms = 20000) => {
    for (const slut = Date.now() + ms; Date.now() < slut; await vanta(100)) if (await js(uttryck)) return;
    throw new Error(`${vad} hände inte på ${ms / 1000} s. Läge: ${JSON.stringify(await js("__m.lage()"))}`);
  };
  /** Ett riktigt musklick: helskärm kräver det. */
  async function klick(valjare) {
    const { x, y } = await js(`(() => { const r = document.querySelector(${JSON.stringify(valjare)}).getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
    for (const type of ["mouseMoved", "mousePressed", "mouseReleased"]) await cdp("Input.dispatchMouseEvent", { type, x, y, button: type === "mouseMoved" ? "none" : "left", clickCount: 1 });
  }

  const s = {
    js, tills, klick,
    lage: () => js("__m.lage()"),
    fel: () => c.logg,
    /** niva: 0, 1 eller 2 från start. Utan den startar rummet som hos en ny elev. */
    async rum({ niva = null, rum = 1, antal = 40, litet = false, rad = false, besok = false } = {}) {
      const gammalt = skript;
      skript = null; // går något fel här nedanför ska nästa rum inte ta bort samma skript en gång till
      if (gammalt) await cdp("Page.removeScriptToEvaluateOnNewDocument", { identifier: gammalt });
      const vag = JSON.stringify(rad ? GANGEN : rutt(husetsRum({ antal, litet, rum }).rummen[litet ? 1 : 0]));
      const nyckel = `fall${++nr}`, fs = JSON.stringify(JSON.stringify(lager({ antal, litet, rum, rad, besok })));
      const minne = `if (sessionStorage.getItem("matning") !== "${nyckel}") { sessionStorage.clear(); localStorage.clear(); sessionStorage.setItem("matning", "${nyckel}"); localStorage.setItem("pv1011.fs", ${fs}); ${niva === null ? "" : `sessionStorage.setItem("pp:rum3d:niva", "${niva}");`} }`;
      ({ identifier: skript } = await cdp("Page.addScriptToEvaluateOnNewDocument", { source: `if (location.protocol === "http:") { try { ${minne} } catch {}\n${SIDA}\n__m.rutt = ${vag}; }` }));
      await cdp("Page.navigate", { url: "about:blank" });
      await cdp("Page.navigate", { url: `http://127.0.0.1:${srv.port}/preview/preview-rum-3d-app.html?som=elev1` });
      await tills("!!window.__m?.scen && !!document.querySelector('.rum3d-lada')", "rummet öppnas", 30000);
      if (besok) { // hos kamraten går figuren runt direkt, och det finns ingen låda
        await js(`__m.scen = __m.r = null, location.hash = "#/elev/klasskamrat?id=elev4"`);
        await tills("!!__m.scen && !!document.querySelector('.rum3d-hemma-hos .rum3d-inne')", "besöket öppnas", 30000);
      }
      await klick(".rum3d-vy > :last-child");
      await tills(`document.querySelector(".rum3d-yta").clientWidth === ${BREDD} && document.querySelector(".rum3d-yta").clientHeight === ${HOJD}`, "helskärm");
      if (litet) {
        await klick(".rum3d-rum:nth-of-type(2)");
        await tills(`__m.lage().saker === ${antal}`, "det lilla rummet");
      }
      const l = await s.lage();
      if (l.saker !== antal || l.djur !== 5) throw new Error(`rummet har ${l.saker} saker och ${l.djur} djur`);
      return l;
    },
    async mat(namn, spel) {
      await js("__m.start()");
      const svar = await js(`__m.${spel}`), tal = await js("__m.stopp()");
      return { namn, svar, ...tal, lage: await s.lage() };
    },
    kostar: () => js("__m.kostar()"),
    async gaIn() {
      await klick(".rum3d-gain");
      await tills("!!document.querySelector('.rum3d-inne')", "eleven går in");
      await vanta(600);
    },
    async kvall() {
      await klick(".rum3d-vy [aria-label='Kväll']");
      await vanta(600);
    },
    /** Processorn går så många gånger långsammare, som i en enklare dator. Grafikkortet är detsamma. */
    seg: (ganger) => cdp("Emulation.setCPUThrottlingRate", { rate: ganger }),
    /** MB i sidans minne efter städning, och hur stor del av en kärna sidan använder. */
    async minne() {
      await cdp("HeapProfiler.collectGarbage");
      const { metrics } = await cdp("Performance.getMetrics");
      return metrics.find((x) => x.name === "JSHeapUsedSize").value / 1e6;
    },
    async arbetstid() {
      const { metrics } = await cdp("Performance.getMetrics");
      return metrics.find((x) => x.name === "TaskDuration").value;
    },
    async bild(fil) {
      const { data } = await cdp("Page.captureScreenshot", { format: "webp", quality: 80 });
      (await import("node:fs")).writeFileSync(fil, Buffer.from(data, "base64"));
    },
    vanta,
    tomSida: () => cdp("Page.navigate", { url: "about:blank" }),
    forbiStoppet: () => vanta(Math.max(0, startad + CHROMES_STOPP_MS - Date.now())),
    async stang() { await c.stang(); srv.stang(); },
  };
  return s;
}
export const ROT = join(new URL("../..", import.meta.url).pathname);
