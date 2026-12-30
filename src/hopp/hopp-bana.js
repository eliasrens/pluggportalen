// ============================================================================
// Havshoppet (#970, utbruten ur 3D-scenen): banan – var blocken, ön, figuren, plasket
// och kameran är i varje bildruta. Ingen DOM, ingen three. 3D-scenen och 2D-reserven
// ritar samma bana. Därför går spelet lika i båda, och vid bytet till 2D lämnas banan
// över som den är, mitt i en fråga eller ett hopp.
//
//   const bana = skapaBana({ lugnt });
//   storlek, start, nyFraga, markera, hoppa, ratt, fel, visaO, hoppaTillO, rutor
//                      står i gränssnittet i hopp-scen-tre.js
//   stega(dt)          en bildruta
//
// DET SCENERNA RITAR (läs, ändra inte):
//   biom               numret i registret
//   block              [{ iBruk, x, y, z, lut, dyk, titt, lyser }]  lut i radianer, resten 0–1:
//                      dyk = på väg ner, titt = eleven står på det, lyser = rätt svar
//   o                  { x, y, z, syns }  startplattformen och ön efter tio rätt
//   flagga             { x, y, z } | null
//   fot, lyft          figurens plats och hur högt över den hoppet är
//   vand               figurens vridning mot blocket den tänker hoppa till, i radianer
//   plask              { x, z, t } | null
//   hav                { x, z }  kamerans plats på havet: vågmönstret ligger still där
//   dekor              isbergen, palmöarna … (hopp-dekor.js). De ligger still på samma hav
//   kam                kameran (hopp-kamera.js)
//
// VÄRLDEN ÄR LITEN: figurens plattform ligger i (0, 0) och raden framför den. När
// figuren har landat flyttas allt tillbaka lika långt som hoppet, kameran också, så
// det syns inte.
// ============================================================================

import { HOPP_HOJD, HOPP_HOJD_LUGN, hoppBage } from "../tre/figur.js";
import { blockLagen } from "./hopp-rorelse.js";
import { RATT_PER_BIOM, SAKERT_FLAK } from "./hopp-logik.js";
import { EFTER_RATT, FLYT_IN, HOPP, O_UPP } from "./hopp-tider.js";
import { BLOCK_BOTTEN, KOMMER_FRAN, LYFT, blockPlats } from "./hopp-vy.js";
import { skapaDekor } from "./hopp-dekor.js";
import { skapaKamera } from "./hopp-kamera.js";

/** Fyra nya, fyra på väg bort, plattformen och den förra plattformen. */
export const ANTAL_BLOCK = 10;
export const HOPPETS_HOJD = 1.3;
export const PLASK_TID = 0.9;
export const ANTAL_DROPPAR = 12;

const VICK = 0.35; // fel block vickar, sedan sjunker det
const SJUNK = 0.7; // sekunder
const DJUP = 2.6;
const O_PLATS = { x: 0, z: -5.6 };

const utAt = (u) => 1 - (1 - Math.min(1, u)) ** 3; // bromsar in mot slutet

/** Plaskets droppe i, `t` sekunder in, räknat från plasket. */
export function droppe(i, t) {
  const v = (i / ANTAL_DROPPAR) * 2 * Math.PI, ut = 1.3 + (i % 3) * 0.5, upp = 4.2 + (i % 4) * 0.7;
  return { x: Math.cos(v) * (0.5 + ut * t), y: BLOCK_BOTTEN + upp * t - 7 * t * t, z: Math.sin(v) * (0.4 + ut * t) };
}

