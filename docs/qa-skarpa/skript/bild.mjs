// Samma stoppade ögonblick ritat med flera faktorer, i skärmens egna bildpunkter (#980).
//   node bild.mjs <rot> <nvidia|intel|mjuk> <hopp|gruvan> <bredd>x<höjd> <täthet> <ut> <faktor,faktor …>
// Utsnittet är 612 × 530 punkter, som i Elias bild: i Havshoppet på det säkra flaket med fötterna på samma ställe.
import { writeFileSync } from "node:fs";
import { kortval, starta } from "./chrome.mjs";
import { gruvStil, serva } from "./server.mjs";

const [rot, kort, spel, storlek, dpr, ut, fakt] = process.argv.slice(2);
const [b, h] = storlek.split("x").map(Number), gruvan = spel === "gruvan";
const [flaggor, env] = kortval(kort);
const srv = await serva(rot), c = await starta([...flaggor, `--window-size=${b},${h}`], env);
const vanta = (ms) => new Promise((r) => setTimeout(r, ms));
try {
  await c.cdp("Emulation.setDeviceMetricsOverride", { width: b, height: h, deviceScaleFactor: Number(dpr), mobile: false });
  await c.cdp("Page.addScriptToEvaluateOnNewDocument", { source: `(()=>{let s=7;Math.random=()=>{s=(s*16807)%2147483647;return s/2147483647};const o=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=(f)=>o(function g(nu){window.__stopp?o(g):f(nu)});
    ${gruvan ? `document.addEventListener("DOMContentLoaded",()=>{const s=document.createElement("style");s.textContent=${JSON.stringify(gruvStil(b, h))};document.head.append(s)})` : ""}})()` });
  await c.cdp("Page.navigate", { url: `http://127.0.0.1:${srv.port}/preview/${gruvan ? "preview-gruvan-3d.html" : "preview-havshoppet.html?tabell=5"}` });
  await vanta(2500);
  if (gruvan) { await c.js(`[...document.querySelectorAll("button")].find(b=>/starta/i.test(b.textContent))?.click()`); await vanta(1500); }
  else for (let i = 0; i < 60; i++) {
    const r = await c.js(`(()=>{if(hopp.lage()!=="val")return 0;if(hopp.spel.raknare>=5)return -1;document.querySelectorAll(".hopp-block")[hoppRatt()].click();return 0})()`);
    if (r === -1) break;
    await vanta(400);
  }
  await vanta(300);
  await c.js(`window.__stopp=true;document.querySelectorAll(".hopp-besked").forEach(e=>e.style.visibility="hidden")`);
  await vanta(200);
  await c.js(`window.__tre=${gruvan ? "gruvan3d" : "hopp.scen"}.tre;0`);
  const p = await c.js(`(()=>{const v=__tre.kamera.position.clone().copy(__tre.figur.${gruvan ? "kropp" : "grupp"}.position).project(__tre.kamera),r=__tre.renderer.domElement.getBoundingClientRect();return [r.x+(v.x+1)/2*r.width,r.y+(1-v.y)/2*r.height]})()`);
  const klipp = { x: Math.max(0, Math.round(p[0] * dpr - 265)) / dpr, y: Math.max(0, Math.min(h * dpr - 530, Math.round(p[1] * dpr - 305))) / dpr, width: 612 / dpr, height: 530 / dpr, scale: 1 };
  for (const f of fakt.split(",").map(Number)) {
    const duk = await c.js(`(async()=>{const r=__tre.renderer,e=r.domElement.getBoundingClientRect();r.setDrawingBufferSize(e.width,e.height,${f});for(let i=0;i<3;i++){r.render(__tre.scen,__tre.kamera);await new Promise(k=>setTimeout(k,60))}return r.domElement.width+" × "+r.domElement.height})()`);
    await vanta(300);
    const s = await c.cdp("Page.captureScreenshot", { format: "png", clip: klipp });
    writeFileSync(`${ut}-${f}.png`, Buffer.from(s.data, "base64"));
    console.log(f, duk);
  }
} finally { await c.stang(); srv.stang(); }
process.exit();
