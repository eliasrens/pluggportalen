// ============================================================================
// Rummet i 3D (#1018): djuren i scenen. Flyttar bilderna dit djurgången säger, och ger dem storlek och skylt.
//
//   const liv = skapaDjurliv({ scen, m, gang, djuret, skylt, rang })
//     djuret(nyckel) → rad ur djurMed | undefined     skylt(djur) → texten på namnskylten     rang(nyckel): se djur-skylt.js
//   liv.visa()              efter scen.visaSaker(): nya djur får sin storlek, och de som ser annorlunda ut ny bild
//   liv.stega(dt)           → ska rummet ritas om?
//   liv.rad(nyckel)         → { o, h, djur, skylt }: objektet i scenen, bildens egen höjd, raden ur djurMed och skyltens element
//   liv.slapp()
//
// Äggen har en form och står still. Djuren är platta bilder som vänder sig mot kameran (rum-saker.js). Bilderna tittar åt
// höger. Går djuret åt vänster på skärmen spegelvänds den.
// ============================================================================

import { skapaSkyltar } from "./djur-skylt.js";
import { arDjur } from "./rum-ledigt.js";

const GUPP = 0.035, STEG_PER_S = 2; // djuret guppar lite när det går

export function skapaDjurliv({ scen, m, gang, djuret, skylt, rang }) {
  const { saker } = scen.tre;
  const rader = new Map(); // nyckel → { o, djur, b, h, vand, fas, skylt }
  const skyltar = skapaSkyltar(scen, rang);

  function glom(nyckel) {
    skyltar.taBort(nyckel);
    rader.delete(nyckel);
  }

  function visa() {
    const { saker: karta } = m.syns(), nycklar = Object.keys(karta).filter(arDjur);
    let nyBild = false;
    for (const [nyckel, rad] of rader) {
      if (karta[nyckel] && rad.djur.bild === djuret(nyckel)?.bild) continue;
      if (karta[nyckel] && saker.objekt(nyckel) === rad.o) {
        saker.byt(nyckel);
        nyBild = true;
      }
      glom(nyckel);
    }
    if (nyBild) scen.visaSaker(karta);
    for (const nyckel of nycklar) {
      const djur = djuret(nyckel), o = saker.objekt(nyckel);
      if (!djur || !o) continue;
      let rad = rader.get(nyckel);
      if (rad?.o !== o) {
        glom(nyckel);
        const { x: b, y: h } = o.kropp.scale, skala = djur.matt.hojd / h;
        if (o.vands) { // ett ägg har en form och sin egen storlek
          o.vands.scale.setScalar(skala);
          o.flack.multiplyScalar(skala).setY(1);
        }
        rader.set(nyckel, (rad = { o, b, h, vand: false, fas: 0 }));
      }
      rad.djur = djur;
      rad.skylt = skyltar.visa(nyckel, o.grupp, skylt(djur), djur.matt.hojd);
    }
  }

  /** Tittar djuret åt vänster på skärmen? */
  function vandning(rad, { x, z }) {
    const { position: k } = scen.tre.kamera, p = rad.o.grupp.position;
    const hoger = x * (k.z - p.z) - z * (k.x - p.x);
    if (Math.abs(hoger) > 1e-3) rad.vand = hoger < 0;
  }

  return {
    visa,
    rad: (nyckel) => rader.get(nyckel),
    stega(dt) {
      let rita = false;
      for (const [nyckel, rad] of rader) {
        if (m.hall?.nyckel === nyckel) continue;
        const p = gang.plats(nyckel), { grupp, kropp, vands } = rad.o;
        if (!p) continue;
        const gar = gang.gar(nyckel);
        if (grupp.position.x !== p.x || grupp.position.z !== p.z) {
          grupp.position.set(p.x, 0, p.z);
          const hall = gang.riktning(nyckel);
          if (hall) vandning(rad, hall);
          rita = true;
        }
        if (!vands) continue;
        rad.fas = gar ? rad.fas + dt * STEG_PER_S * Math.PI : 0;
        const y = Math.abs(Math.sin(rad.fas)) * GUPP;
        if (vands.position.y !== y) {
          vands.position.y = y;
          rita = true;
        }
        kropp.scale.x = rad.vand ? -rad.b : rad.b;
      }
      return rita;
    },
    slapp() {
      skyltar.slapp();
      rader.clear();
    },
  };
}
