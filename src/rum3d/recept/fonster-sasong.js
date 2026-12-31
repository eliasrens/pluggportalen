// Recept i 3D: utsikten genom fönstret när en säsong är på, och julens ljusslinga. Förlagan är fönstret i
// src/art-room.js och fonsterJul i src/jul/jul-art-varld.js. Utan säsong gäller fönstret i rummet.js.
//
//   fonsterDelar({ sasong, kvall, jul })   hela fönstret. sasong = nyckeln i SEASONS
//   BLINKAR                                varannan lampa i slingan, för sig: de ändrar ljusstyrka (rum-fonster.js)

import { SEASONS } from "../../season-config.js";
import { GUL, INK, kula, lada } from "./delar.js";
import { bojtRor } from "./former-hem.js";
import { RUMMET, fonster, manOchStjarnor } from "./rummet.js";

const SNO = "#eef3f8", SNO_SKUGGA = "#94abc4", KVALL = "#2f3a66";
const LAMPOR = ["#f7c948", "#ef6f6c", "#6fc66f"];
const TOPP = 0.585, REMSA = 0.17;

const rgb = (hex) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
const blanda = (a, b, t) => `#${rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * t).toString(16).padStart(2, "0")).join("")}`;

/** Himlen skiftar uppifrån och ner: remsor bredvid varandra, för en form har ingen toning. */
const himmel = ({ sky1, sky2 }) => Array.from({ length: 5 }, (_, i) => {
  const y = TOPP - REMSA * (i + 0.5);
  return lada([1.22, REMSA, 0.02], blanda(sky1, sky2, (0.675 - y) / 1.35), [0, y, 0.085], { runda: 0, kant: 0, glod: true });
});
/** En driva på underkanten, [mitten, halva bredden, höjden]: ett plattat klot, med lite skugga runt om. */
const FOT = -0.585;
const driva = ([x, r, h], dimma) => [[SNO_SKUGGA, 0.012, 0.106], [SNO, 0, 0.112]].map(([farg, mer, z]) =>
  kula(r, dimma(farg), [x, FOT, z], { skala: [1 + mer / r, (h + mer) / r, 0.06], kant: 0, glod: true }));
/** Karmens underkant ligger framför drivornas undre halva. */
const LIST = lada([1.3, 0.09, 0.05], "#fff8ea", [0, FOT - 0.045, 0.107], { runda: 0, kant: 0 });

function utsikt(sasong, kvall) {
  const palett = SEASONS[sasong].palette, dimma = (farg) => (kvall ? blanda(farg, KVALL, 0.55) : farg.toLowerCase());
  return [
    ...(kvall ? manOchStjarnor : [...himmel(palett), kula(0.16, GUL, [-0.3, 0.25, 0.1], { skala: [1, 1, 0.1], kant: 0, glod: true })]),
    lada([1.22, 0.34, 0.01], dimma(palett.hill), [0, -0.415, 0.1], { runda: 0.004, kant: 0, glod: true }),
    ...(sasong === "vinter" ? [[-0.44, 0.155, 0.13], [-0.27, 0.17, 0.08], [0.49, 0.105, 0.11], [0.36, 0.15, 0.06]].flatMap((d) => driva(d, dimma)).concat(LIST) : []),
  ];
}

/** Tråden i två mjuka bågar längs överkanten, x = -0,64 … 0,64. */
const trad = (x) => [x, 0.607 - 0.082 * Math.sin((Math.PI * (x + 0.64)) / 0.64) ** 2, 0.15];
const slinga = Array.from({ length: 10 }, (_, i) => {
  const [x, y, z] = trad(-0.576 + i * 0.128);
  return [
    kula(0.041, INK, [x, y - 0.034, z], { skala: [1, 1.1, 0.4], kant: 0 }),
    kula(0.032, LAMPOR[i % 3], [x, y - 0.034, z + 0.008], { skala: [1, 1.1, 0.6], kant: 0, glod: true }),
  ];
});
// Utan egen kontur: annars blev den gul när fönstret är valt.
const FAST = [
  ...bojtRor(Array.from({ length: 21 }, (_, i) => trad(-0.64 + i * 0.064)), 0.009, INK, { sidor: 6, kant: 0 }),
  ...slinga.flatMap(([mork, lampa], i) => (i % 2 ? [mork] : [mork, lampa])),
];
export const BLINKAR = slinga.flatMap(([, lampa], i) => (i % 2 ? [lampa] : []));

/** En säsong utan egen palett (sommaren) har dagens fönster. */
export const harUtsikt = (sasong) => !!SEASONS[sasong]?.palette.hill;

export function fonsterDelar({ sasong, kvall, jul }) {
  const { delar } = harUtsikt(sasong) ? fonster(utsikt(sasong, kvall)) : RUMMET[kvall ? "fonster-kvall" : "fonster"];
  return jul ? [...delar, ...FAST] : delar;
}
