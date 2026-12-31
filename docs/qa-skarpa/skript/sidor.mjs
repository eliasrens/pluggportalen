// Öppnar de tre förhandsvisningarna, spelar 20 s och läser av raden längst ner (#980).
//   [DPR=1.25] node sidor.mjs <rot> <nvidia|intel|mjuk> [<ut>]   med <ut> sparas en skärmbild av varje sida
import { writeFileSync } from "node:fs";
import { kortval, starta } from "./chrome.mjs";
import { serva } from "./server.mjs";

const [rot, kort, ut] = process.argv.slice(2), dpr = Number(process.env.DPR || 1), [flaggor, env] = kortval(kort), srv = await serva(rot);
const vanta = (ms) => new Promise((r) => setTimeout(r, ms));
for (const [namn, sida] of [["havshoppet", "preview-havshoppet.html?tabell=3"], ["gruvan", "preview-gruvan-3d.html"], ["plugga", "preview-havshoppet-plugga.html?omrade=vikingar"]]) {
  const c = await starta([...flaggor, "--window-size=1920,953"], env);
  try {
    await c.cdp("Emulation.setDeviceMetricsOverride", { width: Math.round(1920 / dpr), height: Math.round(953 / dpr), deviceScaleFactor: dpr, mobile: false });
    await c.cdp("Page.addScriptToEvaluateOnNewDocument", { source: `window.__fel=[];addEventListener("error",e=>__fel.push(e.message));addEventListener("unhandledrejection",e=>__fel.push(String(e.reason)))` });
    await c.cdp("Page.navigate", { url: `http://127.0.0.1:${srv.port}/preview/${sida}` });
    await vanta(4000);
    if (namn === "plugga") { await c.js(`[...document.querySelectorAll("button, a")].find(b=>/Havshoppet/.test(b.textContent))?.click()`); await vanta(3000); }
    await c.js(`[...document.querySelectorAll("button")].find(b=>/starta/i.test(b.textContent))?.click()`);
    await vanta(20000);
    console.log(`${namn}: ${await c.js(`document.body.innerText.split("\\n").filter(r=>/faktor/.test(r)).join(" | ")+"  fel: "+JSON.stringify(__fel)`)}`);
    if (ut) writeFileSync(`${ut}-${namn}.png`, Buffer.from((await c.cdp("Page.captureScreenshot", { format: "png" })).data, "base64"));
  } catch (e) { console.log(namn, "FEL", e.message); } finally { await c.stang(); }
}
srv.stang();
process.exit();
