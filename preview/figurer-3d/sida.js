// Förhandsvisningen av figurerna i 3D (#1032): valen, dagens bilder bredvid och ritningen. En enda WebGL-duk ritar alla
// vyer, och varje vy får sin bild kopierad till en egen 2D-duk.
//
// Sidan ritar bara när något har ändrats. Med fast tid (?tid=) blir det en bild per ändring, annars ritas det när
// figurens stega() svarar true. En dold sida ritar inget.
//
// Till skript och skärmbilder:
//   window.klar                          true när sidan är ritad
//   window.prov                          valen, ritanropen och trianglarna för det som visas nu
//   await window.matSiluett(id, val)     { id, fram, bak, … } i procent. val = { klader, enkel }
//   await window.matAlla(val)            samma för alla registrerade figurer
//   await window.bildkarta(val)          lägger en karta över många figurer sist på sidan, se karta.js
//   await window.matFart(val), matMinne(50)   farten och minnet, se fart.js

import { avatarKonstKlar, avatarMarkup, avatarName, avatarSvg, characterSvg } from "../../src/avatars.js";
import { avatarBakMarkup } from "../../src/avatar-bak/avatar-bak.js";
import { getItem } from "../../src/shop-items.js";
import { RORELSER, skapaFigur } from "../../src/figur3d/figur3d.js";
import { REGISTER, STANDARD, figurLaddare } from "../../src/figur3d/register.js";
import { harWebGL, laddaThree } from "../../src/tre/tre-ladda.js";
import { byggProv } from "./fart.js";
import { byggKarta } from "./karta.js";
import { jamfor, lasDagens, lasDuk } from "./matning.js";
import { PALL, SANG, STOL, byggSak } from "./mobler.js";

const PLATSER = { hatt: "Hatt", ansikte: "Ansikte", hals: "Hals", hand: "Hand", rygg: "Rygg" };
const SITSAR = { pall: "Pall", stol: "Stol med ryggstöd" };
const FORMER = { hel: "Hela formen", enkel: "Enklare form" };
const VYER = [["Framifrån", 0], ["Från sidan", 90], ["Bakifrån", 180]];
const G = Math.PI / 180;
// Rutan är 2,2 meter hög (176 av bildens mått), och golvet ligger 0,2 ovanför dess nederkant.
const HOJD = 2.2, MITT = 0.9, AVSTAND = 7.75, BILDENS_GOLV = 116;
/** Sängen är längre än rutan: visa den snett uppifrån och lite mindre. */
const SCEN = { sova: { vrid: 50, upp: 42, zoom: 0.74, mitt: 0.575 }, annars: { vrid: 0, upp: 0, zoom: 1, mitt: MITT } };

const $ = (id) => document.getElementById(id);
const fraga = new URLSearchParams(location.search);
/** Allt som går att välja: figurerna, och robotens senare steg som "robot-2" och "robot-kraft". */
const FIGURER = Object.fromEntries(Object.keys(REGISTER.figurer).map((id) => [id, { avatarId: id }]));
for (const [id, senare] of Object.entries(REGISTER.utveckling)) for (const steg of Object.keys(senare)) {
  FIGURER[`${id}-${steg}`] = { avatarId: id, evo: steg === "2" ? { stage: 2 } : { stage: 3, branch: steg } };
}
const figurnamn = (nyckel) => { const { avatarId, evo } = FIGURER[nyckel]; return evo ? characterSvg(avatarId, evo).match(/aria-label="([^"]*)"/)[1] : avatarName(avatarId); };
const plats = Object.fromEntries(await Promise.all(Object.entries(REGISTER.plagg).map(async ([id, ladda]) => [id, (await ladda()).recept.plats])));
await avatarKonstKlar(); // säsongens figurer och plagg

