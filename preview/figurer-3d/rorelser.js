// ============================================================================
// Prov: figurerna i 3D (#1030). Rörelserna, samma för alla figurer. Rena tal, inget three.
//
//   stallning(rorelse, t, vila) → hur alla leder står vid tiden t (sekunder)
//
// Vinklar i radianer. lyft och bak = hela figurens läge i bildens mått. lut = hela figuren bakåt (−π/2 = på rygg).
// Armen: ut = från rakt ner och utåt sidan, fram = svängd framåt. vila = figurens egna armar i dagens bild.
// benFram = höfterna framåt, så att fötterna når ut över kanten när figuren sitter.
// ============================================================================

const { PI, abs, cos, max, min, sin } = Math;
const G = PI / 180;

export const RORELSER = { sta: "Stå", ga: "Gå", hoppa: "Hoppa", sitta: "Sitta", sova: "Sova", vinka: "Vinka" };

/** Så högt är sitsen och madrassen (mobler.js), och så högt upp är magens undersida när figuren står. */
export const SITS = 36, MADRASS = 44, BUK = 13;

const mjuk = (a, b, v) => { const t = min(1, max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Blinkar snabbt var fjärde sekund. */
const blink = (t) => { const s = t % 4.1; return s > 3.92 ? sin(((s - 3.92) / 0.18) * PI) : 0; };

const RAK = () => ({
  lyft: 0, bak: 0, lut: 0, rull: 0, bred: 1, hog: 1,
  bal: [0, 0, 0], huvud: [0, 0, 0], armV: { ut: 0, fram: 0 }, armH: { ut: 0, fram: 0 }, benV: 0, benH: 0, benFram: 0, svans: [0, 0, 0], blund: 0,
});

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
  ga(p, t) {
    const f = t * 7.5, s = sin(f);
    p.benV = 0.75 * s;
    p.benH = -0.75 * s;
    p.lyft = 3 * abs(cos(f));
    p.rull = 0.07 * s;
    p.bal = [0.05, 0.1 * s, 0];
    p.huvud = [-0.03, -0.1 * s, -0.05 * s];
    p.armV = { ut: min(p.armV.ut, 25 * G), fram: -0.75 * s };
    p.armH = { ut: min(p.armH.ut, 25 * G), fram: 0.75 * s };
    p.svans = [0, 0.3 * sin(f), 0];
  },
  hoppa(p, t) {
    const s = (t % 1.3) / 1.3; // sats 0–0,25, luft 0,25–0,75, landning
    const ner = mjuk(0, 0.2, s) * (1 - mjuk(0.2, 0.3, s)) + mjuk(0.72, 0.8, s) * (1 - mjuk(0.8, 1, s));
    const l = min(1, max(0, (s - 0.25) / 0.5)), luft = 4 * l * (1 - l);
    p.lyft = 22 * luft;
    p.hog = 1 - 0.13 * ner + 0.05 * luft;
    p.bred = 1 + 0.08 * ner - 0.03 * luft;
    p.benV = p.benH = 0.35 * luft;
    p.armV.ut += (125 * G - p.armV.ut) * luft;
    p.armH.ut += (125 * G - p.armH.ut) * luft;
    p.huvud = [0.08 * ner - 0.1 * luft, 0, 0];
    p.svans = [-0.35 * luft, 0, 0];
  },
  sitta(p, t) {
    const a = sin(t * 2);
    p.lyft = SITS - BUK;
    p.benFram = 11;
    p.benV = -(78 + 7 * sin(t * 2.6)) * G;
    p.benH = -(78 - 7 * sin(t * 2.6)) * G;
    p.hog = 1 + 0.01 * a;
    p.armV = { ut: 24 * G, fram: 0.35 };
    p.armH = { ut: 24 * G, fram: 0.35 };
    p.huvud = [0, 0.18 * sin(t * 0.7), 0.05 * sin(t * 0.9)];
    p.svans = [0, 0.18 * sin(t * 1.7), 0];
  },
  sova(p, t) {
    const a = sin(t * 1.3);
    p.lut = -PI / 2;
    p.lyft = MADRASS + 16.5;
    p.bak = 44; // huvudet på kudden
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
  },
};

export function stallning(rorelse, t, vila) {
  const p = RAK();
  p.armV.ut = vila.armV * G;
  p.armH.ut = vila.armH * G;
  POSER[rorelse](p, t);
  p.blund = max(p.blund, blink(t));
  return p;
}

/** Mitt emellan två ställningar, så att figuren glider över i nästa rörelse. */
export function blanda(a, b, k) {
  if (typeof b === "number") return a + (b - a) * k;
  if (Array.isArray(b)) return b.map((v, i) => blanda(a[i], v, k));
  return Object.fromEntries(Object.entries(b).map(([n, v]) => [n, blanda(a[n], v, k)]));
}
