// ============================================================================
// Figurerna i 3D (#1032): rörelserna, samma för alla figurer. Rena tal, inget three.
//
//   stallning(rorelse, t, matt, val) → hur alla leder står t sekunder in i rörelsen
//     matt  figurens mått (fasten.js)
//     val   { hojd, tid, langd, sjunk }   hojd = sitsens, liggytans eller hoppets höjd i bildens mått, tid = hela hoppet i
//           sekunder, langd = tempot som stegen är så långa som i, bar = figuren har något i höger hand,
//           sjunk = så mycket djupare än vanligt figuren ligger i en mjuk madrass,
//           intill = { sida, fram }, 0–1: så nära en möbel är det som bärs, vid sidan och framför
//
// Vinklar i radianer. lyft och bak = hela figurens läge i bildens mått. lut = hela figuren bakåt (−π/2 = på rygg).
// fotV och fotH = benet uppåt i förhållande till kroppen.
// Armen: ut = från rakt ner och utåt sidan, fram = svängd framåt. benFram = höfterna framåt, så att fötterna når ut
// över kanten när figuren sitter. flax = vingarna på ryggen bakåt, fall = tyget nertill, som svansen, och platt = 0–1, så
// platt det på ryggen ligger i sängen (ligglage i ryggsaker.js). ligg = 0–1, så mycket det som bärs ligger ner (liggvinkel i handsaker.js).
// svansLangd = svansens storlek, mindre än 1 när den dras in i sängen.
//
// Vid t = 0 är varje rörelse en stilla ställning. Den används när inget får röra sig (lugnt, andas: false).
// ============================================================================

import { LEDER, LINJE, PER_METER } from "./delar.js";

const { PI, abs, cos, hypot, max, min, sin } = Math;
const G = PI / 180;

export const RORELSER = { sta: "Stå", ga: "Gå", hoppa: "Hoppa", sitta: "Sitta", sova: "Sova", vinka: "Vinka" };

/** Rörelserna där figuren är på samma plats och bara andas, blinkar och rör svansen lite. */
export const VILA = new Set(["sta", "sitta", "sova"]);

/** Höjderna i bildens mått när anroparen inte säger något, och hoppets tid i sekunder. */
export const HOJDER = { sitta: 36, sova: 44, hoppa: 22 };
export const HOPP_TID = 1.3;
export const SJUNK = 2.5; // så djupt sjunker figuren ner i dynan eller madrassen
export const LUGN_DEL = 3; // hoppet är en tredjedel så högt med lugnt, som i tre/figur.js

// Gången. I tempo 1 går figuren: en fot är alltid på golvet. I högre tempo blir stegen längre och övergår i små skutt,
// så att korta ben hinner med utan att trippa: benet svänger mer, och mellan stegen är båda fötterna i luften.
const TAKT = 7.5; // rad/s i tempo 1. Ett varv är två steg
const HOFT = 17.6; // från golvet upp till höften, i bildens mått
const FULL = 3.2; // tempot där stegen är som längst (3D-rummets 2,5 m/s)
/** sving = benets största vinkel, mark = så stor del av svängningen (rad från mitten) som foten är på golvet. */
function steg(tempo) {
  const k = min(1, max(0, (abs(tempo) - 1) / (FULL - 1)));
  return { k, sving: 0.75 + 0.25 * k, mark: (PI / 2) * (1 - k / 2) };
}
/** Så långt hinner foten rulla på golvet per radian av svängningen, i medeltal medan den är där. */
const rullar = ({ sving, mark }) => (sving * sin(mark)) / mark;
/** Meter per sekund när figuren går i tempo 1 utan att fötterna glider. */
export const GANGFART = (HOFT / PER_METER) * TAKT * rullar(steg(1));
/**
 * Så fort går klockan i `ga`, så att fötterna följer golvet i `tempo` när stegen är så långa som i tempot `langd`.
 * Kortare ben tar lite fler steg.
 */
export const gangKlocka = (tempo, langd, { golv }) => (tempo * rullar(steg(1)) * HOFT) / rullar(steg(langd)) / (golv - LEDER.benV.vid[1]);

const BARUPP = 75; // grader: så högt lyfts armen i hoppet när den bär något

