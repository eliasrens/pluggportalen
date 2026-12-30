// Vad kostar en bild på varje faktor? Mätt mitt i spelet, efter 700 ms jämn takt: rita och läs en bildpunkt (väntar på kortet).
import { kortval, starta } from "./chrome.mjs"; import { serva } from "./server.mjs";
const [rot, kort] = process.argv.slice(2);
const [flaggor, env] = kortval(kort);
const srv = await serva(rot), c = await starta([...flaggor, "--window-size=1920,953"], env);
await c.cdp("Page.navigate", { url: `http://127.0.0.1:${srv.port}/preview/preview-havshoppet.html?tabell=5` });
await new Promise((r) => setTimeout(r, 1800));
for (const vid of ["tidigt", "efter 6 s"]) {
  console.log(kort, vid, await c.js(`new Promise(k=>requestAnimationFrame(()=>{const t=hopp.scen.tre,r=t.renderer,gl=r.getContext(),y=hopp.scen.bana.kam.yta,px=new Uint8Array(4),ut=[],f0=r.getPixelRatio();
  for(const f of [.5651,1,1.5,2]){const s=performance.now();r.setDrawingBufferSize(y.bredd,y.hojd,f);const m=[];for(let i=0;i<5;i++){const a=performance.now();r.render(t.scen,t.kamera);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);m.push(+(performance.now()-a).toFixed(1))}ut.push(f+": "+m.join(" ")+" (allt "+(performance.now()-s).toFixed(0)+")")}
  r.setDrawingBufferSize(y.bredd,y.hojd,f0);r.render(t.scen,t.kamera);k(ut.join(" | "))}))`));
  await new Promise((r) => setTimeout(r, 6000));
}
await c.stang(); srv.stang(); process.exit();
