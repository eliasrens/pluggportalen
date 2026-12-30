// Hamnar duken på skärmens rutnät? En provduk på samma plats och i samma storlek som spelets får ränder på en
// bildpunkt, och sidan fotas i skärmens egna bildpunkter. 1,00 = varje rand är hel, 0 = ränderna har flutit ihop (#980).
// En riktig skärm är ett helt antal bildpunkter, men ytan i CSS-bildpunkter blir då ofta ett brutet tal: 953 / 1,5 = 635,33.
// Gruvans yta får därför de måtten direkt.   node rutnat.mjs <rot>
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { kortval, starta } from "./chrome.mjs";
import { gruvStil, serva } from "./server.mjs";

const [rot] = process.argv.slice(2), mapp = mkdtempSync(join(tmpdir(), "rutnat-"));
const [flaggor, env] = kortval("nvidia"), srv = await serva(rot);
const PY = `import sys
from PIL import Image
im=Image.open(sys.argv[1]).convert("L"); x,w,h=map(int,sys.argv[2:]); im=im.crop((x,16,x+w-2,h-60)); w,h=im.size
def k(p): return min(sum(abs(p[i]-p[i+1]) for i in range(a,a+16))/16/255 for a in range(0,len(p)-17,8))
print("%.2f %.2f"%(k([im.getpixel((x,h//4)) for x in range(w//2)]),k([im.getpixel((w*11//20,y)) for y in range(h)])))`;
for (const [b, h, dpr] of [[1102, 768, 1], [1656, 953, 1], [1036, 767, 1.25], [1590, 954, 1.25], [1589, 953, 1.25], [970, 767, 1.5], [1524, 953, 1.5], [1523, 955, 1.5]]) {
  // Tätheten sätts med en flagga, som på en riktig skärm. Den emulerade (setDeviceMetricsOverride) räknar layouten i hela
  // CSS-bildpunkter och ger därför andra kanter.
  const c = await starta([...flaggor, `--force-device-scale-factor=${dpr}`, `--window-size=${Math.ceil(1920 / dpr)},${Math.ceil(1200 / dpr)}`], env);
  await c.cdp("Page.navigate", { url: `http://127.0.0.1:${srv.port}/preview/preview-gruvan-3d.html` });
  await new Promise((r) => setTimeout(r, 2500));
  const m = await c.js(`(async()=>{const s=document.createElement("style");s.textContent=${JSON.stringify(gruvStil(264 + b / dpr, h / dpr))};document.head.append(s);[...document.querySelectorAll("button")].find(b=>/starta/i.test(b.textContent))?.click();
    await new Promise(r=>setTimeout(r,3000));const k=document.querySelector(".adv-tre-duk"),p=document.createElement("canvas");p.className=k.className;p.style.cssText=k.style.cssText;p.width=k.width;p.height=k.height;
    const g=p.getContext("2d");g.fillStyle="#fff";g.fillRect(0,0,p.width,p.height);g.fillStyle="#000";for(let x=0;x<p.width/2;x+=2)g.fillRect(x,0,1,p.height);for(let y=0;y<p.height;y+=2)g.fillRect(p.width/2|0,y,p.width,1);
    k.after(p);p.style.zIndex=9;const r=k.getBoundingClientRect();return {duk:[k.width,k.height],x:r.x,y:r.y,width:r.width,height:r.height}})()`);
  await new Promise((r) => setTimeout(r, 400));
  const fil = join(mapp, "b.png"), s = await c.cdp("Page.captureScreenshot", { format: "png" });
  writeFileSync(fil, Buffer.from(s.data, "base64"));
  console.log(`yta ${b} × ${h} på skärmen, täthet ${dpr}: duk ${m.duk.join(" × ")}, sämsta kontrast i sidled och höjdled ${execFileSync("python3", ["-c", PY, fil, 264 * dpr, b, h].map(String), { encoding: "utf8" }).trim()}`);
  await c.stang();
}
srv.stang();
rmSync(mapp, { recursive: true, force: true });
process.exit();