/** @param {()=>number} [o.slump]  slumpen för sakerna på vattnet, byts ut i testerna */
export function skapaBana({ lugnt = false, slump } = {}) {
  const kam = skapaKamera();
  const dekor = skapaDekor({ kam, slump });
  const block = Array.from({ length: ANTAL_BLOCK }, () => ({ iBruk: false, x: 0, y: 0, z: 0, lut: 0, dyk: 0, titt: 0, lyser: 0, sjunker: null }));
  const fot = { x: 0, y: 0, z: 0 };
  const hoppHojd = lugnt ? (HOPPETS_HOJD * HOPP_HOJD_LUGN) / HOPP_HOJD : HOPPETS_HOJD;

  let yta = { bredd: 1, hojd: 1, topp: 0 };
  let biom = 0, rorelse = { biom: 0, varv: 1 };
  let rad = [];                           // [{ b: block, i }] från vänster
  let radTid = 0, inTid = FLYT_IN;
  let markerad = null, vand = 0;
  let plats = null;                       // blocket figuren står på, null = ön
  let vald = null, hopp = null, felTid = null, rattBlock = null;
  let oLage = { x: 0, z: 0, sjunker: null, reser: null };
  let flaggaPa = null;                    // block | "o" | null
  let plask = null;

  const ta = (o) => Object.assign(block.find((b) => !b.iBruk), { iBruk: true, y: 0, lut: 0, dyk: 0, titt: 0, lyser: 0, sjunker: null }, o);
  const sank = (b) => { b.sjunker = 0; b.franY = b.y; };
  const radPlats = (r) => blockPlats(r.i, rad.length, kam.smal);

  /** Allt flyttas så att p hamnar i (0, 0). */
  function flyttaTillbaka({ x, z }) {
    for (const b of block) { b.x -= x; b.z -= z; }
    oLage.x -= x;
    oLage.z -= z;
    kam.flytta(-x, -z);
    dekor.flytta(-x, -z);
  }

  /** Glider havet i sidled flyter blocken in med det: de ligger också i vattnet. */
  const medHavet = () => (inTid >= FLYT_IN ? 0 : dekor.kvar);

  function stegaRad(dt) {
    radTid += dt;
    inTid = Math.min(FLYT_IN, inTid + dt);
    const kvar = lugnt ? 0 : (1 - utAt(inTid / FLYT_IN)) * KOMMER_FRAN;
    const lagen = blockLagen(Math.max(0, radTid - FLYT_IN), { ...rorelse, antal: rad.length, stilla: lugnt });
    for (const r of rad) {
      const { b } = r;
      if (b === vald || b.sjunker !== null) continue; // det valda blocket stannar
      const p = radPlats(r);
      b.x = p.x + lagen[r.i].dx - medHavet();
      b.z = p.z - kvar;
      b.lyft += ((r.i === markerad ? LYFT : 0) - b.lyft) * Math.min(1, dt * 14);
      b.y = lagen[r.i].y + b.lyft;
    }
    if (rattBlock) rattBlock.y += lugnt ? 0 : 0.18 * Math.abs(Math.sin(felTid * 5)) * Math.max(0, 1 - felTid / 1.3);
  }

  /** Blocket eleven landade på: sviktar till, lugnar sig och slutar lysa. */
  function stegaPlats(dt) {
    if (!plats || plats.sjunker !== null) return;
    const h = Math.min(dt, 1 / 30);
    plats.fart += (-110 * plats.y - 13 * plats.fart) * h;
    plats.y += plats.fart * h;
    plats.lyser -= plats.lyser * Math.min(1, dt * 2.5);
  }

  function stegaFel(dt) {
    if (felTid === null) return;
    const forra = felTid;
    felTid += dt;
    if (felTid < VICK) vald.lut = lugnt ? 0 : 0.2 * Math.sin((felTid / VICK) * 4 * Math.PI);
    else if (forra < VICK) {
      sank(vald);
      plask = { x: vald.x, z: vald.z, t: 0 };
    }
  }

  function stegaSjunk(dt) {
    for (const b of block) {
      if (!b.iBruk) continue;
      b.titt += ((b === plats && b.sjunker === null ? 1 : 0) - b.titt) * (lugnt ? 1 : Math.min(1, dt * 9));
      if (b.sjunker === null) continue;
      b.sjunker += dt;
      const u = Math.min(1, b.sjunker / SJUNK);
      b.y = b.franY - DJUP * u * u;
      b.dyk = lugnt ? 0 : u;
      if (u < 1 || b === vald) continue;
      b.iBruk = false;
      if (flaggaPa === b) flaggaPa = null;
    }
    if (oLage.sjunker !== null) oLage.sjunker += dt;
    if (oLage.reser !== null) oLage.reser += dt;
  }
  const oHojd = () => {
    if (oLage.sjunker !== null) return -DJUP * (oLage.sjunker / SJUNK) ** 2;
    return oLage.reser === null || lugnt ? 0 : -1.6 * (1 - utAt(oLage.reser / O_UPP));
  };

  function hoppaMot(mal) { hopp = { t: 0, fran: { ...fot }, mal }; }

  function stegaFigur(dt) {
    if (hopp) {
      hopp.t += dt;
      const u = Math.min(1, hopp.t / HOPP), m = hopp.mal;
      fot.x = hopp.fran.x + (m.x - hopp.fran.x) * u;
      fot.y = hopp.fran.y + (m.y - hopp.fran.y) * u;
      fot.z = hopp.fran.z + (m.z - hopp.fran.z) * u;
      if (u >= 1) hopp = null;
    } else {
      const under = felTid !== null ? vald : plats;
      fot.y = under ? under.y : oHojd();
    }
    const mot = hopp ? hopp.mal : markerad === null ? null : rad[markerad]?.b;
    const vill = mot ? Math.atan2(mot.x - fot.x, fot.z - mot.z) : 0;
    vand += (vill - vand) * Math.min(1, dt * 12);
  }

  return {
    lugnt, kam, block, fot, dekor,
    get biom() { return biom; },
    get vand() { return vand; },
    get plask() { return plask; },
    get lyft() { return hopp ? hoppBage(hopp.t, HOPP) * hoppHojd : 0; },
    get o() { const y = oHojd(); return { x: oLage.x, y, z: oLage.z, syns: y > -DJUP }; },
    get flagga() {
      if (flaggaPa === "o") return this.o.syns ? { x: oLage.x - 1.5, y: oHojd(), z: oLage.z - 0.2 } : null;
      return flaggaPa?.iBruk ? { x: flaggaPa.x - 0.72, y: flaggaPa.y, z: flaggaPa.z - 0.1 } : null;
    },
    get hav() { const k = kam.lage(); return { x: k.x - dekor.nolla.x, z: k.z - dekor.nolla.z }; },

    /** @returns {boolean} har ytan bytt storlek (och inte bara frågan)? */
    storlek(ny) {
      const direkt = ny.bredd !== yta.bredd || ny.hojd !== yta.hojd;
      if (direkt || ny.topp !== yta.topp) {
        const smal = kam.vy && kam.smal, antal = rad.length || 4;
        yta = { ...ny };
        kam.passa(yta, antal, direkt);
        if (direkt && smal !== kam.smal) dekor.yta(antal);
      }
      return direkt;
    },
    start({ biom: nytt, flagga: sakert }) {
      biom = nytt;
      for (const b of block) b.iBruk = false;
      rad = [];
      plats = vald = hopp = felTid = rattBlock = markerad = plask = null;
      vand = 0;
      Object.assign(fot, { x: 0, y: 0, z: 0 });
      oLage = { x: 0, z: 0, sjunker: null, reser: null };
      flaggaPa = sakert ? "o" : null;
      kam.stilla();
      dekor.borja(sakert ? RATT_PER_BIOM - SAKERT_FLAK : RATT_PER_BIOM);
    },
    nyFraga({ antal, flest = 4, biom: nr, varv }) {
      rorelse = { biom: nr, varv };
      vald = markerad = null;
      radTid = inTid = 0;
      rad = Array.from({ length: antal }, (_, i) => ({ i, b: null }));
      kam.passa(yta, antal, false);
      dekor.fraga(antal, flest);
      for (const r of rad) {
        const p = radPlats(r);
        r.b = ta({ x: p.x - medHavet(), z: p.z - (lugnt ? 0 : KOMMER_FRAN), lyft: 0 });
      }
    },
    markera(i) { markerad = i; },
    hoppa(i) {
      markerad = null;
      vald = rad[i].b;
      hoppaMot(vald);
      // Ett enda mjukt drag: kameran är framme när nästa fråga är det.
      kam.till({ x: vald.x, z: vald.z }, HOPP + EFTER_RATT + FLYT_IN);
      dekor.hoppa(vald);
    },
    ratt({ flagga: sakert = false } = {}) {
      const { x, z } = vald;
      for (const { b } of rad) if (b !== vald) sank(b);
      if (plats) sank(plats);
      else if (oLage.sjunker === null) oLage = { ...oLage, sjunker: 0, reser: null };
      flyttaTillbaka({ x, z });
      Object.assign(fot, { x: 0, y: vald.y, z: 0 });
      hopp = null;
      plats = vald;
      plats.lyser = 1;
      plats.fart = lugnt ? 0 : -1.6;
      rad = [];
      if (sakert) flaggaPa = plats;
    },
    fel(rattI) {
      hopp = null;
      felTid = 0;
      rattBlock = rad[rattI].b;
      rattBlock.lyser = 1;
      dekor.tillbaka();
      kam.till({ x: 0, z: 0 }, 0.8); // hela raden i bild: det rätta svaret ska synas
    },
    visaO() {
      oLage = { ...O_PLATS, sjunker: null, reser: 0 };
      if (flaggaPa === "o") flaggaPa = null;
    },
    hoppaTillO() {
      hoppaMot({ ...O_PLATS, y: 0 });
      plats = null;
      dekor.nyttDrag();
      kam.till({ ...O_PLATS }, HOPP + 0.3);
    },
    /** Svaret på blocket som sjunker ligger kvar på ytan: ✗ ska synas, men inte täcka det rätta svaret när kameran flyttas. */
    rutor: () => rad.map(({ b }) => kam.ruta(b.sjunker === null ? b : { ...b, y: b.franY })),
    stega(dt) {
      stegaPlats(dt);
      stegaFel(dt);
      stegaRad(dt);
      stegaSjunk(dt);
      kam.stega(dt);
      dekor.stega();
      stegaFigur(dt);
      if (plask && (plask.t += dt) >= PLASK_TID) plask = null;
    },
  };
}
