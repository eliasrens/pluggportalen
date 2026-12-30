// ============================================================================
// Rigg för Havshoppet (#968, #970): hela spelet i Node med riktig three.js. Bara
// WebGL-renderaren är en attrapp. Exporterna är levande: rig, spel, mount … är alltid
// det pågående testets.
//   vidVarjeTest();                 en gång per testfil
//   starta({ platt?, … })           platt = 2D-reserven från start, resten går till startaSpel
//   till(lage), svara(ratt)         kör bildrutor
// ============================================================================

import { before, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { skapaRigg } from "./aventyr-rig.js";
import { bilder, duk, renderare } from "./tre-rig.js";
import { laddaThree } from "../../src/tre/tre-ladda.js";
import { HOPP } from "../../src/hopp/hopp-tider.js";
import { startaSpel } from "../../src/hopp/hopp-spel.js";
import { skapaTreScen } from "../../src/hopp/hopp-scen-tre.js";
import { skapa2dScen } from "../../src/hopp/hopp-scen-2d.js";
import { tabellFragor } from "../../src/hopp/hopp-kallor.js";
import { seededRng } from "../../src/mult/generator.js";

export let T, rig, ritat, spel, mount, slutade, svarade;

export function vidVarjeTest() {
  before(async () => { T = await laddaThree(); });
  beforeEach(async () => {
    rig = await skapaRigg();
    duk(rig.doc);
    ritat = { bilder: 0, slappt: 0 };
    slutade = [];
    svarade = [];
    mount = rig.doc.createElement("div");
    rig.doc.body.append(mount);
  });
  afterEach(() => { spel?.stada(); rig.stada(); });
}

export const tabell3 = () => tabellFragor({ tabeller: [3] }, { rng: seededRng(7) });

/** Mini-domen räknar inga mått: ytan är 800 × 600 (aventyr-rig.js). */
export function starta({ platt = false, skapaRenderare = () => renderare(ritat), ...o } = {}) {
  const b = { ...bilder(), verktyg: null };
  const skapaReserv = (s) => skapa2dScen({ bilder: b, ...s });
  spel = startaSpel({
    mount, kalla: tabell3(), uid: "elev1", skapaReserv,
    skapaScen: platt ? skapaReserv : (s) => skapaTreScen({ T, bilder: b, skapaRenderare, ...s }),
    paSvar: (s) => svarade.push(s.ratt), paSluta: (s) => slutade.push(s), ...o,
  });
  return spel;
}
/** Kör tills läget är nått. @returns sekunder i speltid */
export function till(lage, max = 400) {
  let n = 0;
  while (spel.lage() !== lage && n < max) { rig.ruta(); n++; }
  assert.equal(spel.lage(), lage);
  return (n * rig.steg) / 1000;
}
export const rattI = () => spel.fraga().alternativ.findIndex((a) => a.ratt);
export const knappar = () => mount.querySelectorAll(".hopp-block");
export function svara(ratt) {
  till("val");
  const i = rattI();
  knappar()[ratt ? i : (i + 1) % knappar().length].click();
  assert.equal(spel.lage(), "hopp");
  rig.ruta(Math.ceil((HOPP * 1000) / rig.steg) + 1);
}
export const text = (sel) => mount.querySelector(sel).textContent;
/** Så många meshar syns: högst så många ritanrop blir bilden. */
export function synliga() {
  let n = 0;
  ritat.scen.traverseVisible((o) => { if (o.isMesh && o.count !== 0) n++; });
  return n;
}