const mjuk = (a, b, v) => { const t = min(1, max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Blinkar snabbt var fjärde sekund. */
const blink = (t) => { const s = t % 4.1; return s > 3.92 ? sin(((s - 3.92) / 0.18) * PI) : 0; };

const RAK = () => ({
  lyft: 0, bak: 0, lut: 0, rull: 0, bred: 1, hog: 1,
  bal: [0, 0, 0], huvud: [0, 0, 0], armV: { ut: 0, fram: 0 }, armH: { ut: 0, fram: 0 }, benV: 0, benH: 0, fotV: 0, fotH: 0, benFram: 0, svans: [0, 0, 0], svansLangd: 1, blund: 0, ligg: 0, platt: 0, flax: 0, fall: [0, 0, 0],
});

/** Så mycket längre ner foten når när benet är svängt vinkeln v än när det hänger rakt ner. */
function fotNer({ fot }, v) {
  const [, hoft, z0] = LEDER.benV.vid, y = fot.y - hoft, z = fot.z - z0, ry = fot.r[1] + fot.kant, rz = fot.r[2] + fot.kant;
  const h = fot.horn === null ? null : fot.horn + fot.kant;
  const ner = h === null ? hypot(ry * cos(v), rz * sin(v)) : (ry - h) * cos(v) + (rz - h) * abs(sin(v)) + h;
  return y * cos(v) + z * sin(v) + ner - y - ry;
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
    p.fall = [0.02 + 0.02 * a, p.svans[1], 0];
    p.flax = 0.05 + 0.05 * sin(t * 1.7);
  },
  ga(p, t, matt, { langd }) {
    const f = t * TAKT, s = sin(f), c = cos(f), { k, sving, mark } = steg(langd);
    p.benV = sving * s;
    p.benH = -sving * s;
    p.rull = 0.07 * s;
    // Kroppen guppar när figuren går och skuttar när den springer. Foten som går bakåt rullar på golvet från häl till
    // tå, och den som går framåt lyfts.
    const gupp = 3 * abs(c) * (1 - k), skutt = k ? 6 * k * max(0, 1 - (c / cos(mark)) ** 2) : 0, lutar = matt.fot.x * sin(p.rull);
    p.lyft = gupp + skutt;
    p.fotV = fotNer(matt, p.benV) - gupp + 3.5 * max(0, -c) + lutar;
    p.fotH = fotNer(matt, p.benH) - gupp + 3.5 * max(0, c) - lutar;
    p.bal = [0.05, 0.1 * s, 0];
    p.huvud = [-0.03, -0.1 * s, -0.05 * s];
    p.armV = { ut: matt.vila.ga * G, fram: -sving * matt.vila.sving * s };
    p.armH = { ut: matt.vila.ga * G, fram: sving * matt.vila.sving * s };
    p.svans = [0, -0.3 * sin(f), 0];
    // Manteln vajar med svansen och lyfter mer ju fortare det går.
    p.fall = [0.08 + 0.25 * k + 0.05 * abs(c), p.svans[1], 0];
    p.flax = 0.06 + 0.14 * abs(s);
  },
  hoppa(p, t, { vila }, { hojd, tid, bar }) {
    const s = min(1, t / tid); // sats 0–0,25, luft 0,25–0,75, landning
    const ner = mjuk(0, 0.2, s) * (1 - mjuk(0.2, 0.3, s)) + mjuk(0.72, 0.8, s) * (1 - mjuk(0.8, 1, s));
    const l = min(1, max(0, (s - 0.25) / 0.5)), luft = 4 * l * (1 - l);
    p.lyft = hojd * luft;
    p.hog = 1 - 0.13 * ner + 0.05 * luft;
    p.bred = 1 + 0.08 * ner - 0.03 * luft;
    p.benV = p.benH = 0.35 * luft;
    const upp = min(125, vila.upp) * G;
    p.armV.ut += (upp - p.armV.ut) * luft;
    p.armH.ut += ((bar ? min(upp, BARUPP * G) : upp) - p.armH.ut) * luft;
    p.huvud = [0.08 * ner - 0.1 * luft, 0, 0];
    p.svans = [-0.35 * luft, 0, 0];
    p.fall = [0.5 * luft, 0, 0];
    p.flax = 0.06 + 0.44 * luft;
  },
  sitta(p, t, { golv, buk, vila }, { hojd }) {
    const a = sin(t * 2);
    p.lyft = hojd - (golv - buk) - SJUNK;
    p.benFram = 11;
    p.benV = -(78 + 7 * sin(t * 2.6)) * G;
    p.benH = -(78 - 7 * sin(t * 2.6)) * G;
    p.hog = 1 + 0.01 * a;
    p.armV = { ut: vila.sitt * G, fram: 0.35 };
    p.armH = { ut: vila.sitt * G, fram: 0.35 };
    p.huvud = [0, 0.18 * sin(t * 0.7), 0.05 * sin(t * 0.9)];
    p.svans = [0, 0.18 * sin(t * 1.7), 0];
    p.fall = [0, p.svans[1], 0];
  },
  sova(p, t, { rygg, vila }, { hojd, sjunk }) {
    const a = sin(t * 1.3);
    p.lut = -PI / 2;
    p.lyft = hojd + rygg.djup + LINJE - SJUNK - rygg.sjunk - sjunk;
    p.bak = 44; // figurens mitt hamnar över gruppens mitt, med huvudet bakåt
    p.bred = 1 + 0.02 * a;
    p.huvud = [0.16, 0, 0.12];
    p.armV = { ut: vila.sova * G, fram: 0.1 };
    p.armH = { ut: vila.sova * G, fram: 0.1 };
    p.svans = [0, 0.1, -0.6]; // ner mot fötterna och lite indragen: hel under täcket, men inte längre ner än fötterna
    p.svansLangd = 0.8;
    p.platt = 1;
    p.blund = 1;
  },
  vinka(p, t, { vila }) {
    POSER.sta(p, t);
    p.armH = { ut: (vila.upp + 17 * sin(t * 9)) * G, fram: vila.lut };
    p.huvud = [0, 0, -0.08 + 0.03 * sin(t * 4.5)];
    p.rull = 0.025;
    p.lyft = 0.25;
  },
};

export const LANGT = { sida: 0, fram: 0 }; // ingen möbel nära
export const LIGGARM = 58; // grader: så långt ut är armen med det som bärs i sängen
/** Nära en möbel hålls saken in framför kroppen (sida), eller dras bakåt från det som är framför (fram). Grader. */
const INTILL = { ut: -35, fram: 75, bak: 25 };
const UPPRATT = new Set(["sta", "ga", "vinka"]);
/** Med något i handen hålls höger arm ut, så att saken går fri från kroppen och huvudet, och figuren vinkar med den vänstra. */
function medSak(rorelse, p, bar, { sida, fram }) {
  if (rorelse === "ga") p.armH = { ut: bar, fram: 0.35 * p.armH.fram };
  if (rorelse === "sitta") p.armH.ut = max(p.armH.ut, bar);
  if (rorelse === "sova") { p.armH.ut = min(bar, LIGGARM * G); p.ligg = 1; }
  if (rorelse === "vinka") {
    p.armV = p.armH;
    p.armH = { ut: bar, fram: 0 };
    p.huvud[2] *= -1;
    p.rull *= -1;
  }
  if (UPPRATT.has(rorelse)) {
    const { armH } = p;
    armH.fram -= fram * INTILL.bak * G;
    p.armH = { ut: armH.ut + (INTILL.ut * G - armH.ut) * sida, fram: armH.fram + (INTILL.fram * G - armH.fram) * sida };
  }
}

export function stallning(rorelse, t, matt, { hojd = HOJDER[rorelse], tid = HOPP_TID, langd = 1, bar = false, sjunk = 0, intill = LANGT } = {}) {
  const p = RAK();
  p.armV.ut = matt.vila.armV * G;
  p.armH.ut = (bar ? matt.vila.bar : matt.vila.armH) * G;
  POSER[rorelse](p, t, matt, { hojd, tid, langd, bar, sjunk });
  if (bar) medSak(rorelse, p, matt.vila.bar * G, intill);
  p.blund = max(p.blund, blink(t));
  return p;
}

/** Mitt emellan två ställningar, så att figuren glider över i nästa rörelse. */
export function blanda(a, b, k) {
  if (typeof b === "number") return a + (b - a) * k;
  if (Array.isArray(b)) return b.map((v, i) => blanda(a[i], v, k));
  return Object.fromEntries(Object.entries(b).map(([n, v]) => [n, blanda(a[n], v, k)]));
}
