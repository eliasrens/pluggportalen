// ============================================================================
// Havshoppet (#968): kameran. Står stilla medan eleven väljer, följer mjukt med i
// hoppet och gungar aldrig med vattnet. Var den står räknas ut i hopp-vy.js.
// ============================================================================

import { SYNFALT, blockRuta, kameraPlats, valjVy } from "./hopp-vy.js";

const mjuk = (u) => { const k = Math.min(1, Math.max(0, u)); return k * k * (3 - 2 * k); };

export function skapaKamera(T) {
  const kamera = new T.PerspectiveCamera(SYNFALT, 1, 0.5, 220);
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
    kamera,
    stilla,
    lage,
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
    /** En bildruta. @returns kamerans plats i 3D */
    stega(dt) {
      drag.t = Math.min(drag.tid, drag.t + dt);
      const s = Math.min(1, dt * 7);
      for (const k of ["avstand", "malZ", "topp"]) vy[k] += (mal[k] - vy[k]) * s;
      const k = lage(), p = kameraPlats(vy, k);
      kamera.position.set(p.x, p.y, p.z);
      kamera.lookAt(k.x, 0, k.z + vy.malZ);
      // Blocken ryms i ytan under frågan. Bakom frågan fortsätter bilden uppåt.
      kamera.setViewOffset(yta.bredd, yta.hojd - vy.topp, 0, -vy.topp, yta.bredd, yta.hojd);
      return { ...p, avstand: vy.avstand };
    },
    ruta: (plats) => blockRuta(vy, yta, plats, lage()),
  };
}