const val = {
  figur: fraga.get("figur") in FIGURER ? fraga.get("figur") : STANDARD,
  rorelse: fraga.get("rorelse") in RORELSER ? fraga.get("rorelse") : "sta",
  klader: {}, // plats → id
  form: fraga.has("enkel") ? "enkel" : "hel",
  sits: fraga.has("stol") ? "stol" : "pall",
  vrid: Number(fraga.get("vrid") ?? 30) || 0,
  upp: Number(fraga.get("upp") ?? 0) || 0,
};
for (const id of (fraga.get("klader") || "").split(",")) if (id in plats) val.klader[plats[id]] = id;
const frusen = fraga.has("tid") ? Number(fraga.get("tid")) : null;
const burna = () => Object.values(val.klader).filter(Boolean);
const namnPa = (id) => getItem(id)?.name ?? id;

const vantar = [];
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
knappar("figur", Object.fromEntries(Object.keys(FIGURER).map((id) => [id, figurnamn(id)])), (n) => n === val.figur, (n) => { val.figur = n; });
knappar("rorelse", RORELSER, (n) => n === val.rorelse, (n) => { val.rorelse = n; });
knappar("form", FORMER, (n) => n === val.form, (n) => { val.form = n; });
knappar("sits", SITSAR, (n) => n === val.sits, (n) => { val.sits = n; val.rorelse = "sitta"; });
for (const [p, namn] of Object.entries(PLATSER)) {
  const etikett = document.createElement("label"), lista = document.createElement("select");
  lista.add(new Option("Inget", ""));
  for (const id of Object.keys(plats)) if (plats[id] === p) lista.add(new Option(namnPa(id), id));
  lista.disabled = lista.length === 1;
  lista.addEventListener("change", () => { val.klader[p] = lista.value; visa(); });
  etikett.append(namn, lista);
  $("klader").append(etikett);
  vantar.push(() => { lista.value = val.klader[p] ?? ""; });
}

const dukar = VYER.map(([namn, grader]) => {
  const s = document.createElement("section");
  s.innerHTML = `<h2>${namn}</h2><div class="par"><div><span class="titel">I dag</span><div class="ruta" data-bild="${grader}"></div></div>
    <div><span class="titel">I 3D</span><div class="ruta"><canvas role="img" aria-label="Figuren i 3D, ${namn.toLowerCase()}"></canvas></div></div></div>
    <small data-lik="${grader}">${grader === 90 ? "I dag finns ingen bild från sidan. Spelen visar bilden framifrån." : ""}</small>`;
  $("vyer").append(s);
  return { canvas: s.querySelector("canvas"), vrid: () => grader, upp: () => 0 };
});
dukar.unshift({ canvas: $("snurr"), vrid: () => val.vrid, upp: () => val.upp });

const bakifran = (grader) => Math.cos(grader * G) < -0.01;
/** Dagens bild. De senare stegen har ingen baksida: då är den tom. */
function markup(nyckel, plagg, bak) {
  const { avatarId, evo } = FIGURER[nyckel];
  if (evo) return bak ? "" : avatarMarkup(avatarId, plagg).replace(avatarSvg(avatarId), characterSvg(avatarId, evo));
  return bak ? avatarBakMarkup(avatarId, plagg) : avatarMarkup(avatarId, plagg);
}
let snurrBak = null;
/** Dagens bilder. Den stora byter till baksidan när 3D-figuren har vänt ryggen till, som i spelen. */
function dagens(baraSnurr = false) {
  snurrBak = bakifran(val.vrid);
  for (const ruta of document.querySelectorAll("[data-bild]")) {
    if (baraSnurr && ruta.dataset.bild !== "snurr") continue;
    ruta.innerHTML = markup(val.figur, burna(), ruta.dataset.bild === "snurr" ? snurrBak : bakifran(Number(ruta.dataset.bild)));
  }
}

let byt = () => {}, ritaOm = () => {};
function visa() {
  for (const f of vantar) f();
  dagens();
  byt();
}

