// Hackar det när skärpan ändras? Varje storleksbyte på duken och varje mätning, med den längsta bildrutan (#980).
//   [S=12] [GANGER=3] [HACK=1] node hack.mjs <rot> <nvidia|intel|mjuk> [hopp|gruvan]
// Fungerar på koden före och efter, så att ett hopp går att jämföra med de vanliga stegen. I Gruvan går figuren hela tiden.
// HACK=1 låser stegen: processorn är upptagen 300 ms två gånger mitt i den första höjningen.
import { kortval, starta } from "./chrome.mjs";
import { gruvStil, serva } from "./server.mjs";

const [rot, kort, spel = "hopp"] = process.argv.slice(2), gruvan = spel === "gruvan", S = Number(process.env.S || 12);
const [flaggor, env] = kortval(kort), srv = await serva(rot), vanta = (ms) => new Promise((r) => setTimeout(r, ms));
const langst = (g) => Math.max(0, ...g.map((x) => x.ms)).toFixed(0);

async function varv(nr) {
  const c = await starta([...flaggor, "--window-size=1920,953"], env);
  await c.cdp("Emulation.setDeviceMetricsOverride", { width: 1920, height: 953, deviceScaleFactor: 1, mobile: false });
  await c.cdp("Page.addScriptToEvaluateOnNewDocument", { source: `(()=>{window.__matt=[];window.__rutor=[];let ruta=0,forra=0;
    const p=WebGL2RenderingContext.prototype,las=p.readPixels;p.readPixels=function(...a){las.apply(this,a);const nu=performance.now();if(__matt.at(-1)?.ruta!==ruta)__matt.push({ruta,ms:[]});else __matt.at(-1).ms.push(nu-forra);forra=nu};
    const o=requestAnimationFrame.bind(window);const t=(nu)=>{ruta=nu;const k=document.querySelector(".hopp-duk,.adv-tre-duk");if(k&&k.clientWidth)__rutor.push([nu,k.width]);o(t)};o(t);
    ${gruvan ? `document.addEventListener("DOMContentLoaded",()=>{const s=document.createElement("style");s.textContent=${JSON.stringify(gruvStil(1920, 953))};document.head.append(s)})` : ""}})()` });
  await c.cdp("Page.navigate", { url: `http://127.0.0.1:${srv.port}/preview/${gruvan ? "preview-gruvan-3d.html" : "preview-havshoppet.html?tabell=3"}` });
  if (gruvan) { await vanta(2000); await c.js(`[...document.querySelectorAll("button")].find(b=>/starta/i.test(b.textContent))?.click()`); }
  const tangent = (key, ner) => c.cdp("Input.dispatchKeyEvent", { type: ner ? "keyDown" : "keyUp", key, code: key, windowsVirtualKeyCode: { ArrowUp: 38, ArrowLeft: 37, ArrowRight: 39 }[key] });
  if (gruvan) await tangent("ArrowUp", true);
  let hackat = !process.env.HACK;
  for (const slut = Date.now() + S * 1000, i = { n: 0 }; Date.now() < slut; i.n++) {
    if (!hackat && await c.js("__rutor.some(([,b])=>b>1000)")) {
      hackat = true;
      for (let k = 0; k < 2; k++) { await vanta(600); await c.js("(()=>{const s=performance.now();while(performance.now()-s<300);window.__hackat=(window.__hackat||[]).concat(performance.now())})()"); }
    }
    if (gruvan && i.n % 10 === 0) { const t = i.n % 20 ? "ArrowLeft" : "ArrowRight"; await tangent(t, true); await vanta(250); await tangent(t, false); }
    await vanta(100);
  }
  const { matt, rutor, egna } = await c.js("({matt:__matt,rutor:__rutor,egna:window.__hackat||[]})");
  const noll = rutor[0][0], glapp = rutor.slice(1).map(([nu, bredd], i) => ({ nu, bredd, forr: rutor[i][1], ms: nu - rutor[i][0] }));
  const egen = (x) => egna.some((t) => Math.abs(x.nu - t) < 400), nara = (t, x) => x.nu >= t - 20 && x.nu < t + 200 && !egen(x);
  const byten = glapp.filter((x) => x.bredd !== x.forr && x.nu - noll > 600);
  const grupper = [];
  for (const m of matt) (m.ruta - (grupper.at(-1)?.slut ?? -1e9) < 60 ? grupper.at(-1) : (grupper.push({ start: m.ruta, ms: [] }), grupper.at(-1))).slut = (grupper.at(-1).ms.push(...m.ms), m.ruta);
  const rader = [
    ...byten.map((x) => [x.nu, `duken ${x.forr} → ${x.bredd}, längsta bildruta ${langst(glapp.filter((y) => nara(x.nu, y)))} ms`]),
    ...grupper.map((g) => [g.start - 0.1, `mätning, ${g.ms.length} tider: ${g.ms.map((v) => v.toFixed(1)).join(" ")}, längsta bildruta ${langst(glapp.filter((y) => y.nu > g.start && y.nu <= g.slut + 20 && !egen(y)))} ms`]),
    ...egna.map((t) => [t, "hack, 300 ms, av skriptet"]),
  ].sort((a, b) => a[0] - b[0]);
  console.log(`${kort} ${spel}, varv ${nr}: slut ${rutor.at(-1)[1]}`);
  for (const [t, text] of rader) console.log(`  ${((t - noll) / 1000).toFixed(1).padStart(5)} s  ${text}`);
  const ovrigt = glapp.filter((x) => x.nu - noll > 1000 && !egen(x) && !byten.some((y) => nara(y.nu, x)) && !grupper.some((g) => x.nu > g.start && x.nu <= g.slut + 20));
  console.log(`         i övrigt, efter 1 s: längsta bildruta ${langst(ovrigt)} ms`);
  await c.stang();
}
for (let i = 1; i <= Number(process.env.GANGER || 1); i++) await varv(i).catch((e) => console.log(`varv ${i} FEL`, e.message));
srv.stang();
process.exit();
