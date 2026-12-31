// ============================================================================
// Figurerna i 3D (#1032): rörelserna, samma för alla figurer. Rena tal, inget three.
//
//   stallning(rorelse, t, matt, val) → hur alla leder står t sekunder in i rörelsen
//     matt  figurens mått (fasten.js)
//     val   { hojd, tid }   hojd = sitsens, liggytans eller hoppets höjd i bildens mått. tid = hela hoppet i sekunder
//
// Vinklar i radianer. lyft och bak = hela figurens läge i bildens mått. lut = hela figuren bakåt (−π/2 = på rygg).
// fotV och fotH = benet uppåt i förhållande till kroppen.
// Armen: ut = från rakt ner och utåt sidan, fram = svängd framåt. benFram = höfterna framåt, så att fötterna når ut
// över kanten när figuren sitter.
//
// Vid t = 0 är varje rörelse en stilla ställning. Den används när inget får röra sig (lugnt, andas: false).
// ============================================================================

import { LEDER, LINJE } from "./delar.js";

const { PI, abs, cos, hypot, max, min, sin } = Math;
const G = PI / 180;

export const RORELSER = { sta: "Stå", ga: "Gå", hoppa: "Hoppa", sitta: "Sitta", sova: "Sova", vinka: "Vinka" };

/** Rörelserna där figuren är på samma plats och bara andas, blinkar och rör svansen lite. */
export const VILA = new Set(["sta", "sitta", "sova"]);

/** Höjderna i bildens mått när anroparen inte säger något, och hoppets tid i sekunder. */
export const HOJDER = { sitta: 36, sova: 44, hoppa: 22 };
export const HOPP_TID = 1.3;
const SJUNK = 2.5; // så djupt sjunker figuren ner i dynan eller madrassen
export const LUGN_DEL = 3; // hoppet är en tredjedel så högt med lugnt, som i tre/figur.js

const STEG = { takt: 7.5, sving: 0.75 }; // rad/s, och benets största vinkel
const HOFT = 0.22; // meter från golvet upp till höften
/** Meter per sekund när figuren går i tempo 1 utan att fötterna glider: så långt rullar foten på en halv svängning. */
export const GANGFART = (2 * HOFT * STEG.sving * STEG.takt) / PI;

