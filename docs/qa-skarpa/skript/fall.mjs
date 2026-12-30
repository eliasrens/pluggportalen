// De sex fallen på ett riktigt grafikkort. node fall.mjs <rot> <nvidia|intel> [fall,fall] [hopp|gruvan]
// Bildtakt över 60: headless Chrome stannar på 60, så där driver sidan spelet själv och släpper fram en bildruta per påhittad skärmtakt. Ritandet är på riktigt.
import { kortval, starta } from "./chrome.mjs"; import { gruvStil, serva } from "./server.mjs";
const [rot, kort, vilka, spel = "hopp"] = process.argv.slice(2);
const [flaggor, env] = kortval(kort);
// STORLEK = fönstret i CSS-bildpunkter, DPR = tätheten, S = sekunder per fall, GANGER = varv, V=1 hela tidslinjen
const [B, H] = (process.env.STORLEK || "1920x953").split("x").map(Number), S = Number(process.env.S || 22), DPR = Number(process.env.DPR || 1);
const NYCKEL = spel === "gruvan" ? "pp:aventyr:skarpa" : "pp:havshoppet:skarpa";
const vanta = (ms) => new Promise((r) => setTimeout(r, ms));
const init = (hz) => `(()=>{const O=window.requestAnimationFrame.bind(window),hz=${hz ? 1 : 0};
 if(hz){let ko=[],id=0,mal=0,slump=1;const rand=()=>(slump=(slump*16807)%2147483647)/2147483647;
  const takt=()=>1000/(${hz === "vrr" ? "120+45*rand()" : hz || 60});
  window.requestAnimationFrame=f=>{ko.push([++id,f]);return id};window.cancelAnimationFrame=i=>{ko=ko.filter(k=>k[0]!==i)};
  const slinga=()=>{const nu=performance.now();if(nu>=mal){const tid=mal&&nu-mal<takt()?mal:nu;mal=tid+takt();const k=ko;ko=[];for(const [,f] of k)f(tid)}kan.port2.postMessage(0)};const kan=new MessageChannel();kan.port1.onmessage=slinga;kan.port2.postMessage(0)}
 window.__logg=[];window.__n=0;let f,t0;const t=nu=>{__n++;const k=document.querySelector(".hopp-duk,.adv-tre-duk");if(k&&k.clientWidth){t0??=nu;window.__nu=nu-t0;const w=k.width+"/"+Math.round(k.clientWidth*devicePixelRatio);if(w!==f)__logg.push([Math.round(nu-t0),f=w])}requestAnimationFrame(t)};requestAnimationFrame(t);
 document.addEventListener("visibilitychange",()=>__logg.push([Math.round(performance.now()-t0),__logg.at(-1)?.[1]??"0/1",document.visibilityState]));window.__hack=ms=>{const s=performance.now();while(performance.now()-s<ms);}})()`;
