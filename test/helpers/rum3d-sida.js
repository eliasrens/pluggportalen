// Rigg för hela rumssidan i node (#1018): den riktiga rum-sida.js med scen, möblering, låda och sparning mot minnes-Firestore.
//   const rigg = await skapaSidRigg();
//   const s = await rigg.oppna({ …studentData });     s.rot, s.steg(sekunder), s.knapp("Lägg i lådan"), s.sd() = det som är sparat
//   await s.gaIn(); await s.gaTill(() => ({ x, z }), () => framme?);      går med tangenterna, som eleven gör
//   const b = await rigg.besok("bilal", "?id=alva");      den riktiga pages-klasskamrat.js med besöket i 3D (#1020), samma metoder som s.
//     Datan sätts med rigg.data.fs.setDoc innan. b.app är sidan, och b.rot är null när den visar något annat än rummet.
//   await rigg.efterVarje();   rigg.stada();
//   await rigg.tillsInne(rot);      väntar tills figuren är inne, när testet inte använder gaIn eller besok
// Klockan går bara när testet stegar, och slumpen har ett fast frö i varje rum. Skrivningar och läsningar hinner klart mellan stegen.
import { register } from "node:module";
import { Handelse } from "./prov-mini-dom.js";
import { skapaRumRigg as skapaDatarigg } from "./rum3d-rigg.js";
import { slump } from "./rum3d-elev.js";
import { YTOR, ritanrop, skapaRumRigg } from "./rum3d-scen.js";

/** Besöket laddar scenen själv. Utan WebGL i node får det riggens scen, på samma ställe som laddaRumScen. */
const BESOKETS_SCEN = `export const laddaRumScen = () => globalThis.__besokScen(), provaIgen = () => {}, varLangsam = () => false;`;
/** ui.js laddas innan riggens sida finns. Besökssidan får riggens #app, och riggen minns för vilka adresser sidomenyn ritades. */
const BESOKETS_UI = `export * from ${JSON.stringify(new URL("../../src/ui.js", import.meta.url).href)};
export const app = globalThis.__besokApp, loading = () => app.replaceChildren(), pageError = (text) => { app.textContent = text; };
export const renderTopbar = async () => { globalThis.__besokMeny.push(window.location.hash); };`;
const BESOKETS_KROK = `export async function resolve(spec, ctx, next) {
  if (spec === "./ui.js" && ctx.parentURL?.endsWith("/pages-klasskamrat.js")) return { shortCircuit: true, url: ${JSON.stringify(`data:text/javascript,${encodeURIComponent(BESOKETS_UI)}`)} };
  if (spec === "./rum-ladda.js" && ctx.parentURL?.endsWith("/besok-sida.js")) return { shortCircuit: true, url: ${JSON.stringify(`data:text/javascript,${encodeURIComponent(BESOKETS_SCEN)}`)} };
  return next(spec, ctx);
}`;

