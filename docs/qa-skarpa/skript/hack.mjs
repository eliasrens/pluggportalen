// Hur länge tar mätningen, och märks den? Spelets egen mätning (src/tre/kostnad.js) känns igen på readPixels (#980).
//   [S=12] node hack.mjs <rot> <nvidia|intel|mjuk> [hopp|gruvan]
// Skriver varje mätning: när, hur många ms den tog, och den längsta bildrutan inom en halv sekund runt den. Sist den
// längsta bildrutan i resten av spelet, som jämförelse.
import { kortval, starta } from "./chrome.mjs";
import { gruvStil, serva } from "./server.mjs";

const [rot, kort, spel = "hopp"] = process.argv.slice(2), gruvan = spel === "gruvan", S = Number(process.env.S || 12);
const [flaggor, env] = kortval(kort), srv = await serva(rot), c = await starta([...flaggor, "--window-size=1920,953"], env);
const vanta = (ms) => new Promise((r) => setTimeout(r, ms));
await c.cdp("Emulation.setDeviceMetricsOverride", { width: 1920, height: 953, deviceScaleFactor: 1, mobile: false });
await c.cdp("Page.addScriptToEvaluateOnNewDocument", { source: `(()=>{window.__matt=[];window.__rutor=[];let start=0;
  const p=WebGL2RenderingContext.prototype,las=p.readPixels;p.readPixels=function(...a){const ny=__matt.at(-1)?.start!==start;if(ny)__matt.push({start,slut:0,antal:0});las.apply(this,a);const m=__matt.at(-1);m.slut=performance.now();m.antal++};
  const o=requestAnimationFrame.bind(window);const t=(nu)=>{start=performance.now();const k=document.querySelector(".hopp-duk,.adv-tre-duk");if(k&&k.clientWidth)__rutor.push([nu,k.width]);o(t)};o(t);
  ${gruvan ? `document.addEventListener("DOMContentLoaded",()=>{const s=document.createElement("style");s.textContent=${JSON.stringify(gruvStil(1920, 953))};document.head.append(s)})` : ""}})()` });
await c.cdp("Page.navigate", { url: `http://127.0.0.1:${srv.port}/preview/${gruvan ? "preview-gruvan-3d.html" : "preview-havshoppet.html?tabell=3"}` });
if (gruvan) { await vanta(2000); await c.js(`[...document.querySelectorAll("button")].find(b=>/starta/i.test(b.textContent))?.click()`); }
await vanta(S * 1000);
const { matt, rutor } = await c.js("({matt:__matt,rutor:__rutor})");
const noll = rutor[0][0], glapp = rutor.slice(1).map(([nu, bredd], i) => ({ nu, bredd, ms: nu - rutor[i][0] }));
const langst = (g) => Math.max(0, ...g.map((x) => x.ms)).toFixed(0);
const nara = (x) => matt.some((m) => Math.abs(x.nu - m.start) < 500);
for (const m of matt) {
  const efter = glapp.find((x) => x.nu > m.slut);
  console.log(`${kort} ${spel}: mätning efter ${((m.start - noll) / 1000).toFixed(1)} s, ${(m.slut - m.start).toFixed(0)} ms (${m.antal} läsningar), längsta bildruta runt den ${langst(glapp.filter((x) => Math.abs(x.nu - m.start) < 500))} ms, duken sedan ${efter?.bredd}`);
}
console.log(`${kort} ${spel}: längsta bildruta i övrigt, efter 1 s: ${langst(glapp.filter((x) => x.nu - noll > 1000 && !nara(x)))} ms`);
await c.stang();
srv.stang();
process.exit();