const mjuk = (a, b, v) => { const t = min(1, max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Blinkar snabbt var fjärde sekund. */
const blink = (t) => { const s = t % 4.1; return s > 3.92 ? sin(((s - 3.92) / 0.18) * PI) : 0; };

const RAK = () => ({
  lyft: 0, bak: 0, lut: 0, rull: 0, bred: 1, hog: 1,
  bal: [0, 0, 0], huvud: [0, 0, 0], armV: { ut: 0, fram: 0 }, armH: { ut: 0, fram: 0 }, benV: 0, benH: 0, fotV: 0, fotH: 0, benFram: 0, svans: [0, 0, 0], blund: 0,
});

/** Så mycket längre ner foten når när benet är svängt vinkeln v än när det hänger rakt ner. */
function fotNer({ fot }, v) {
  const [, hoft, z0] = LEDER.benV.vid, y = fot.y - hoft, z = fot.z - z0, ry = fot.r[1] + LINJE, rz = fot.r[2] + LINJE;
  return y * cos(v) + z * sin(v) + hypot(ry * cos(v), rz * sin(v)) - y - ry;
}

const POSER = {
  sta(p, t) {
    const a = sin(t * 2.2);
    p.hog = 1 + 0.012 * a;
    p.bred = 1 - 0.008 * a;
    p.huvud = [0.015 * a, 0, 0.03 * sin(t * 0.9)];
    p.armV.ut += 0.05 * a;
    p.armH.ut += 0.05 * a;
    p.svans = [0, 0.16 * sin(t * 1.7), 0.05 * sin(t * 1.7 + 1)];
  },
  ga(p, t, matt) {
    const f = t * STEG.takt, s = sin(f);
    p.benV = STEG.sving * s;
    p.benH = -STEG.sving * s;
    p.rull = 0.07 * s;
    // Kroppen guppar. Foten som går bakåt rullar på golvet från häl till tå, och den som går framåt lyfts.
    const gupp = 3 * abs(cos(f)), upp = 3.5 * cos(f), lutar = matt.fot.x * sin(p.rull);
    p.lyft = gupp;
    p.fotV = fotNer(matt, p.benV) - gupp + max(0, -upp) + lutar;
    p.fotH = fotNer(matt, p.benH) - gupp + max(0, upp) - lutar;
    p.bal = [0.05, 0.1 * s, 0];
    p.huvud = [-0.03, -0.1 * s, -0.05 * s];
    p.armV = { ut: min(p.armV.ut, 25 * G), fram: -0.75 * s };
    p.armH = { ut: min(p.armH.ut, 25 * G), fram: 0.75 * s };
    p.svans = [0, 0.3 * sin(f), 0];
  },
  hoppa(p, t, _matt, { hojd, tid }) {
    const s = min(1, t / tid); // sats 0–0,25, luft 0,25–0,75, landning
    const ner = mjuk(0, 0.2, s) * (1 - mjuk(0.2, 0.3, s)) + mjuk(0.72, 0.8, s) * (1 - mjuk(0.8, 1, s));
    const l = min(1, max(0, (s - 0.25) / 0.5)), luft = 4 * l * (1 - l);
    p.lyft = hojd * luft;
    p.hog = 1 - 0.13 * ner + 0.05 * luft;
    p.bred = 1 + 0.08 * ner - 0.03 * luft;
    p.benV = p.benH = 0.35 * luft;
    p.armV.ut += (125 * G - p.armV.ut) * luft;
    p.armH.ut += (125 * G - p.armH.ut) * luft;
    p.huvud = [0.08 * ner - 0.1 * luft, 0, 0];
    p.svans = [-0.35 * luft, 0, 0];
  },
  sitta(p, t, { golv, buk }, { hojd }) {
    const a = sin(t * 2);
    p.lyft = hojd - (golv - buk) - SJUNK;
    p.benFram = 11;
    p.benV = -(78 + 7 * sin(t * 2.6)) * G;
    p.benH = -(78 - 7 * sin(t * 2.6)) * G;
    p.hog = 1 + 0.01 * a;
    p.armV = { ut: 24 * G, fram: 0.35 };
    p.armH = { ut: 24 * G, fram: 0.35 };
    p.huvud = [0, 0.18 * sin(t * 0.7), 0.05 * sin(t * 0.9)];
    p.svans = [0, 0.18 * sin(t * 1.7), 0];
  },
  sova(p, t, { rygg }, { hojd }) {
    const a = sin(t * 1.3);
    p.lut = -PI / 2;
    p.lyft = hojd + rygg.djup + LINJE - SJUNK;
    p.bak = 44; // figurens mitt hamnar över gruppens mitt, med huvudet bakåt
    p.bred = 1 + 0.02 * a;
    p.huvud = [0.16, 0, 0.12];
    p.armV = { ut: 22 * G, fram: 0.1 };
    p.armH = { ut: 22 * G, fram: 0.1 };
    p.svans = [0, 0.1, 0];
    p.blund = 1;
  },
  vinka(p, t) {
    POSER.sta(p, t);
    p.armH = { ut: (138 + 17 * sin(t * 9)) * G, fram: 0.25 };
    p.huvud = [0, 0, -0.08 + 0.03 * sin(t * 4.5)];
    p.rull = 0.025;
    p.lyft = 0.25;
  },
};

export function stallning(rorelse, t, matt, { hojd = HOJDER[rorelse], tid = HOPP_TID } = {}) {
  const p = RAK();
  p.armV.ut = matt.vila.armV * G;
  p.armH.ut = matt.vila.armH * G;
  POSER[rorelse](p, t, matt, { hojd, tid });
  p.blund = max(p.blund, blink(t));
  return p;
}

/** Mitt emellan två ställningar, så att figuren glider över i nästa rörelse. */
export function blanda(a, b, k) {
  if (typeof b === "number") return a + (b - a) * k;
  if (Array.isArray(b)) return b.map((v, i) => blanda(a[i], v, k));
  return Object.fromEntries(Object.entries(b).map(([n, v]) => [n, blanda(a[n], v, k)]));
}
