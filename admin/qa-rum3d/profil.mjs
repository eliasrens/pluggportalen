// Hur länge står bilden still när eleven trycker på "Gå in i rummet", och vad gör koden då? (#1045)
//
//   node admin/qa-rum3d/profil.mjs                       fem plagg och inget plagg, växelvis tre gånger var
//   node admin/qa-rum3d/profil.mjs fem utan ballong      egna prov i den ordningen: fem, utan eller ett plaggs id
//   --rot=/annan/mapp   en annan utcheckning      --seg=1   processorns egen fart (annars fyra gånger långsammare)      --detalj   de tyngsta funktionerna
//
// Startar en egen filserver och en egen Chrome på Intel-kortet. Inget annat behöver vara igång. Ungefär 30 sekunder per prov.
// Talen är en jämförelse, inte farten: profilen själv kostar lite, och de hör inte hemma i farttabellerna.
import { readFileSync } from "node:fs";
import { kortval, starta } from "../../docs/qa-skarpa/skript/chrome.mjs";
import { serva } from "../../docs/qa-skarpa/skript/server.mjs";
import { KLADER, lager } from "./matrum.mjs";

const val = process.argv.slice(2), flagga = (namn) => val.find((v) => v.startsWith(`--${namn}=`))?.split("=")[1];
const rot = flagga("rot") ?? new URL("../..", import.meta.url).pathname, seg = Number(flagga("seg") ?? 4), detalj = val.includes("--detalj");
const egna = val.filter((v) => !v.startsWith("--")), prov = egna.length ? egna : ["fem", "utan", "fem", "utan", "fem", "utan"];
const SIDA = ["guide.js", "rakna.js", "sida.js"].map((f) => readFileSync(new URL(f, import.meta.url), "utf8")).join("\n");
const DELAR = ["byggForm", "medUppstick", "ryggkarta", "byggGeo", "render", "getProgramInfoLog", "(garbage collector)"];
const vanta = (ms) => new Promise((r) => { setTimeout(r, ms); });

/** Körs i sidan: trycker på knappen medan kameran snurrar, och mäter tiden mellan bildrutorna. */
const GA_IN = `(async () => {
  const tider = []; let pagar = true;
  requestAnimationFrame(function ruta(nu) { tider.push(nu); if (pagar) requestAnimationFrame(ruta); });
  let klick = 0;
  setTimeout(() => { klick = performance.now(); document.querySelector(".rum3d-gain").click(); }, 700);
  await __m.snurra(20000, () => !!document.querySelector(".rum3d-inne"));
  const inne = performance.now() - klick;
  await new Promise((r) => setTimeout(r, 1500));
  pagar = false;
  const stopp = tider.slice(1).map((slut, i) => ({ ms: slut - tider[i], slut })).sort((a, b) => b.ms - a.ms);
  return { inne, stopp: stopp.slice(0, 3) };
})()`;

/** ms per funktion, med allt den anropar, mellan fran och till (µs). */
function summera({ nodes, samples, timeDeltas, startTime }, fran, till) {
  const noder = new Map(nodes.map((n) => [n.id, n])), summa = new Map();
  for (const n of nodes) for (const barn of n.children ?? []) noder.get(barn).over = n;
  let t = startTime;
  samples.forEach((id, i) => {
    t += timeDeltas[i];
    if (t < fran || t > till) return;
    const sedda = new Set();
    for (let n = noder.get(id); n; n = n.over) {
      const { functionName, url, lineNumber } = n.callFrame, plats = url ? ` ${url.split("/").slice(-2).join("/")}:${lineNumber + 1}` : "";
      sedda.add(`${functionName || "(utan namn)"}${plats}`);
    }
    for (const namn of sedda) summa.set(namn, (summa.get(namn) ?? 0) + timeDeltas[i] / 1000);
  });
  return [...summa].sort((a, b) => b[1] - a[1]);
}

async function kor(namn, port) {
  const [flaggor, env] = kortval("intel"), c = await starta([...flaggor, "--window-size=1366,768"], env), { cdp, js } = c;
  try {
    const data = lager({ rum: 2 }), elev = data["studentData/elev1"];
    elev.avatarItems = namn === "fem" ? KLADER : namn === "utan" ? [] : [namn];
    elev.room.tre.djur = {}; // djuren går i slumpade omgångar
    await cdp("Emulation.setDeviceMetricsOverride", { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false });
    await cdp("Emulation.setCPUThrottlingRate", { rate: seg });
    await cdp("Page.addScriptToEvaluateOnNewDocument", { source: `if (location.protocol === "http:") { localStorage.setItem("pv1011.fs", ${JSON.stringify(JSON.stringify(data))});\n${SIDA} }` });
    await cdp("Page.navigate", { url: `http://127.0.0.1:${port}/preview/preview-rum-3d-app.html?som=elev1` });
    for (let i = 0; !(await js("!!window.__m?.scen && !!document.querySelector('.rum3d-gain')")); i++) {
      if (i > 300) throw new Error("rummet öppnades inte");
      await vanta(100);
    }
    await vanta(20000); // de första 16 sekunderna ritas allt
    await cdp("Performance.enable");
    await cdp("Profiler.enable");
    await cdp("Profiler.setSamplingInterval", { interval: 500 });
    const nu = await js("performance.now()"), { metrics } = await cdp("Performance.getMetrics");
    const skillnad = metrics.find((m) => m.name === "Timestamp").value * 1000 - nu; // sidans klocka mot profilens
    await cdp("Profiler.start");
    const { inne, stopp } = await js(GA_IN), { profile } = await cdp("Profiler.stop");
    const [{ ms, slut }] = stopp, summa = summera(profile, (slut - ms + skillnad - 20) * 1000, (slut + skillnad + 20) * 1000);
    const for_ = (del) => Math.round(summa.find(([n]) => n === del || n.startsWith(`${del} `))?.[1] ?? 0);
    console.log(`| ${namn} | ${Math.round(ms)} | ${stopp.slice(1).map((s) => Math.round(s.ms)).join(", ")} | ${Math.round(inne)} | ${DELAR.map(for_).join(" | ")} |`);
    if (detalj) console.log(summa.slice(0, 30).map(([n, v]) => `    ${Math.round(v)} ms  ${n}`).join("\n"));
    if (c.logg.length) console.log("Fel i sidan:", c.logg.join("; "));
  } finally {
    await c.stang();
  }
}

const srv = await serva(rot);
console.log(`Processorn ${seg} gånger långsammare. Tider i ms. Delarna gäller det längsta stoppet, och de överlappar.\n\n| Plagg | Längsta stoppet | De två näst längsta | Inne efter | ${DELAR.join(" | ")} |\n|${" --- |".repeat(4 + DELAR.length)}`);
try {
  for (const namn of prov) await kor(namn, srv.port);
} finally {
  srv.stang();
}