function snurra() {
  const c = $("snurr");
  let sist = null;
  const luta = (v) => { val.upp = Math.min(60, Math.max(-10, val.upp + v)); };
  c.addEventListener("pointerdown", (e) => { sist = [e.clientX, e.clientY]; c.setPointerCapture(e.pointerId); });
  c.addEventListener("pointermove", (e) => {
    if (!sist) return;
    val.vrid += (e.clientX - sist[0]) * 0.6;
    if (e.pointerType === "mouse") luta((e.clientY - sist[1]) * 0.4);
    sist = [e.clientX, e.clientY];
    ritaOm(dukar[0]);
  });
  for (const slut of ["pointerup", "pointercancel"]) c.addEventListener(slut, () => { sist = null; });
  c.addEventListener("keydown", (e) => {
    const steg = { ArrowLeft: [-15, 0], ArrowRight: [15, 0], ArrowUp: [0, 10], ArrowDown: [0, -10] }[e.key];
    if (!steg) return;
    e.preventDefault();
    val.vrid += steg[0];
    luta(steg[1]);
    ritaOm(dukar[0]);
  });
}

function felet(text) {
  $("fel").hidden = !text;
  $("fel").textContent = text ? `3D-figuren kan inte visas: ${text}` : "";
}

async function starta() {
  if (!harWebGL()) throw new Error("webbläsaren saknar WebGL");
  const T = await laddaThree();
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  const scen = new T.Scene(), stativ = new T.Group();
  const kamera = new T.PerspectiveCamera((2 * Math.atan(HOJD / 2 / AVSTAND)) / G, 140 / 176, 2.5, 15);
  // Dagsljuset i 3D-rummet (rum-ljus.js), lite svagare så att pälsen får bildens färg.
  const himmel = new T.HemisphereLight(0xffffff, 0xe4dcd6, 2.2), sol = new T.DirectionalLight(0xfff6e6, 2);
  sol.position.set(3.5, 8, 9);
  scen.add(himmel, sol, stativ);
  const mobler = { pall: byggSak(T, PALL), stol: byggSak(T, STOL), sova: byggSak(T, SANG) };
  stativ.add(...Object.values(mobler));
  /** Möbeln som hör till rörelsen, eller undefined. */
  const mobelTill = (rorelse, sits = val.sits) => mobler[rorelse === "sitta" ? sits : rorelse];
  let figur = null, visad = null, bytNr = 0;

  /** Dagens bild har luft under fötterna: höjden där bildens fötter är, så att figurerna går att lägga på varandra. */
  async function fothojd(id) {
    const { golv } = (await figurLaddare(FIGURER[id].avatarId, FIGURER[id].evo)()).recept.matt;
    return (BILDENS_GOLV - golv) / 80;
  }

  /** Klar när sidan syns. */
  const synlig = () => new Promise((klar) => {
    const titta = () => { if (document.hidden) return; document.removeEventListener("visibilitychange", titta); klar(); };
    document.addEventListener("visibilitychange", titta);
    titta();
  });

  byt = async () => {
    const nr = ++bytNr;
    if (!figur || visad !== val.figur || frusen !== null) {
      figur?.slapp();
      visad = val.figur;
      figur = skapaFigur(T, { ...FIGURER[visad], avatarItems: burna(), rorelse: val.rorelse, enkel: val.form === "enkel" });
      const ny = figur;
      stativ.add(ny.grupp);
      ny.grupp.position.y = await fothojd(visad);
    } else {
      figur.satEnkel(val.form === "enkel");
      figur.kla(burna());
    }
    if (nr !== bytNr) return; // ett nyare val är på väg
    const { visas, saknas } = await figur.klar;
    await synlig();
    if (nr !== bytNr) return;
    felet(visas ? "" : `${saknas.map(namnPa).join(", ")} saknas. Den platta bilden visas i stället.`);
    if (!visas) return rita(dukar);
    figur.satRorelse(val.rorelse);
    figur.stega(frusen ?? 0);
    for (const sak of Object.values(mobler)) sak.visible = sak === mobelTill(val.rorelse);
    rita(dukar);
    const ritanrop = renderer.info.render.calls - (mobelTill(val.rorelse) ? 1 : 0), trianglar = figur.trianglar();
    window.prov = { ...val, klader: burna(), ritanrop, trianglar };
    $("matt").textContent = `Figuren ritas med ${ritanrop} ritanrop (högst 6) och ${trianglar.toLocaleString("sv-SE")} trianglar.`;
    window.klar = true;
    rulla();
  };

  function ritaVy(duk, b, h, vrid, upp, s) {
    renderer.setSize(b, h, false);
    stativ.rotation.y = (vrid + s.vrid) * G;
    const vinkel = (upp + s.upp) * G;
    const mal = s.mal ? new T.Vector3(...s.mal).applyAxisAngle(new T.Vector3(0, 1, 0), stativ.rotation.y) : new T.Vector3(0, s.mitt, 0);
    kamera.zoom = s.zoom;
    kamera.position.set(mal.x, mal.y + AVSTAND * Math.sin(vinkel), mal.z + AVSTAND * Math.cos(vinkel));
    kamera.lookAt(mal);
    kamera.updateProjectionMatrix();
    renderer.render(scen, kamera);
    if (duk.width !== b || duk.height !== h) Object.assign(duk, { width: b, height: h });
    const g = duk.getContext("2d");
    g.clearRect(0, 0, b, h);
    g.drawImage(renderer.domElement, 0, 0, b, h);
  }

  function rita(vilka) {
    if (bakifran(val.vrid) !== snurrBak) dagens(true);
    for (const d of vilka) {
      const ruta = d.canvas.getBoundingClientRect(), t = Math.min(2, devicePixelRatio || 1);
      const b = Math.round(ruta.width * t), h = Math.round(ruta.height * t);
      if (b && h) ritaVy(d.canvas, b, h, d.vrid(), d.upp(), SCEN[val.rorelse] ?? SCEN.annars);
    }
  }

  window.matSiluett = async (id, { klader = [], enkel = false } = {}) => {
    const matt = skapaFigur(T, { ...FIGURER[id], avatarItems: klader, lugnt: true, enkel });
    const { visas, saknas } = await matt.klar;
    if (!visas) return { id, saknas };
    matt.grupp.position.y = await fothojd(id);
    const ut = { id, trianglar: matt.trianglar() }, duk = document.createElement("canvas"), plan = $("matplan");
    for (const [namn, grader] of [["fram", 0], ["bak", 180]]) {
      plan.innerHTML = markup(id, klader, grader === 180);
      if (!plan.firstElementChild) { ut[namn] = null; continue; } // ingen bild att jämföra med
      const bild = await lasDagens(plan.firstElementChild);
      const andra = stativ.children.filter((o) => o.visible);
      for (const o of andra) o.visible = false;
      stativ.add(matt.grupp);
      ritaVy(duk, 280, 352, grader, 0, SCEN.annars);
      matt.grupp.removeFromParent();
      for (const o of andra) o.visible = true;
      const { siluett, farg } = jamfor(lasDuk(duk), bild);
      Object.assign(ut, { [namn]: siluett, [`farg${namn === "fram" ? "Fram" : "Bak"}`]: farg });
    }
    plan.replaceChildren();
    matt.slapp();
    return ut;
  };
  window.matAlla = async (o) => {
    const ut = [];
    for (const id of Object.keys(FIGURER)) ut.push(await window.matSiluett(id, o));
    return ut;
  };
  /** En bild på en figur till kartan: dagens bild, eller 3D-figuren i en rörelse vid tiden t. */
  async function kartbild(id, { grader, dag, rorelse = "sta", t = 0, klader = [], enkel = false, upp = 0, huvudet = false, sits, ...kamera }, b, h) {
    const duk = document.createElement("canvas");
    if (dag) {
      $("matplan").innerHTML = markup(id, klader, bakifran(grader));
      const skala = Math.max(1, Math.ceil(b / 280));
      Object.assign(duk, { width: 280 * skala, height: 352 * skala });
      const bild = $("matplan").firstElementChild;
      if (bild) duk.getContext("2d").putImageData(new ImageData(await lasDagens(bild, skala), duk.width, duk.height), 0, 0);
      $("matplan").replaceChildren();
      return duk;
    }
    const ny = skapaFigur(T, { ...FIGURER[id], avatarItems: klader, rorelse, enkel });
    const { visas } = await ny.klar;
    if (!visas) return duk;
    ny.stega(t);
    ny.grupp.position.y = await fothojd(id);
    if (huvudet) { const m = ny.huvud(); kamera.mal = [m.x, m.y + ny.grupp.position.y, m.z]; }
    const fore = stativ.children.map((o) => [o, o.visible]);
    for (const [o] of fore) o.visible = o === mobelTill(rorelse, sits);
    stativ.add(ny.grupp);
    ritaVy(duk, b, h, grader, upp, { ...(SCEN[rorelse] ?? SCEN.annars), ...kamera });
    duk.ritanrop = renderer.info.render.calls - (mobelTill(rorelse, sits) ? 1 : 0);
    ny.slapp();
    for (const [o, syns] of fore) o.visible = syns;
    return duk;
  }
  window.bildkarta = (o) => byggKarta(kartbild, { figurer: Object.keys(FIGURER), namnPaFigur: figurnamn, ...o });
  Object.assign(window, byggProv({ T, renderer, scen, skapaFigur, FIGURER, plats }));
  $("mat").addEventListener("click", async () => {
    $("mat").disabled = true;
    const rader = await window.matAlla({ klader: burna(), enkel: val.form === "enkel" });
    $("matsvar").replaceChildren(...rader.map((r) => {
      const rad = document.createElement("tr");
      for (const v of [figurnamn(r.id), `${r.fram} %`, r.bak === null ? "ingen bild" : `${r.bak} %`, r.trianglar.toLocaleString("sv-SE")]) rad.insertCell().textContent = v;
      return rad;
    }));
    $("mattabell").hidden = false;
    $("mat").disabled = false;
  });
  $("mat").disabled = false;

  const syns = new Set(dukar), andrade = new Set();
  let bild = 0, forra = 0;
  /** Vyn d behöver ritas om fast figuren själv är stilla. */
  ritaOm = (d) => { andrade.add(d); rulla(); };
  function rulla() {
    if (!bild && figur && !document.hidden) bild = requestAnimationFrame(steg);
  }
  function steg(nu) {
    bild = 0;
    if (document.hidden) return; // börjar om när sidan syns igen
    if (frusen === null) {
      rulla();
      if (nu - forra < 30) return; // drygt 30 bilder i sekunden räcker här
      const rorSig = figur.stega(Math.min(0.1, (nu - forra) / 1000));
      forra = nu;
      if (val.rorelse === "hoppa" && figur.rorelse !== "hoppa") figur.satRorelse("hoppa"); // hoppa om och om igen
      if (rorSig) for (const d of syns) andrade.add(d);
    }
    if (andrade.size) rita(andrade);
    andrade.clear();
  }
  document.addEventListener("visibilitychange", rulla);
  const titt = new IntersectionObserver((lista) => lista.forEach((e) => {
    const d = dukar.find((q) => q.canvas === e.target);
    if (!e.isIntersecting) syns.delete(d);
    else if (!syns.has(d)) { syns.add(d); if (frusen === null) ritaOm(d); }
  }));
  // Första svaret kommer direkt, och då är vyn redan på väg att ritas.
  const matt = new Map(), storlek = new ResizeObserver((lista) => lista.forEach(({ target, contentRect: { width, height } }) => {
    const nu = `${width} ${height}`, fore = matt.get(target);
    matt.set(target, nu);
    if (fore && fore !== nu) ritaOm(dukar.find((q) => q.canvas === target));
  }));
  dukar.forEach((d) => { titt.observe(d.canvas); storlek.observe(d.canvas); });
  snurra();
  visa();
}

visa();
starta().catch((e) => felet(e.message));