export async function skapaSidRigg() {
  register(`data:text/javascript,${encodeURIComponent(BESOKETS_KROK)}`);
  const data = await skapaDatarigg();
  const scenen = await skapaRumRigg();
  const { doc, fonster } = scenen.rig;
  doc.documentElement = doc.createElement("html");
  doc.head = doc.createElement("head");
  doc.head.appendChild = (el) => queueMicrotask(() => el.dispatchEvent(new Handelse("load"))); // stilmallar
  doc.getElementById = (id) => doc.body.querySelector(`#${id}`);
  // En namnskylt är ungefär så här stor i appen, och rummet 800 × 600 px. Det som är hidden har ingen storlek (styles/01-grund.css).
  const dold = (el) => !!el && (el.hidden || dold(el.parentNode));
  const skapa = doc.createElement.bind(doc);
  doc.createElement = (tag) => {
    const el = skapa(tag);
    if (tag === "span") Object.defineProperties(el, { offsetWidth: { get: () => (dold(el) ? 0 : 22 + 9 * [...el.textContent].length) }, offsetHeight: { get: () => (dold(el) ? 0 : 24) } });
    return el;
  };
  const spara = ["matchMedia", "ResizeObserver", "requestAnimationFrame", "cancelAnimationFrame", "Event"].map((n) => [n, globalThis[n]]);
  const riktig = performance.now, riktigSlump = Math.random;
  let lugnt = false, nu = 1000, ko = new Map(), nr = 0, oppna = [];
  globalThis.matchMedia = fonster.matchMedia = (fraga) => ({ matches: lugnt && /reduced-motion/.test(fraga), addEventListener() {}, removeEventListener() {} });
  globalThis.ResizeObserver = class { observe() {} disconnect() {} };
  globalThis.requestAnimationFrame = (fn) => { ko.set(++nr, fn); return nr; };
  globalThis.cancelAnimationFrame = (id) => ko.delete(id);
  performance.now = () => nu;
  const { oppnaRumSida } = await import("../../src/rum3d/rum-sida.js");
  const { skapaRumScen } = await import("../../src/rum3d/rum-scen.js");
  const { renderare } = await import("./tre-rig.js");
  const app = globalThis.__besokApp = doc.createElement("main");
  doc.body.append(app);
  const menyer = globalThis.__besokMeny = [];
  const vanta = async (n = 6) => { for (let i = 0; i < n; i++) await new Promise((r) => setImmediate(r)); };

  /** En bildruta: kör allt som väntar på den. */
  function bildruta() {
    const nuvarande = [...ko.values()];
    ko = new Map();
    for (const fn of nuvarande) fn(nu);
  }
  /** Väntar tills figuren är laddad och inne. Den byggs i steg med en bildruta emellan (#1048), så rutorna kommer här också, men klockan står still. */
  async function tillsInne(rot) {
    for (let i = 0; i < 400 && !rot.classList.contains("rum3d-inne"); i++) {
      bildruta();
      await new Promise((r) => setTimeout(r, 2));
    }
    if (!rot.classList.contains("rum3d-inne")) throw new Error(`kom inte in: ${rot.querySelector(".rum3d-besked").textContent}`);
  }

  const renderareFor = (ritat) => () => {
    const r = renderare(ritat), rita = r.render;
    return Object.assign(r, {
      shadowMap: {}, getContext: () => null,
      render(varlden, kamera) { // som WebGLRenderer: matriserna först, och scenen får veta när den är ritad
        rita(varlden, kamera);
        varlden.updateMatrixWorld();
        kamera.updateMatrixWorld();
        varlden.onAfterRender(r, varlden, kamera);
      },
    });
  };

  const figurI = (grupp) => (grupp.name.startsWith("figur:") ? grupp : grupp.children[0]); // i 3D flyttas gruppen, den platta har kroppen i den

  /** Det testet gör i rummet: stegar tiden, trycker och går. */
  function styr({ rot, ritat, uid, hamtaScen }) {
    const s = {
      rot, ritat, yta: rot.children[0],
      get scen() { return hamtaScen(); },
      objekt: (nyckel) => hamtaScen().tre.saker.objekt(nyckel),
      ritanrop: () => ritanrop(scenen.T, hamtaScen().tre.scen, hamtaScen().tre.kamera),
      sd: () => data.las(uid),
      /** Kör `sek` sekunder i 60 bilder i sekunden (färre går fortare när det är lång tid). → antal ritade bilder */
      async steg(sek = 1 / 60, takt = 60) {
        const fore = ritat.bilder;
        for (let i = 0; i < Math.round(sek * takt); i++) {
          nu += 1000 / takt;
          bildruta();
          if (i % Math.ceil(takt / 2) === 0) await vanta(2);
        }
        await vanta();
        return ritat.bilder - fore;
      },
      /** Klickar på knappen med texten. Den ska finnas, synas och gå att trycka på. */
      async knapp(text, i = rot) {
        const syns = (e) => { for (let x = e; x && x !== doc; x = x.parentNode) if (x.hidden) return false; return true; };
        const k = i.querySelectorAll("button").filter((b) => (b.textContent.includes(text) || b.getAttribute("aria-label")?.includes(text)) && syns(b) && !b.disabled && !b.hasAttribute("disabled"));
        if (!k.length) throw new Error(`ingen knapp "${text}": ${i.querySelectorAll("button").filter(syns).map((b) => b.textContent.trim()).join(" | ")}`);
        k[0].dispatchEvent(new Handelse("click", { detail: 1 }));
        await vanta();
        return k[0];
      },
      async tangent(key, mal = s.yta) {
        const e = new Handelse("keydown", { key });
        mal.dispatchEvent(e);
        if (!e._stopp) {
          e.target = mal;
          for (const fn of [...(fonster._ls.keydown ?? [])]) fn.call(fonster, e);
          for (const fn of [...(fonster._ls.keyup ?? [])]) fn.call(fonster, new Handelse("keyup", { key, target: mal }));
        }
        await vanta();
        return e;
      },
      async gaIn() {
        const fore = new Set(hamtaScen().varld.children);
        await s.knapp("Gå in i rummet");
        await tillsInne(rot);
        s.figur = figurI(hamtaScen().varld.children.find((g) => !fore.has(g) && !g.isMesh));
        await s.steg(1.5);
      },
      async hall(key, sek) {
        fonster.dispatchEvent(new Handelse("keydown", { key, target: s.yta }));
        await s.steg(sek);
        fonster.dispatchEvent(new Handelse("keyup", { key, target: s.yta }));
      },
      async gaTill(mal, framme) {
        for (let i = 0; i < 300; i++) {
          if (framme()) return;
          const { x, z } = s.figur.position, m = mal(), k = hamtaScen().tre.kamera.position;
          const d = Math.atan2(m.z - z, m.x - x) - Math.atan2(z - k.z, x - k.x), vrid = Math.atan2(Math.sin(d), Math.cos(d));
          if (Math.abs(vrid) < 0.12) await s.hall("w", 0.12);
          else {
            await s.hall(vrid > 0 ? "d" : "a", Math.min(0.5, Math.abs(vrid) / 2.4));
            await s.steg(1); // kameran kommer i kapp
          }
        }
        throw new Error(`kom aldrig fram: ${JSON.stringify([s.figur.position, mal(), hamtaScen().tre.kamera.position])}`);
      },
    };
    return s;
  }

  return {
    ...scenen, data, vanta, tillsInne, Handelse,
    async oppna(sd, { niva = 2, stilla = false, uid = "elev1", yta = YTOR.dator, fro = 1, laddaScen } = {}) {
      lugnt = stilla;
      Math.random = slump(fro).tal;
      data.satt(uid, sd);
      data.lista.length = 0;
      await data.loggaIn(uid);
      const { invalidateStudentData } = await import("../../src/data.js");
      invalidateStudentData(uid);
      const lager = doc.createElement("div"), titel = doc.createElement("div"), ritat = { bilder: 0, slappt: 0 };
      doc.body.append(titel, lager);
      let scen = null;
      const skapaRenderare = renderareFor(ritat);
      const sida = oppnaRumSida({
        lager, titel, avatar: () => ({ avatarId: sd.avatarId, avatarItems: sd.avatarItems }), laddaScen: laddaScen ?? (async () => (o) => (scen = skapaRumScen({ T: scenen.T, skapaRenderare, ...o, fastNiva: niva }))),
      });
      const rot = lager.children[0];
      const s = Object.assign(styr({ rot, ritat, uid, hamtaScen: () => scen }), {
        sida, titel, lager,
        async stang() {
          await sida.stang();
          oppna = oppna.filter((x) => x !== s);
          lager.remove();
          titel.remove();
        },
      });
      oppna.push(s);
      if (laddaScen) return s;
      // Läsningen i minnes-Firestore tar några millisekunder.
      for (let i = 0; i < 400 && (!scen || rot.classList.contains("rum3d-laddar")); i++) await new Promise((r) => setTimeout(r, 2));
      if (!scen) throw new Error(`rummet öppnades aldrig: ${rot.textContent}`);
      scen.storlek(yta);
      rot.querySelector(".rum3d-lada").getBoundingClientRect = () => ({ left: 0, top: 450, width: 800, height: 150 }); // rummet är 800 × 600 px här
      await s.steg(0.1);
      return s;
    },
    /** `uid` besöker `fraga` i adressen. Svarar när figuren är inne, eller när sidan visar något annat. `inne: false`: hen kommer inte in. */
    async besok(uid, fraga, { niva = 2, yta = YTOR.dator, fro = 1, inne = true, laddaScen } = {}) {
      lugnt = false;
      Math.random = slump(fro).tal;
      const { pageElevKlasskamrat } = await import("../../src/pages-klasskamrat.js");
      await data.loggaIn(uid);
      let scen = null;
      const ritat = { bilder: 0, slappt: 0 };
      globalThis.__besokScen = laddaScen ?? (async () => (o) => {
        scen = skapaRumScen({ T: scenen.T, skapaRenderare: renderareFor(ritat), ...o, fastNiva: niva });
        return scen;
      });
      fonster.location.hash = `#/elev/klasskamrat${fraga}`;
      data.lista.length = 0;
      await pageElevKlasskamrat();
      const rot = app.querySelector(".rum3d");
      if (!rot) return { app, rot };
      const b = Object.assign(styr({ rot, ritat, uid, hamtaScen: () => scen }), { app, async lamna() { app.replaceChildren(); await b.steg(0.1); } });
      if (laddaScen) return b;
      for (let i = 0; i < 400 && !scen; i++) await new Promise((r) => setTimeout(r, 2));
      if (!scen) throw new Error(`besöket öppnades aldrig: ${rot.textContent}`);
      scen.storlek(yta);
      if (inne) await tillsInne(rot);
      if (inne) b.figur = figurI(scen.varld.children.findLast((g) => !g.isMesh));
      await b.steg(1.5);
      return b;
    },
    app, menyer,
    slingor: () => ko.size, // väntande bildrutor
    async efterVarje() {
      app.replaceChildren();
      for (const s of [...oppna]) await s.stang();
      for (const fn of [...ko.values()]) fn(nu += 1000 / 60); // ett besök stänger sig självt i nästa bildruta
      ko = new Map();
    },
    stada() {
      performance.now = riktig;
      Math.random = riktigSlump;
      for (const [n, v] of spara) if (v) globalThis[n] = v; else delete globalThis[n];
      scenen.stada();
    },
  };
}
