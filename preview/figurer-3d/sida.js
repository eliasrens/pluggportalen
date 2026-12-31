// Förhandsvisningen av figurerna i 3D (#1030): knapparna, dagens bilder och ritningen. En enda WebGL-duk ritar alla vyer,
// och varje vy får sin bild kopierad till en egen 2D-duk.

import { avatarMarkup } from "../../src/avatars.js";
import { avatarBakMarkup } from "../../src/avatar-bak/avatar-bak.js";
import { harWebGL, laddaThree } from "../../src/tre/tre-ladda.js";
import { byggFigur, byggSak } from "./figur.js";
import { KATT } from "./katt.js";
import { PALL, SANG } from "./mobler.js";
import { PINGVIN } from "./pingvin.js";
import { RAV } from "./rav.js";
import { RORELSER } from "./rorelser.js";

const FIGURER = { rav: RAV, katt: KATT, pingvin: PINGVIN };
const PLAGG = { keps: "Keps", parlhalsband: "Pärlhalsband" };
const VYER = [["Framifrån", 0], ["Från sidan", 90], ["Bakifrån", 180]];
const G = Math.PI / 180;
// Rutan är 176 av bildens mått hög, och golvet ligger 16 ovanför dess nederkant.
const HOJD = 176, MITT = 72, AVSTAND = 620;
/** Sängen är längre än rutan: visa den snett uppifrån och lite mindre. */
const SCEN = { sova: { vrid: 50, upp: 42, zoom: 0.74, mitt: 46 }, annars: { vrid: 0, upp: 0, zoom: 1, mitt: MITT } };

const $ = (id) => document.getElementById(id);
const fraga = new URLSearchParams(location.search);
const val = {
  figur: fraga.get("figur") in FIGURER ? fraga.get("figur") : "rav",
  rorelse: fraga.get("rorelse") in RORELSER ? fraga.get("rorelse") : "sta",
  klader: new Set((fraga.get("klader") || "").split(",").filter((id) => id in PLAGG)),
  vrid: Number(fraga.get("vrid") ?? 30) || 0,
  upp: 0,
};
const frusen = fraga.has("tid") ? Number(fraga.get("tid")) : null;

function knappar(id, alla, vald, klick) {
  for (const [nyckel, namn] of Object.entries(alla)) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = namn;
    b.addEventListener("click", () => { klick(nyckel); visa(); });
    $(id).append(b);
    vantar.push(() => b.setAttribute("aria-pressed", String(vald(nyckel))));
  }
}
const vantar = [];
knappar("figur", { rav: "Räven", katt: "Katten", pingvin: "Pingvinen" }, (n) => n === val.figur, (n) => { val.figur = n; });
knappar("rorelse", RORELSER, (n) => n === val.rorelse, (n) => { val.rorelse = n; });
knappar("klader", PLAGG, (n) => val.klader.has(n), (n) => { val.klader.has(n) ? val.klader.delete(n) : val.klader.add(n); });

const dukar = VYER.map(([namn, grader]) => {
  const s = document.createElement("section");
  s.innerHTML = `<h2>${namn}</h2><div class="par"><div><span class="titel">I dag</span><div class="ruta" data-bild="${grader}"></div></div>
    <div><span class="titel">I 3D</span><div class="ruta"><canvas role="img" aria-label="Figuren i 3D, ${namn.toLowerCase()}"></canvas></div></div></div>
    ${grader === 90 ? "<small>I dag finns ingen bild från sidan. Spelen visar bilden framifrån.</small>" : ""}`;
  $("vyer").append(s);
  return { canvas: s.querySelector("canvas"), vrid: () => grader, upp: () => 0 };
});
dukar.unshift({ canvas: $("snurr"), vrid: () => val.vrid, upp: () => val.upp });

const bakifran = (grader) => Math.cos(grader * G) < -0.01;
let snurrBak = null;
/** Dagens bilder. Den stora byter till baksidan när 3D-figuren har vänt ryggen till, som i spelen. */
function dagens(baraSnurr = false) {
  const plagg = [...val.klader], id = FIGURER[val.figur].matt.id;
  snurrBak = bakifran(val.vrid);
  for (const ruta of document.querySelectorAll("[data-bild]")) {
    if (baraSnurr && ruta.dataset.bild !== "snurr") continue;
    const bak = ruta.dataset.bild === "snurr" ? snurrBak : bakifran(Number(ruta.dataset.bild));
    ruta.innerHTML = bak ? avatarBakMarkup(id, plagg) : avatarMarkup(id, plagg);
  }
}

let byt = () => {};
function visa() {
  for (const f of vantar) f();
  dagens();
  byt();
}

