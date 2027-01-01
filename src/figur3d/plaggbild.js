// ============================================================================
// Figurerna i 3D (#1036): från plaggets egen bild till figurens mått.
//
// Ett plagg är ritat i sin egen viewBox (art-wearables-*.js) och läggs i platsens ruta på figuren (.af-hatt, .af-ansikte … i
// src/styles/08-avatar-klader.css och 34-kostymer.css). urBild räknar om, så att punkterna kan tas rakt ur SVG-konsten.
// ============================================================================

import { BLACK, ritat } from "./delar.js";
import { fyll, innanfor, oval, pa } from "./bildform.js";

/**
 * Rutan på figuren: mitten, höjden som bilden ligger mot, bredd och höjd. nere = 1: bilden ligger mot nederkanten, 0.5: mitt på.
 * mun och skagg är ansiktssakerna som sitter lägre (anchor i konsten).
 */
const RUTOR = {
  hatt: { mitt: 50, kant: 24, b: 62, h: 31.2, nere: 1 }, hals: { mitt: 50, kant: 52.8, b: 46, h: 26.4, nere: 0 },
  ansikte: { mitt: 50, kant: 34.8, b: 50, h: 19.2, nere: 0.5 }, mun: { mitt: 50, kant: 46.8, b: 50, h: 19.2, nere: 0.5 }, skagg: { mitt: 50, kant: 52.8, b: 58, h: 33.6, nere: 0.5 },
  // Manteln och de små vingarna hänger 13 mått lägre bakifrån än framifrån i dagens bild. I 3D är det samma plagg, så rutan ligger mitt emellan.
  rygg: { mitt: 50, kant: 40.2, b: 68, h: 64.8, nere: 0 }, smavingar: { mitt: 50, kant: 36.6, b: 68, h: 64.8, nere: 0, bred: 1.13 }, vingar: { mitt: 50, kant: 16.8, b: 100, h: 67.2, nere: 0 }, sack: { mitt: 50, kant: 21.6, b: 80, h: 72, nere: 0 },
  hand: { mitt: 81, kant: 86.4, b: 32, h: 55.2, nere: 1 },
};

/**
 * plats = en av rutorna ovan, b och h = plaggets viewBox. Svaret: s = skalan, x(v) och y(v) = en punkt i figurens mått,
 * d(path) = hela pathen (stora bokstäver, "x y" med mellanslag). Ett Z blir en linje tillbaka till början.
 */
export function urBild(plats, b, h) {
  const r = RUTOR[plats], s = Math.min(r.b / b, r.h / h);
  const x = (v) => r.mitt + s * (r.bred ?? 1) * (v - b / 2), y = (v) => r.kant + s * (v - r.nere * h);
  return {
    s, x, y,
    d(path) {
      const [start] = path.match(/-?[\d.]+ -?[\d.]+/);
      return path.replace("Z", `L${start}`).replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, a, c) => `${x(+a).toFixed(3)} ${y(+c).toFixed(3)}`);
    },
  };
}

/** <rect> som path. */
export const rekt = (x, y, b, h, r) =>
  `M${x + r} ${y} L${x + b - r} ${y} Q${x + b} ${y} ${x + b} ${y + r} L${x + b} ${y + h - r} Q${x + b} ${y + h} ${x + b - r} ${y + h} L${x + r} ${y + h} Q${x} ${y + h} ${x} ${y + h - r} L${x} ${y + r} Q${x} ${y} ${x + r} ${y}`;
/** Punkterna [[x, y] …] som path. */
export const path = (p) => `M${p.map(([x, y]) => `${x.toFixed(3)} ${y.toFixed(3)}`).join(" L")}`;

/** Femuddig stjärna, som star5 i art-mystery.js. */
export const stjarna = (cx, cy, R, r = R * 0.42) =>
  Array.from({ length: 11 }, (_, i) => { const a = ((i / 5 - 0.5) * Math.PI), k = i % 2 ? r : R; return [cx + k * Math.cos(a), cy + k * Math.sin(a)]; });

/** En platt form [[x, y] …] målad på ytan. streck = bredden på ett streck runt om. sida −1 = på baksidan. */
export function malad(led, kant, mitt, yta, farg, { lyft = 0.5, sida = 1, streck = 0, ringar = 2, glod = 0.5 } = {}) {
  const ut = streck ? innanfor(kant, -streck) : null;
  return [
    ...(ut ? [ritat(led, pa(fyll([...ut, ut[0]], mitt, ringar), yta, lyft - 0.2, sida), BLACK, { glod: 2 })] : []),
    ritat(led, pa(fyll(kant, mitt, ringar), yta, lyft, sida), farg, { glod }),
  ];
}
/** En rund prick på ytan. */
export const rund = (led, x, y, r, yta, farg, val) => malad(led, oval(x, y, r, r, 14), [x, y], yta, farg, val);
