// Rumstid (#1022) i den riktiga rumssidan: riggen från rum3d-sida.js, med klasserna, kvittot och en klocka som testet ställer.
//   const t = await skapaTidsrigg();
//   const s = await t.oppna(sd, { klass4a, slojd, uid, nar });    rummet, som routern öppnar det: fokuslägets bevakning är igång
//   await t.ga(s, 60);  await t.vakna(s);                        60 sekunder går, och klockan hinner laddas och få svar
//   t.hoppa(3600);                                               en timme går medan fliken är dold
//   await t.efterVarje();   t.stada();
import assert from "node:assert/strict";
import { skapaSidRigg } from "./rum3d-sida.js";

export const START = Date.parse("2026-10-05T08:00:00Z"), DAG = "2026-10-05", NASTA = "2026-10-06";
export const elev = (o = {}) => ({ avatarId: "fox", ownedItems: ["soffa", "lampa"], ownedCounts: {}, room: { placements: {}, tre: { v: 1, saker: { soffa: { x: 0, z: 0, r: 0 } } } }, ...o });
export const klass = (rumstid) => ({ name: "4A", studentIds: ["elev1", "elev2"], ...(rumstid === undefined ? {} : { rumstid }) });
export const anvand = (anvant, snabb = 0, dag = DAG) => ({ rumstid: { dag, anvant, snabb } });

export const klocka = (s) => s.rot.querySelector(".rum3d-tid");
export const ruta = (s) => s.rot.querySelector(".rum3d-slut");
export const kvar = (s) => { const [m, sek] = klocka(s).textContent.match(/\d+/g).map(Number); return m * 60 + sek; };
export const nara = (a, b, text) => assert.ok(Math.abs(a - b) <= 1.5, `${text ?? ""} ${a} ska vara ungefär ${b}`);

export async function skapaTidsrigg() {
  const rigg = await skapaSidRigg(), { data } = rigg, { fs } = data;
  const watch = await import("../../src/class-lock-watch.js"), laxor = await import("../../src/laxor/elev/laxor-watch.js");
  const klasser = await import("../../src/data-classes.js");
  await import("../../src/rum3d/rumstid.js");
  const riktigNu = Date.now, varna = console.warn;
  let bas = START;
  Date.now = () => bas + performance.now();

  const t = {
    rigg, watch,
    kvitto: (falt, dag = DAG, uid = "elev1") => fs.setDoc(fs.doc(fs.db, "studentData", uid, "myntDag", dag), { dag, ...falt }),
    logg: (del) => fs.rakna.logg.filter((rad) => rad.includes(del)),
    async oppna(sd = elev(), { klass4a = klass(true), slojd, uid = "elev1", nar = START } = {}) {
      bas = nar - performance.now();
      klasser.clearClassCache();
      await data.sattKlass("4a", klass4a);
      if (slojd) await data.sattKlass("slojd", slojd);
      await data.loggaIn(uid);
      await watch.lockForMe(uid);
      fs.nollstall();
      const s = await rigg.oppna(sd, { uid });
      await t.ga(s, 0.6);
      await t.ga(s, 0.6);
      return s;
    },
    /** Lång tid i få bilder. Minnesdatabasen svarar efter några millisekunder. */
    async ga(s, sek) {
      await s.steg(sek, 5);
      await new Promise((r) => setTimeout(r, 12));
      await rigg.vanta();
    },
    /** Tiden går utan att rummet ritas: fliken är dold. */
    hoppa(sek) { bas += sek * 1000; },
    async vakna(s) { for (let i = 0; i < 3; i++) await t.ga(s, 1); },
    /** Svarar på talet som visas. */
    async svara(s, ratt = true) {
      const [a, b] = s.rot.querySelector(".fa-question").textContent.match(/\d+/g).map(Number);
      s.rot.querySelector(".fa-input").value = String(ratt ? a * b : a * b + 1);
      s.rot.querySelector(".fa-form").dispatchEvent(new rigg.Handelse("submit"));
      await rigg.vanta();
    },
    async efterVarje() {
      await rigg.efterVarje();
      watch.stopLockWatch();
      laxor.stopLaxorWatch();
      data.sparrLas = data.sparrTx = null;
      document.visibilityState = "visible";
      console.warn = varna;
      localStorage.clear();
      for (const id of ["4a", "slojd"]) await fs.deleteDoc(fs.doc(fs.db, `classes/${id}`));
      for (const uid of ["elev1", "elev2"]) for (const d of [DAG, NASTA]) await fs.deleteDoc(fs.doc(fs.db, `studentData/${uid}/myntDag/${d}`));
    },
    stada() {
      Date.now = riktigNu;
      rigg.stada();
    },
  };
  return t;
}