function snurra() {
  const c = $("snurr");
  let sist = null;
  c.addEventListener("pointerdown", (e) => { sist = [e.clientX, e.clientY]; c.setPointerCapture(e.pointerId); });
  c.addEventListener("pointermove", (e) => {
    if (!sist) return;
    val.vrid += (e.clientX - sist[0]) * 0.6;
    if (e.pointerType === "mouse") val.upp = Math.min(60, Math.max(-10, val.upp + (e.clientY - sist[1]) * 0.4));
    sist = [e.clientX, e.clientY];
  });
  for (const slut of ["pointerup", "pointercancel"]) c.addEventListener(slut, () => { sist = null; });
  c.addEventListener("keydown", (e) => {
    const steg = { ArrowLeft: [-15, 0], ArrowRight: [15, 0], ArrowUp: [0, 10], ArrowDown: [0, -10] }[e.key];
    if (!steg) return;
    e.preventDefault();
    val.vrid += steg[0];
    val.upp = Math.min(60, Math.max(-10, val.upp + steg[1]));
  });
}

async function starta() {
  if (!harWebGL()) throw new Error("webbläsaren saknar WebGL");
  const T = await laddaThree();
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  const scen = new T.Scene(), stativ = new T.Group();
  const kamera = new T.PerspectiveCamera((2 * Math.atan(HOJD / 2 / AVSTAND)) / G, 140 / HOJD, 200, 1200);
  // Dagsljuset i 3D-rummet (rum-ljus.js), lite svagare så att pälsen får bildens färg.
  const himmel = new T.HemisphereLight(0xffffff, 0xe4dcd6, 2.2), sol = new T.DirectionalLight(0xfff6e6, 2);
  sol.position.set(3.5, 8, 9);
  scen.add(himmel, sol, stativ);
  const mobler = { sitta: byggSak(T, PALL), sova: byggSak(T, SANG) };
  stativ.add(...Object.values(mobler));
  const figurer = {};
  let figur = null;

  byt = () => {
    if (figur) figur.grupp.visible = false;
    figur = figurer[val.figur] ??= byggFigur(T, FIGURER[val.figur]);
    if (!figur.grupp.parent) stativ.add(figur.grupp);
    figur.grupp.visible = true;
    for (const id of Object.keys(PLAGG)) figur.kla(id, val.klader.has(id));
    for (const [namn, sak] of Object.entries(mobler)) sak.visible = namn === val.rorelse;
    ritaAlla(performance.now(), true);
    const ritanrop = figur.grupp.children.filter((o) => (o.isMesh && o.visible)).length;
    window.prov = { ...val, klader: [...val.klader], ritanrop, trianglar: figur.trianglar(), three: { ...renderer.info.render } };
    $("matt").textContent = `Figuren ritas med ${ritanrop} ritanrop (högst 6) och ${figur.trianglar().toLocaleString("sv-SE")} trianglar.`;
  };

  const syns = new Set(dukar);
  const titt = new IntersectionObserver((lista) => lista.forEach((e) => {
    const d = dukar.find((q) => q.canvas === e.target);
    e.isIntersecting ? syns.add(d) : syns.delete(d);
  }));
  dukar.forEach((d) => titt.observe(d.canvas));

  let forra = 0;
  function ritaAlla(nu, tvinga = false) {
    if (!tvinga && nu - forra < 30) return; // drygt 30 bilder i sekunden räcker här
    forra = nu;
    figur.rita(val.rorelse, frusen ?? nu / 1000);
    if (bakifran(val.vrid) !== snurrBak) dagens(true);
    const s = SCEN[val.rorelse] ?? SCEN.annars;
    for (const d of tvinga ? dukar : syns) {
      const ruta = d.canvas.getBoundingClientRect(), t = Math.min(2, devicePixelRatio || 1);
      const b = Math.round(ruta.width * t), h = Math.round(ruta.height * t);
      if (!b || !h) continue;
      if (d.canvas.width !== b || d.canvas.height !== h) Object.assign(d.canvas, { width: b, height: h });
      renderer.setSize(b, h, false);
      stativ.rotation.y = (d.vrid() + s.vrid) * G;
      const upp = (d.upp() + s.upp) * G;
      kamera.zoom = s.zoom;
      kamera.position.set(0, s.mitt + AVSTAND * Math.sin(upp), AVSTAND * Math.cos(upp));
      kamera.lookAt(0, s.mitt, 0);
      kamera.updateProjectionMatrix();
      renderer.render(scen, kamera);
      const g = d.canvas.getContext("2d");
      g.clearRect(0, 0, b, h);
      g.drawImage(renderer.domElement, 0, 0, b, h);
    }
  }
  snurra();
  visa();
  (function rulla(nu) { ritaAlla(nu); requestAnimationFrame(rulla); })(performance.now());
  window.klar = true;
}

visa();
starta().catch((e) => {
  $("fel").hidden = false;
  $("fel").textContent = `3D-figurerna kunde inte visas: ${e.message}`;
});
