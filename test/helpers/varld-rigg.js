// ============================================================================
// Rigg för husvärlden (#1025): den riktiga pages-varld.js med kameran, gården, byn, kompishuset,
// skolan och grannbyn i node. Routerns adresser läses ur app.js. Datan, 3D-rummet och allt som
// bara ritar är utbytt. Klockan går bara när testet säger det.
//   const v = await skapaVarld();          före första import() av src-moduler. En gång per testfil
//   await v.starta("#/elev/rum");          ny sida på adressen, allt laddat och kameran stilla
//   const slapp = v.haller("getFarm");     laddningen väntar tills slapp() körs
//     getFarm, by, elev, grannby (eller "grannby:<klass>"),
//     rumkod, gardmodul och sasong (koden till 3D-rummet, gården och säsongen)
//   v.till("#/elev/gard");  v.bakat();     byter adress, som eleven
//   await v.vanta(100);                    så många ms går
//   await v.lugn();                        allt har laddat och kameran står still
//   v.klick("ut-btn");  v.tomter("grannby-lager")   → ["dani", "elsa"]
//   v.lage()  → { adress, niva, titel, rum, lager }   rum = antal öppna 3D-rum, lager = det som syns
// ============================================================================

import { register } from "node:module";
import { readFileSync } from "node:fs";
import { setTimeout as sov } from "node:timers/promises";
import "./gard-lage.js"; // gården är gömd, om testfilen inte slår på den (#1027)
import { El, Handelse } from "./prov-mini-dom.js";
import { installeraFirebaseStubbe } from "./firebase-stub-loader.js";

const SRC = new URL("../../src/", import.meta.url).href;
const V = "globalThis.__varld";

/** Modulerna som är utbytta. Resten är de riktiga filerna. */
const STUBBAR = {
  "data.js": `const v = ${V};
export const isLoggedIn = () => true, currentStudentId = () => "alva", getSession = () => ({ namn: "Alva" });
export const getStudentData = async () => { await v.vid("elev"); return { avatarId: "fox", avatarItems: [], ownedItems: [] }; };
export const getClasses = async () => v.klasser;
export const getOwnVillageOverview = async () => { await v.vid("by"); return v.elever["4a"]; };
export const getClassOverview = async (id) => { await v.vid("grannby"); await v.vid("grannby:" + id); return v.elever[id]; };
export const isHouseLocked = () => false, setHusLast = async () => {}, saveHusSkal = async () => {};`,
  "data-pet.js": `export const hatchReadyPets = async () => [];`,
  "data-farm.js": `export const getFarm = async () => { await ${V}.vid("getFarm"); return { gardenTier: 1, barnLevel: 1, barnSkin: null }; };`,
  "ui.js": `export * from "./ui-grund.js";
export const renderTopbar = async () => {};
export const flash = (text, fel) => { if (fel) ${V}.fel.push(text); };`,
  "art-items.js": `export const loadCollectionArt = async () => {}, itemSvg = () => "";`,
  "season-world.js": `export const applyCachedTheme = () => {}, mountVarldSasong = () => {};`,
  "varld-rum-wear.js": `export const mountWearTray = () => {};`,
  "varld-tradgard.js": `export const mountTradgard = () => ({ gardRita() {}, gardVisa: (n) => { ${V}.gardKnapp = n; } });`,
  "varld-odling.js": `export const mountOdling = () => ({ visa() {}, stang() {} });`,
  "gard-djur.js": `export const mountGardDjur = () => ({ refresh: async () => {} });`,
  "varld-foder.js": `export const mountFoder = () => ({ oppna() {}, stang() {} });`,
  "varld-lada-skin.js": `export const mountLadaSkin = () => ({ visa() {} });`,
  "varld-lada-verktyg.js": `export const mountLadaVerktyg = () => ({ visa() {} });`,
  "varld-gard-djurplats.js": `export const mountDjurplats = () => ({});`,
  "klasscenter/kc-by.js": `export const mountKlasscenterIBy = () => {};`,
  // Som rum-sida.js: stänger sig självt om det försvinner ur sidan, men bara om det satt där
  // vid någon bildruta.
  "rum3d/rum-sida.js": `export function oppnaRumSida({ lager }) {
  const sida = { lager, funnits: false, nyaKlader() {}, stang() { ${V}.rum.delete(sida); return Promise.resolve(); } };
  requestAnimationFrame(() => { sida.funnits = lager.isConnected; });
  ${V}.rum.add(sida);
  ${V}.oppningar++;
  return sida;
}`,
};