async function startaGruvan(c) {
  for (let i = 0; i < 100; i++) {
    if (await c.js(`(()=>{const b=[...document.querySelectorAll("button")].find(b=>/starta/i.test(b.textContent));b?.click();return !!b})()`)) return;
    await vanta(100);
  }
}
async function prov(namn, { hz = 0, gor = async () => {}, bakgrund = false, s = S } = {}) {
  const srv = await serva(rot);
  const c = await starta([...flaggor, `--window-size=${B},${H}`], env);
  try {
    await c.cdp("Emulation.setDeviceMetricsOverride", { width: B, height: H, deviceScaleFactor: DPR, mobile: false });
    await c.cdp("Page.addScriptToEvaluateOnNewDocument", { source: init(hz) });
    if (spel === "gruvan") await c.cdp("Page.addScriptToEvaluateOnNewDocument", { source: `document.addEventListener("DOMContentLoaded",()=>{const s=document.createElement("style");s.textContent=${JSON.stringify(gruvStil(B, H))};document.head.append(s)})` });
    const url = `http://127.0.0.1:${srv.port}/preview/${spel === "gruvan" ? "preview-gruvan-3d.html" : "preview-havshoppet.html?tabell=3"}`;
    const oppna = async () => { await c.cdp("Page.navigate", { url }); if (spel === "gruvan") { await startaGruvan(c); } };
    let andra;
    const dolj = async () => { andra = (await c.cdp("Target.createTarget", { url: "about:blank" })).targetId; await c.cdp("Target.activateTarget", { targetId: andra }); };
    const visa = async () => { await c.cdp("Page.bringToFront"); await c.cdp("Target.closeTarget", { targetId: andra }); };
    if (bakgrund) await dolj();
    await oppna();
    // Väntar på den första bilden på grunden, eller på den första höjningen (faktorn över 0,6 av skärmens).
    const steg = async (hojd) => { for (let i = 0; i < 400; i++) { if (await c.js(`(window.__logg||[]).some(([,x])=>{const [a,b]=String(x).split("/");return a/b>${hojd ? 0.6 : 0.5}})`)) return; await vanta(50); } throw new Error("ingen höjning"); };
    await gor({ c, steg, vanta, dolj, visa, oppna, storlek: (b, h) => c.cdp("Emulation.setDeviceMetricsOverride", { width: b, height: h, deviceScaleFactor: DPR, mobile: false }), hack: (ms) => c.js(`__hack(${ms})`), laddaOm: async () => { await c.cdp("Page.reload"); if (spel === "gruvan") { await startaGruvan(c); } } });
    for (let i = 0; i < s; i++) { await vanta(1000); if (spel === "hopp" && i % 2) await c.js(`(()=>{if(window.hopp?.lage()==="val")document.querySelectorAll(".hopp-block")[hoppRatt()]?.click()})()`); }
    const u = await c.js(`({logg:__logg,n:__n,tid:__nu,ss:sessionStorage.getItem("${NYCKEL}"),synlig:document.visibilityState})`);
    const grad = (x) => { const [a, b] = x.split("/").map(Number); return a / b; };
    const sist = grad(u.logg.at(-1)[1]), full = u.logg.find((l) => grad(l[1]) >= 0.999);
    console.log(`${namn.padEnd(34)} start ${grad(u.logg[0][1]).toFixed(2)}  slut ${sist.toFixed(2)}  full efter ${full ? (full[0] / 1000).toFixed(1) + " s" : "ALDRIG"}  (${(u.n / u.tid * 1000).toFixed(0)} b/s)  ${u.ss}`);
    if (process.env.V) console.log("   ", JSON.stringify(u.logg));
  } catch (e) { console.log(namn, "FEL", e.message); } finally { await c.stang(); srv.stang(); }
}
const FALL = {
  "1": ["1 ny flik"],
  "2a": ["2a öppnad i bakgrunden, 5 s", { bakgrund: true, gor: async ({ vanta, visa }) => { await vanta(5000); await visa(); } }],
  "2b": ["2b dold 5 s mitt i en höjning", { gor: async ({ steg, vanta, dolj, visa }) => { await steg(true); await vanta(700); await dolj(); await vanta(5000); await visa(); } }],
  "3a": ["3a omladdad efter 1,5 s", { gor: async ({ vanta, laddaOm }) => { await vanta(2000); await laddaOm(); } }],
  "3b": ["3b omladdad mitt i en höjning", { gor: async ({ steg, vanta, laddaOm }) => { await steg(true); await vanta(700); await laddaOm(); } }],
  "4a": ["4a 165 Hz", { hz: 165 }],
  "4b": ["4b 120-165 Hz, varierar", { hz: "vrr" }],
  "5a": ["5a ny storlek en gång mitt i", { gor: async ({ steg, vanta, storlek }) => { await steg(true); await vanta(700); await storlek(1700, 900); } }],
  "5b": ["5b ny storlek 8 gånger", { gor: async ({ steg, vanta, storlek }) => { for (let i = 0; i < 8; i++) { await vanta(1800); await storlek(1920 - 40 * (i % 2 ? 0 : 3), 953 - 10 * i); } } }],
  "6a": ["6a ett hack 300 ms efter 1,5 s", { gor: async ({ steg, vanta, hack }) => { await steg(false); await vanta(1500); await hack(300); } }],
  "6b": ["6b två hack i ett försök", { gor: async ({ steg, vanta, hack }) => { await steg(true); await vanta(600); await hack(300); await vanta(1000); await hack(300); } }],
};
for (let i = 0; i < Number(process.env.GANGER || 1); i++) for (const k of vilka && vilka !== "alla" ? vilka.split(",") : Object.keys(FALL)) await prov(...FALL[k]);
process.exit();
