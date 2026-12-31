// ============================================================================
// Rummet i 3D (#1010): kameran snett uppifrån. Bara matematik, ingen DOM och inget three.
//
//   ramaIn({ matt, lutning, yta }) → { avstand, lyft } så att hela rummet syns, hur man än snurrar
//     (vid just den lutningen)
//   skapaRumKamera({ lugnt })   .nu = där kameran är, .mal = dit den är på väg
//     .satRum(matt)                ett annat rum: allt från början
//     .satYta({ bredd, hojd, topp, lada })   px. topp och lada = det som täcks upptill och nertill.
//                                  Elevens zoom, lutning och vridning står kvar
//     .snurra(rad), .luta(rad), .zooma(gånger), .hem()
//     .stega(dt) → true medan kameran rör sig
//     .rikta(kamera)               ställer in en PerspectiveCamera
//
// Rummet ramas in i den fria ytan mellan topp och lada, alltid från startlutningen. Avståndet beror alltså bara på
// rummet och ytan: rummet växer och krymper aldrig när man snurrar och lutar det (#1028). Lutar eleven mycket kan ett
// hörn hamna bakom lådan, som i skissen.
// ============================================================================

import { RUM_MATT } from "./rum-tal.js";
import { vaggSyns } from "./rum-plats.js";

const SYNFALT = 28; // grader, för den fria ytan. Ungefär skissens perspektiv
const TAN = Math.tan((SYNFALT * Math.PI) / 360);
const LUFT = 10; // px runt om
const RIKTNINGAR = 32;
/** Bottenplattan sticker ut så här mycket runt om, och så här djupt. Väggens list sitter överst. */
export const PLATTA = { ut: 0.24, djup: 0.35 };
const LIST = 0.1;

const START = { vinkel: 0.7, lutning: 0.78, zoom: 1 };
const LUTNING = [0.25, 1.35];
const ZOOM = [0.27, 1.45]; // lika nära och lika långt bort som i skissen
const MJUK = 7; // så snabbt glider kameran
const NARA = 5e-4;
const VARV = 2 * Math.PI;

const klamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** Hörnen som måste synas från `riktning`: bottenplattan, och överkanten på väggarna som syns. */
function horn(matt, sinV, cosV, bort) {
  const oga = { x: sinV * bort, z: cosV * bort };
  const [bak, vanster, fram, hoger] = [0, 1, 2, 3].map((v) => vaggSyns(matt, v, oga));
  const ut = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * (matt.b / 2 + PLATTA.ut), z = sz * (matt.d / 2 + PLATTA.ut);
    ut.push([x, -PLATTA.djup, z], [x, 0, z]);
    if ((sx < 0 ? vanster : hoger) || (sz < 0 ? bak : fram)) ut.push([x, matt.h + LIST, z]);
  }
  return ut;
}

/**
 * Från punkten (x, y, z) i kamerans egna axlar (z mot kameran) syns allt inom avståndet k när
 * |x| ≤ tx · (k − z) och |y − lyft| ≤ ty · (k − z). Det är räta linjer, så svaret går att räkna ut direkt.
 */
function pass(matt, lutning, tx, ty, bort) {
  const sinL = Math.sin(lutning), cosL = Math.cos(lutning);
  let sida = 0, upp = -Infinity, ner = -Infinity;
  for (let i = 0; i < RIKTNINGAR; i++) {
    const v = (i / RIKTNINGAR) * 2 * Math.PI, sinV = Math.sin(v), cosV = Math.cos(v);
    for (const [px, py, pz] of horn(matt, sinV, cosV, bort * cosL)) {
      const x = px * cosV - pz * sinV, ut = px * sinV + pz * cosV;
      const y = py * cosL - ut * sinL, z = py * sinL + ut * cosL;
      sida = Math.max(sida, Math.abs(x) / tx + z);
      upp = Math.max(upp, y / ty + z);
      ner = Math.max(ner, -y / ty + z);
    }
  }
  return { avstand: Math.max(sida, (upp + ner) / 2), lyft: (ty * (upp - ner)) / 2 };
}

export function ramaIn({ matt, lutning, yta }) {
  const { bredd, hojd, topp, lada } = yta;
  const fri = Math.max(1, hojd - topp - lada);
  const ty = TAN * Math.max(0.2, 1 - (2 * LUFT) / fri), tx = TAN * (bredd / fri) * Math.max(0.2, 1 - (2 * LUFT) / bredd);
  // Vilka väggar som syns beror på avståndet, som beror på väggarna. Två varv räcker.
  let svar = pass(matt, lutning, tx, ty, 20);
  for (let i = 0; i < 2; i++) svar = pass(matt, lutning, tx, ty, svar.avstand);
  return svar;
}

export function skapaRumKamera({ lugnt = false } = {}) {
  let matt = RUM_MATT.normal, yta = { bredd: 1, hojd: 1, topp: 0, lada: 0 };
  const mal = { ...START, avstand: 1, lyft: 0 };
  const nu = { ...mal };
  let hoppa = true; // ett nytt rum eller en ny yta: rakt dit

  function rama() {
    Object.assign(mal, ramaIn({ matt, lutning: START.lutning, yta }));
  }

  return {
    nu,
    mal,
    satRum(m) {
      matt = m;
      Object.assign(mal, START);
      rama();
      hoppa = true;
    },
    satYta(y) {
      yta = y;
      rama();
      hoppa = true;
    },
    snurra(rad) { mal.vinkel += rad; },
    luta(rad) { mal.lutning = klamp(mal.lutning + rad, ...LUTNING); },
    /** Över 1 = längre bort. */
    zooma(ganger) { mal.zoom = klamp(mal.zoom * ganger, ...ZOOM); },
    hem() {
      nu.vinkel -= Math.round((nu.vinkel - START.vinkel) / VARV) * VARV; // kortaste vägen, inte alla varv tillbaka
      Object.assign(mal, START);
    },
    stega(dt) {
      const del = lugnt || hoppa ? 1 : 1 - Math.exp(-dt * MJUK);
      hoppa = false;
      let ror = false;
      for (const k in mal) {
        const kvar = mal[k] - nu[k];
        if (kvar === 0) continue;
        ror = true;
        nu[k] = Math.abs(kvar) < NARA ? mal[k] : nu[k] + kvar * del;
      }
      return ror;
    },
    rikta(kamera) {
      const { vinkel, lutning, zoom, avstand, lyft } = nu;
      const [sinV, cosV, sinL, cosL] = [Math.sin(vinkel), Math.cos(vinkel), Math.sin(lutning), Math.cos(lutning)];
      const m = { x: -sinV * sinL * lyft, y: cosL * lyft, z: -cosV * sinL * lyft }, k = avstand * zoom;
      kamera.fov = SYNFALT;
      kamera.position.set(m.x + sinV * cosL * k, m.y + sinL * k, m.z + cosV * cosL * k);
      kamera.lookAt(m.x, m.y, m.z);
      const { bredd, hojd, topp, lada } = yta;
      kamera.setViewOffset(bredd, Math.max(1, hojd - topp - lada), 0, -topp, bredd, hojd);
    },
  };
}