/** Kod som testet kan hålla, varje gång den hämtas och inte bara när filen läses första gången. */
const GRINDAR = { "./rum3d/rum-sida.js": "rumkod", "./season-world.js": "sasong", "./varld-gard-djurplats.js": "gardmodul" };

const TOMMA = new Set(["br", "img", "hr", "input"]);

export class VarldEl extends El {
  constructor(doc, tag) {
    super(doc, tag);
    this.style = { setProperty: (k, v) => { this.style[k] = v; } };
    this.dataset = new Proxy({}, {
      get: (_, k) => this.getAttribute(`data-${k}`) ?? undefined,
      set: (_, k, v) => { this.setAttribute(`data-${k}`, v); return true; },
    });
  }
  get content() { return this; }
  get offsetWidth() { return 800; }
  get offsetParent() { return this.parentNode; }
  get firstElementChild() { return this.children[0] || null; }
  get isConnected() { return this.ownerDocument.body.contains(this); }
  replaceWith(ny) { this.after(ny); this.remove(); }
  cloneNode() {
    const ny = new VarldEl(this.ownerDocument, this.tagName);
    ny._attrs = new Map(this._attrs);
    ny.className = this.className;
    return ny;
  }
  querySelectorAll(sel) {
    if (sel.startsWith(":scope > ")) return this.children.filter((c) => c.matches(sel.slice(9)));
    if (!sel.startsWith("#")) return super.querySelectorAll(sel);
    const ut = [];
    const ga = (n) => n.children.forEach((c) => { if (c.getAttribute("id") === sel.slice(1)) ut.push(c); ga(c); });
    ga(this);
    return ut;
  }
  set innerHTML(html) {
    this.replaceChildren();
    const stack = [this];
    for (const m of String(html).replace(/<!--[\s\S]*?-->/g, "").matchAll(/<(\/?)([a-z][\w-]*)((?:\s+[^\s=>/]+(?:="[^"]*")?)*)\s*(\/?)>|([^<]+)/gi)) {
      const topp = stack.at(-1);
      if (m[5] !== undefined) { topp.append(m[5]); continue; }
      if (m[1]) { if (stack.length > 1) stack.pop(); continue; }
      const barn = new VarldEl(this.ownerDocument, m[2]);
      for (const a of m[3].matchAll(/([^\s=]+)(?:="([^"]*)")?/g)) {
        if (a[1] === "hidden") barn.hidden = true;
        else barn.setAttribute(a[1], a[2] ?? "");
      }
      topp.append(barn);
      if (!m[4] && !TOMMA.has(m[2].toLowerCase())) stack.push(barn);
    }
  }
}

/**
 * Klockan: setTimeout och bildrutor i src/ går bara i vanta(), och den står still medan en fil läses på
 * riktigt. Annars hinner testet titta innan sidan har laddat när datorn är upptagen (#1025).
 */
function skapaKlocka() {
  let nu = 0, nr = 0;
  const ko = new Map();
  const satt = (fn, ms = 0) => { ko.set(++nr, { fn, nar: nu + Math.max(1, ms) }); return nr; };
  const bort = (id) => { ko.delete(id); };
  async function laddat() {
    for (const tak = performance.now() + 20000; ; await sov(1)) {
      for (let i = 0; i < 4; i++) await new Promise((r) => setImmediate(r));
      if (!klocka.laddar) return;
      if (performance.now() > tak) throw new Error("riggen: en import() blev aldrig klar");
    }
  }
  const klocka = {
    satt, bort, laddar: 0,
    async vanta(ms) {
      await laddat();
      for (const slut = nu + ms; ;) {
        const nasta = [...ko].filter(([, t]) => t.nar <= slut).sort((a, b) => a[1].nar - b[1].nar || a[0] - b[0])[0];
        if (!nasta) { nu = slut; return; }
        ko.delete(nasta[0]);
        nu = nasta[1].nar;
        nasta[1].fn(nu);
        await laddat();
      }
    },
  };
  return klocka;
}

/** Adressfältet med historik. hashchange kommer efteråt, som i webbläsaren. */
function skapaAdress(fonster) {
  let poster = [{ hash: "", state: null }], i = 0;
  const url = (h) => `http://prov.test/${h}`;
  const bytt = (fran) => {
    const till = poster[i].hash;
    if (fran === till) return;
    setImmediate(() => fonster.dispatchEvent(new Handelse("hashchange", { oldURL: url(fran), newURL: url(till) })));
  };
  const ga = (hash) => {
    const fran = poster[i].hash;
    if (hash === fran) return;
    poster = [...poster.slice(0, i + 1), { hash, state: null }];
    i++;
    bytt(fran);
  };
  return {
    nollstall(hash) { poster = [{ hash, state: null }]; i = 0; },
    location: {
      get hash() { return poster[i].hash; },
      set hash(h) { ga(h); },
      replace(h) { const fran = poster[i].hash; poster[i] = { hash: h, state: null }; bytt(fran); },
    },
    history: {
      get state() { return poster[i].state; },
      replaceState(state, _, h) { poster[i] = { hash: h ?? poster[i].hash, state }; },
      pushState(state, _, h) { poster = [...poster.slice(0, i + 1), { hash: h, state }]; i++; },
      back() { if (!i) return; const fran = poster[i].hash; i--; bytt(fran); },
    },
  };
}

export async function skapaVarld() {
  // Resorna till skolan och grannbyarna provas också när de är gömda i appen. varld-resor-egen-klass.test.js provar läget utan dem.
  globalThis.__PP_MELLAN_KLASSER ??= { grannbyar: true, besok: true };
  const klocka = skapaKlocka();
  const grindar = new Map(); // namn → { lofte, los }
  const elev = (id, namn, mer = {}) => ({ id, namn, avatarId: "fox", avatarItems: [], paletteId: "persika", ...mer });
  const v = globalThis.__varld = {
    klasser: [
      { id: "4a", name: "4A", studentIds: ["alva", "bilal", "cleo"] },
      { id: "4b", name: "4B", studentIds: ["dani", "elsa"] },
      { id: "4c", name: "4C", studentIds: ["finn"] },
    ],
    elever: {
      "4a": [elev("alva", "Alva"), elev("bilal", "Bilal"), elev("cleo", "Cleo")],
      "4b": [elev("dani", "Dani"), elev("elsa", "Elsa")],
      "4c": [elev("finn", "Finn")],
    },
    fel: [], rum: new Set(), oppningar: 0, gardKnapp: "hus", lugnt: false,
    vid: (namn) => grindar.get(namn)?.lofte,
    async ladda(fil, hamta) {
      await v.vid(GRINDAR[fil]);
      klocka.laddar++;
      try { return await hamta(); } finally { klocka.laddar--; }
    },
  };

  const doc = Object.assign(new El(null, "document"), { createElement: (t) => new VarldEl(doc, t), activeElement: null });
  doc.body = new VarldEl(doc, "body");
  doc.documentElement = new VarldEl(doc, "html");
  doc.getElementById = (id) => doc.body.querySelector(`#${id}`);
  doc.body.innerHTML = `<main id="app"></main>`;
  const fonster = new El(doc, "window");
  const adress = skapaAdress(fonster);
  Object.assign(fonster, { location: adress.location, history: adress.history, matchMedia: () => ({ matches: v.lugnt }) });
  Object.assign(globalThis, {
    document: doc, window: fonster, location: adress.location, history: adress.history, matchMedia: fonster.matchMedia,
    addEventListener() {}, setTimeout: klocka.satt, clearTimeout: klocka.bort,
    requestAnimationFrame: (fn) => klocka.satt(fn, 16), cancelAnimationFrame: klocka.bort,
    CustomEvent: Handelse, Event: Handelse, MouseEvent: Handelse,
  });

  installeraFirebaseStubbe();
  const krok = `const STUBBAR = ${JSON.stringify(STUBBAR)};
export async function load(url, ctx, next) {
  const kod = url.startsWith(${JSON.stringify(SRC)}) && STUBBAR[url.slice(${SRC.length})];
  if (kod) return { shortCircuit: true, format: "module", source: kod };
  const svar = await next(url, ctx);
  if (url !== ${JSON.stringify(`${SRC}pages-varld.js`)}) return svar;
  // Varje import() i pages-varld.js går via v.ladda: den kan hållas, och klockan väntar in den.
  const hittade = new Set();
  const source = new TextDecoder().decode(svar.source).replace(/\\bimport\\("([^"]+)"\\)/g, (kod, fil) => {
    hittade.add(fil);
    return '${V}.ladda("' + fil + '", () => ' + kod + ")";
  });
  for (const fil of ${JSON.stringify(Object.keys(GRINDAR))}) if (!hittade.has(fil)) throw new Error("riggen hittar inte importen av " + fil);
  return { ...svar, source };
}`;
  register(`data:text/javascript,${encodeURIComponent(krok)}`);

  // Routern: adresserna ur app.js, och som där hoppas en adress över om eleven redan har bytt igen.
  const { pageElevVarld } = await import("../../src/pages-varld.js");
  const { visar } = await import("../../src/gamemode-visibility.js");
  // "/elev/skolan": () => (visar("grannbyar") ? pageElevVarld("skola") : go("#/elev/by"))   eller bara pageElevVarld("hus")
  const rutter = new Map([...readFileSync(new URL("../../src/app.js", import.meta.url), "utf8")
    .matchAll(/"(\/elev\/\w+)": \(\) => (?:\(visar\("(\w+)"\) \? )?pageElevVarld\("(\w+)"\)(?: : go\("([^"]+)"\)\))?/g)]
    .map(([, vag, del, niva, annars]) => [`#${vag}`, { del, niva, annars }]));
  const app = doc.getElementById("app");
  let seq = 0;
  async function router() {
    const min = ++seq;
    await Promise.resolve();
    if (min !== seq) return;
    const rutt = rutter.get(adress.location.hash.split("?")[0]);
    if (rutt?.del && !visar(rutt.del)) return void (adress.location.hash = rutt.annars);
    if (rutt) return pageElevVarld(rutt.niva);
    app.innerHTML = `<div class="annan-sida"></div>`;
  }
  fonster.addEventListener("hashchange", router);

  return Object.assign(v, {
    rutter,
    async starta(hash) {
      app.replaceChildren();
      await v.lugn();
      Object.assign(v, { fel: [], oppningar: 0, gardKnapp: "hus" });
      v.rum.clear();
      adress.nollstall(hash);
      router();
      await v.lugn();
    },
    /** Öppna sidan utan att vänta på att den har laddat. */
    oppna(hash) {
      app.replaceChildren();
      v.rum.clear();
      adress.nollstall(hash);
      router();
    },
    till: (hash) => { adress.location.hash = hash; },
    bakat: () => adress.history.back(),
    haller(namn) {
      let los;
      grindar.set(namn, { lofte: new Promise((r) => { los = r; }) });
      const slapp = (svar) => { grindar.delete(namn); los(svar); }; // slapp(Promise.reject(…)): koden gick inte att hämta
      return slapp;
    },
    vanta: klocka.vanta,
    lugn: () => klocka.vanta(5000),
    /** Vilka elevers hus som är ritade i ett by-lager. */
    tomter: (id) => doc.getElementById(id).querySelectorAll(".by-tomt").map((t) => t.dataset.id),
    klick: (id) => doc.getElementById(id).click(),
    lage() {
      for (const sida of v.rum) if (sida.funnits && !sida.lager.isConnected) v.rum.delete(sida);
      const stage = app.querySelector("#varld-stage");
      return {
        adress: adress.location.hash,
        niva: stage?.dataset.niva ?? null,
        titel: stage?.querySelector("#titel").textContent ?? null,
        rum: v.rum.size,
        lager: stage ? stage.children.filter((l) => l.classList.contains("varld-lager") && l.style.opacity === "1" && !l.classList.contains("varld-dold")).map((l) => l.getAttribute("id")) : [],
      };
    },
  });
}
