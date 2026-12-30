// ============================================================================
// Havshoppet (#968): kameran. Står stilla medan eleven väljer, följer mjukt med i
// hoppet och gungar aldrig med vattnet. Var den står räknas ut i hopp-vy.js.
// Ren räkning utan three: 3D-scenen ställer sin kamera efter plats och vy, och
// 2D-reserven (#970) ritar med samma vy.
// ============================================================================

import { blockRuta, kameraPlats, valjVy } from "./hopp-vy.js";

const mjuk = (u) => { const k = Math.min(1, Math.max(0, u)); return k * k * (3 - 2 * k); };

export function skapaKamera() {
  let yta = { bredd: 1, hojd: 1, topp: 0 };
  let mal = null, vy = null; // vyn glider till mal när frågan blir högre eller lägre
  let drag;                  // var kameran är på väg: {fran, till, t, tid}
  const stilla = () => { drag = { fran: { x: 0, z: 0 }, till: { x: 0, z: 0 }, t: 1, tid: 1 }; };
  stilla();

  function lage() {
    const { fran, till, t, tid } = drag;
    const s = mjuk(t / tid);
    return { x: fran.x + (till.x - fran.x) * s, z: fran.z + (till.z - fran.z) * s };
  }

  return {
    stilla,
    /** Punkten på vattnet som kameran följer, {x, z}. */
    lage,
    /** Punkten kameran är på väg till. */
    get mot() { return drag.till; },
    /** Så stor del av vägen dit kameran är på väg, 0–1. */
    get andel() { return mjuk(drag.t / drag.tid); },
    get vy() { return vy; },
    get yta() { return yta; },
    /** Kamerans plats i 3D. */
    get plats() { return kameraPlats(vy, lage()); },
    /** Är skärmen så smal att blocken ligger i sicksack? */
    get smal() { return mal.smal; },
    /** Ställ in kameran för ytan och antalet block. direkt: utan att glida dit. */
    passa(nyYta, antal, direkt) {
      yta = nyYta;
      mal = valjVy({ ...yta, antal });
      if (direkt || !vy || vy.smal !== mal.smal) vy = { ...mal };
    },
    till(p, tid) { drag = { fran: lage(), till: { x: p.x, z: p.z }, t: 0, tid }; },
    /** Världen flyttas: kameran med, så att det inte syns. */
    flytta(dx, dz) {
      for (const k of [drag.fran, drag.till]) { k.x += dx; k.z += dz; }
    },
    /** En bildruta. */
    stega(dt) {
      drag.t = Math.min(drag.tid, drag.t + dt);
      const s = Math.min(1, dt * 7);
      for (const k of ["avstand", "malZ", "topp"]) vy[k] += (mal[k] - vy[k]) * s;
    },
    ruta: (plats) => blockRuta(vy, yta, plats, lage()),
  };
}
