// ============================================================================
// Pluggporten – dekormaten: konst i fyra tuggsteg + registrering (#925, epic Köket)
// ----------------------------------------------------------------------------
// Samma serie som art-furniture.js: kontur #3B3350 (LINE/THIN), tvåtonade ytor,
// små högdagrar och mjuk kontaktskugga under fatet. Schemat är art-items.js:s
// id → { viewBox, w (rem), art } plus `steg: [3/4, 1/2, 1/4]` – samma viewBox
// i alla steg, så rätten står kvar på exakt samma punkt medan den äts
// (itemSvg(id, { steg })). Varje rätt ritas av en funktion av hur många
// fjärdedelar som är KVAR (4 = hel … 1 = en fjärdedel); bitarna försvinner
// framifrån så att det som är kvar syns, och smulor på fatet visar att någon ätit.
// Id:na och priserna står i mat-katalog.js (sparas i Firestore).
// Laddas LAZY (#271) via loadCollectionArt() i art-items.js – modulen får aldrig
// importeras statiskt från bootgrafen.
// ============================================================================

import { O, shadow } from "./art-style.js";
import { registerItemArt } from "./art-items.js";
import { registerShopItems } from "./shop-items.js";
import { MAT_VAROR } from "./mat-katalog.js";

const VB = "0 0 56 44";
// Seriens kontur #3B3350, men tunnare än möblernas 3/2,2: rätterna är små och
// detaljrika, och med möblernas bredd blev de mörka klumpar i rummets skala.
const LINE = `stroke="${O}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"`;
const THIN = `stroke="${O}" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"`;
const W = 2.4; // rem – lagom på ett bord (matbordet är 5,8 rem)
const f = (n) => +n.toFixed(2);
const KANT = "#DCE7F2";
const DEG = "#F3D9A4";
const SKORPA = "#D9A45E";
const SMULA = "#C98A4B";

// --- Fat och skålar --------------------------------------------------------

/** Tallrik/fat: platt vit ellips med blå kant och kontaktskugga. */
const fat = (cx, cy, rx, ry = rx * 0.27) =>
  shadow(cx, f(cy + ry + 1.2), f(rx * 0.95)) +
  `<ellipse cx="${cx}" cy="${f(cy + 1)}" rx="${rx}" ry="${f(ry)}" fill="${KANT}" ${LINE}/>` +
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${f(ry)}" fill="#fff" ${THIN}/>` +
  `<ellipse cx="${cx}" cy="${f(cy - ry * 0.08)}" rx="${f(rx * 0.7)}" ry="${f(ry * 0.58)}" fill="none" stroke="${KANT}" stroke-width="2"/>`;

/** Smulor på fatet när något är uppätet (fler ju mer som är borta). */
function smulor(kvar, pos) {
  let s = "";
  for (const [x, y] of pos.slice(0, (4 - kvar) * 2)) s += `<circle cx="${x}" cy="${y}" r="0.95" fill="${SMULA}"/>`;
  return s;
}
const SMULOR_FAT = [[13, 35.5], [41, 34.8], [18, 37.2], [36, 37.4], [24, 36.8], [45, 36.6]];

/** De `n` första bitarna (ritordning bak → fram; uppätet tas bakifrån i listan = framifrån i bilden). */
const bitar = (lista, n, rita) => lista.slice(0, n).map((p) => rita(...p)).join("");

// --- Fat med kakor: 8 → 6 → 4 → 2 -----------------------------------------
const kaka = (x, y) =>
  `<ellipse cx="${x}" cy="${y}" rx="5" ry="3" fill="#E0A85E" ${THIN}/>` +
  `<path d="M${x - 3} ${f(y - 1)} Q${x} ${f(y - 2.2)} ${x + 3} ${f(y - 1)}" fill="none" stroke="#F3C97A" stroke-width="1.4" stroke-linecap="round"/>` +
  `<circle cx="${f(x - 1.8)}" cy="${f(y + 0.4)}" r="0.85" fill="#6B4226"/>` +
  `<circle cx="${f(x + 1.7)}" cy="${f(y + 0.8)}" r="0.85" fill="#6B4226"/>` +
  `<circle cx="${f(x + 0.3)}" cy="${f(y - 0.9)}" r="0.7" fill="#6B4226"/>`;
const KAKOR = [[17, 30.5], [28, 30], [39, 30.5], [12, 34], [22, 34.5], [33, 34.5], [43, 34], [28, 26.5]];
const kakor = (kvar) => fat(28, 33, 23) + smulor(kvar, SMULOR_FAT) + bitar(KAKOR, kvar * 2, kaka);

// --- Fat med bullar: 4 → 3 → 2 → 1 -----------------------------------------
const bulle = (x, y) =>
  `<path d="M${x - 7} ${y} Q${x - 7.5} ${y - 7.5} ${x} ${y - 7.8} Q${x + 7.5} ${y - 7.5} ${x + 7} ${y} Q${x} ${y + 2} ${x - 7} ${y} Z" fill="#D08A43" ${THIN}/>` +
  `<path d="M${x - 3.5} ${y - 3} Q${x - 3} ${y - 6} ${x} ${y - 5.6} Q${x + 3} ${y - 5} ${x + 2} ${y - 2.6} Q${x} ${y - 1} ${x - 1.4} ${y - 3.2}" fill="none" stroke="#9A5B2A" stroke-width="1.5" stroke-linecap="round"/>` +
  `<path d="M${x - 4.5} ${y - 5.6} Q${x - 3} ${y - 7} ${x - 1} ${y - 7.1}" fill="none" stroke="#F3C97A" stroke-width="1.4" stroke-linecap="round"/>` +
  `<circle cx="${x - 4}" cy="${y - 2}" r="0.8" fill="#fff"/><circle cx="${x + 4.2}" cy="${y - 3.5}" r="0.8" fill="#fff"/>` +
  `<circle cx="${x + 1}" cy="${y - 6.6}" r="0.8" fill="#fff"/>`;
const BULLAR = [[28, 29.5], [16, 32.5], [40, 32.5], [28, 35.8]];
const bullar = (kvar) => fat(28, 33, 23) + smulor(kvar, SMULOR_FAT) + bitar(BULLAR, kvar, bulle);

// --- Skål med glass: 4 kulor → 1 -------------------------------------------
const KULOR = [["#FFF4D6", "#FFE4A8"], ["#F890B7", "#FDBBD4"], ["#8A5A3C", "#B07A52"], ["#9BD88A", "#C6EDB6"]];
const kula = (x, y, i) =>
  `<circle cx="${x}" cy="${y}" r="6.2" fill="${KULOR[i][0]}" ${THIN}/>` +
  `<path d="M${x - 3.5} ${y - 2.5} Q${x - 2} ${y - 4.6} ${x + 0.5} ${y - 4.6}" fill="none" stroke="${KULOR[i][1]}" stroke-width="1.8" stroke-linecap="round"/>`;
const glass = (kvar) => {
  const k = [[28, 21.5, 0], [20, 22.5, 1], [36, 22.5, 2], [28, 14.5, 3]].slice(0, kvar);
  let s = shadow(28, 41, 10);
  s += `<path d="M24 41 H32 L30.5 36.5 H25.5 Z" fill="${KANT}" ${THIN}/>` + `<rect x="26.3" y="31" width="3.4" height="6" fill="${KANT}" ${THIN}/>`;
  s += k.map(([x, y, i]) => kula(x, y, i)).join("");
  if (kvar >= 3) s += `<path d="M39 21 L46 9.5" stroke="#3B3350" stroke-width="4.6" stroke-linecap="round"/><path d="M39 21 L46 9.5" stroke="#F3C97A" stroke-width="3" stroke-linecap="round"/>`;
  if (kvar === 4) s += `<path d="M28 8.5 Q29 5.5 31.5 4.5" fill="none" stroke="#6FC66F" stroke-width="1.6" stroke-linecap="round"/><circle cx="28" cy="9" r="2.6" fill="#EF4E5A" ${THIN}/>`;
  s += `<path d="M11 24.5 H45 Q43 33.5 28 33.5 Q13 33.5 11 24.5 Z" fill="#BFE3F5" ${LINE}/>` +
    `<path d="M15 27.5 Q19 30.6 25 31" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity="0.85"/>`;
  return s;
};

// --- Fruktskål: äpple, apelsin, banan, vindruvor -----------------------------
const FRUKT = [
  // vindruvor (bak till vänster) – sist kvar
  () => [[17, 19], [21.5, 18], [19, 22.5], [23.5, 22], [14.8, 23]].map(([x, y]) =>
    `<circle cx="${x}" cy="${y}" r="3" fill="#B79BE0" ${THIN}/>`).join("") +
    `<path d="M19.5 15.5 Q20.5 13.5 22.5 13" fill="none" stroke="#6FC66F" stroke-width="1.6" stroke-linecap="round"/>`,
  // banan (bak, över skålen)
  () => `<path d="M24 16 Q34 22 44 14 Q45.5 17 43 19.5 Q34 27 23.5 19 Z" fill="#F7D046" ${THIN}/>` +
    `<path d="M43.5 14.2 L45.4 12.6" stroke="#6B4226" stroke-width="2" stroke-linecap="round"/>`,
  // apelsin (höger fram)
  () => `<circle cx="36" cy="22.5" r="6" fill="#F49E4C" ${THIN}/>` +
    `<path d="M32.8 20 Q34 18.3 36 18.2" fill="none" stroke="#FBC58A" stroke-width="1.6" stroke-linecap="round"/>`,
  // äpple (vänster fram)
  () => `<path d="M21.5 18.5 Q16 17 15.5 23 Q16 29 21.5 28.5 Q27 29 27.5 23 Q27 17 21.5 18.5 Z" fill="#EF6F6C" ${THIN}/>` +
    `<path d="M21.5 18.5 Q21.8 16.2 23 15" fill="none" stroke="#6B4226" stroke-width="1.6" stroke-linecap="round"/>` +
    `<path d="M23 16.4 Q26 15 27 16.8 Q24.5 18 23 16.4 Z" fill="#6FC66F"/>`,
];
const frukt = (kvar) =>
  shadow(28, 40.5, 15) +
  FRUKT.slice(0, kvar).map((r) => r()).join("") +
  `<path d="M7 25 H49 Q47 37.5 28 37.5 Q9 37.5 7 25 Z" fill="#7FC7E8" ${LINE}/>` +
  `<rect x="20" y="36" width="16" height="4" rx="1.6" fill="#5FA8D3" ${THIN}/>` +
  `<path d="M11 28.5 Q15 33 23 34" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity="0.8"/>`;

// --- Fat med mackor (öppna smörgåsar): 4 → 1 ---------------------------------
const macka = (x, y) =>
  `<rect x="${x - 8}" y="${y - 4.6}" width="16" height="8.4" rx="3" fill="${SKORPA}" ${THIN}/>` +
  `<rect x="${x - 6.6}" y="${y - 3.4}" width="13.2" height="6" rx="2" fill="${DEG}"/>` +
  `<path d="M${x - 6.4} ${y - 2.2} Q${x - 4.6} ${y - 4.4} ${x - 2.6} ${y - 2.6} Q${x - 1} ${y - 4.4} ${x + 0.8} ${y - 2.4} L${x + 0.4} ${y + 2} L${x - 6} ${y + 2} Z" fill="#9BD88A"/>` +
  `<path d="M${x - 4.6} ${y - 1.6} L${x + 3.4} ${y - 2.4} L${x + 2.8} ${y + 1.8} L${x - 4.2} ${y + 1.8} Z" fill="#F7C948"/>` +
  `<circle cx="${x + 3.6}" cy="${y - 0.2}" r="2.4" fill="#EF6F6C" ${THIN}/>` +
  `<circle cx="${x - 1.6}" cy="${y}" r="2.1" fill="#6FC66F" ${THIN}/><circle cx="${x - 1.6}" cy="${y}" r="0.9" fill="#E3F6D9"/>`;
const MACKOR = [[19, 28.6], [37, 28.6], [16, 34], [35, 34.2]];
const mackor = (kvar) => fat(28, 33, 23) + smulor(kvar, SMULOR_FAT) + bitar(MACKOR, kvar, macka);

// --- Pannkakor med sylt: en trave på 4 → 1 ----------------------------------
const pannkakor = (kvar) => {
  let s = fat(28, 34, 21);
  let y = 32;
  for (let i = 0; i < kvar; i++, y -= 3.2) {
    s += `<path d="M13 ${y} L13 ${f(y + 2.2)} A15 4.2 0 0 0 43 ${f(y + 2.2)} L43 ${y} Z" fill="#D9A45E" ${THIN}/>` +
      `<ellipse cx="28" cy="${y}" rx="15" ry="4.2" fill="#F3C97A" ${THIN}/>`;
  }
  y += 3.2; // översta pannkakan
  s += `<path d="M22 ${f(y - 0.6)} Q21 ${f(y - 3.4)} 25 ${f(y - 3.2)} Q28 ${f(y - 5.4)} 31.5 ${f(y - 2.8)} Q35 ${f(y - 2)} 33 ${f(y + 0.6)} Q28 ${f(y + 2)} 22 ${f(y - 0.6)} Z" fill="#D7354A" ${THIN}/>` +
    `<path d="M24.5 ${f(y - 1.8)} Q26 ${f(y - 3)} 28 ${f(y - 2.8)}" fill="none" stroke="#F27A8A" stroke-width="1.5" stroke-linecap="round"/>` +
    `<path d="M33 ${f(y - 1)} Q32 ${f(y - 4.8)} 35.5 ${f(y - 5.2)} Q39 ${f(y - 4.4)} 38.6 ${f(y - 1.2)} Q36 ${f(y + 0.4)} 33 ${f(y - 1)} Z" fill="#fff" ${THIN}/>`;
  return s + smulor(kvar, SMULOR_FAT);
};

// --- Soppgryta: ytan sjunker för varje tugga --------------------------------
const soppa = (kvar) => {
  const dy = [0, 5, 3.6, 2.2, 0.8][kvar]; // hur långt ner soppan står
  let s = shadow(28, 40.5, 18);
  // ånga
  if (kvar >= 2) s += `<path d="M22 11 Q19.5 8 22 5.5 Q24.5 3 22 0.8 M32 11 Q29.5 8 32 5.5 Q34.5 3 32 0.8" fill="none" stroke="#C6D6E8" stroke-width="2" stroke-linecap="round"/>`;
  // insidan: mörk vägg, soppan, sleven
  s += `<ellipse cx="28" cy="16" rx="16" ry="4.6" fill="#B8475A" ${LINE}/>` +
    `<ellipse cx="28" cy="${f(16 + dy)}" rx="15.2" ry="4.2" fill="#F4A340"/>` +
    `<circle cx="23" cy="${f(16.4 + dy)}" r="1.4" fill="#6FC66F"/><circle cx="32" cy="${f(15.6 + dy)}" r="1.4" fill="#F7D046"/><circle cx="27.5" cy="${f(17.4 + dy)}" r="1.2" fill="#EF6F6C"/>` +
    `<path d="M35 ${f(17 + dy)} L44 4" stroke="#3B3350" stroke-width="4.4" stroke-linecap="round"/><path d="M35 ${f(17 + dy)} L44 4" stroke="#A9C2DE" stroke-width="2.6" stroke-linecap="round"/>`;
  // grytans framsida (täcker soppan under kanten) + öron + kant
  s += `<path d="M12 16 A16 4.6 0 0 0 44 16 L42.5 35 Q42 39 37 39 L19 39 Q14 39 13.5 35 Z" fill="#EF6F6C" ${LINE}/>` +
    `<path d="M8 21 Q8 18 12.2 18.6 M48 21 Q48 18 43.8 18.6" fill="none" stroke="#3B3350" stroke-width="2.4" stroke-linecap="round"/>` +
    `<path d="M17 25 Q17.4 33 20 35.5" fill="none" stroke="#F8A3A1" stroke-width="2.4" stroke-linecap="round"/>` +
    `<circle cx="34" cy="27" r="1.3" fill="#fff" opacity="0.8"/><circle cx="38" cy="31" r="1.3" fill="#fff" opacity="0.8"/><circle cx="26" cy="30" r="1.3" fill="#fff" opacity="0.8"/>`;
  return s;
};

// --- Tacotallrik: 4 tacos → 1 ------------------------------------------------
const taco = (x, y) =>
  `<path d="M${x - 6} ${y - 6} Q${x - 4} ${y - 9} ${x - 1.5} ${y - 7} Q${x} ${y - 9.6} ${x + 2} ${y - 7} Q${x + 4.5} ${y - 9.2} ${x + 6} ${y - 6} Z" fill="#6FC66F" ${THIN}/>` +
  `<circle cx="${x - 2.6}" cy="${y - 6.6}" r="1.3" fill="#EF6F6C"/><circle cx="${x + 2.4}" cy="${y - 6.8}" r="1.3" fill="#EF6F6C"/>` +
  `<path d="M${x - 5} ${y - 6.2} H${x + 5}" stroke="#8A5A3C" stroke-width="2" stroke-linecap="round"/>` +
  `<path d="M${x - 6.6} ${y - 6} A6.6 6.6 0 0 0 ${x + 6.6} ${y - 6} Z" fill="#F7C948" ${THIN}/>` +
  `<path d="M${x - 3.4} ${y - 3.4} Q${x - 2.4} ${y - 1} ${x} ${y - 0.6}" fill="none" stroke="#FDE9A8" stroke-width="1.5" stroke-linecap="round"/>`;
const TACOS = [[13, 33.5], [22.5, 33.8], [32.5, 33.8], [42, 33.5]];
const tacos = (kvar) => fat(28, 34, 23) + smulor(kvar, SMULOR_FAT) + bitar(TACOS, kvar, taco);

// --- Runda rätter i bitar (pizza, tårta) -------------------------------------
// En platt cylinder snett ovanifrån: toppen är en ellips, framsidan ett band,
// och de uppätna fjärdedelarna lämnar snittytor. Fjärdedel q täcker vinklarna
// 90q–90(q+1)° (0° = höger, 90° = närmast, skärmens y nedåt). Ätordning:
// fram-höger, fram-vänster, bak-höger – bak-vänster blir kvar.
const BAGE = { 4: [0, 360], 3: [90, 360], 2: [180, 360], 1: [180, 270] };
const KVAR_BITAR = { 4: [0, 1, 2, 3], 3: [1, 2, 3], 2: [2, 3], 1: [2] };

function rund({ cx, cy, rx, ry, h, kvar, topp, sida, snitt, lager = [], innerK = 0, inner, bit }) {
  const pt = (t, dy = 0, k = 1) => {
    const r = (t * Math.PI) / 180;
    return `${f(cx + rx * k * Math.cos(r))} ${f(cy + ry * k * Math.sin(r) + dy)}`;
  };
  const [a, b] = BAGE[kvar];
  const stor = (b - a > 180) ? 1 : 0;
  let s = "";
  // Framsidans band inom [a,b] ∩ [0,180].
  const t1 = Math.max(a, 0);
  const t2 = Math.min(b, 180);
  if (t2 > t1) {
    s += `<path d="M${pt(t1)} A${rx} ${ry} 0 0 1 ${pt(t2)} L${pt(t2, h)} A${rx} ${ry} 0 0 0 ${pt(t1, h)} Z" fill="${sida}" ${LINE}/>`;
  }
  // Snittytorna (bara de som vetter mot betraktaren; de längs djupled syns inte).
  if (kvar < 4) {
    const ytor = kvar === 2 ? [[180, 360]] : [[b % 360 === 0 ? 0 : a, null]];
    for (const [t, t3] of ytor) {
      // fran = vänstra änden, till = högra (lagerränderna dras in lika mycket i båda).
      let fran = t3 === null ? `${cx} ${cy}` : pt(t);
      let till = t3 === null ? pt(t) : pt(t3);
      if (Number(fran.split(" ")[0]) > Number(till.split(" ")[0])) [fran, till] = [till, fran];
      const ned = (p) => { const [x, y] = p.split(" ").map(Number); return `${x} ${f(y + h)}`; };
      s += `<path d="M${fran} L${till} L${ned(till)} L${ned(fran)} Z" fill="${snitt}" ${LINE}/>`;
      for (const [dy, farg] of lager) {
        const [x1, y1] = fran.split(" ").map(Number);
        const [x2, y2] = till.split(" ").map(Number);
        s += `<path d="M${f(x1 + 1.5)} ${f(y1 + dy)} L${f(x2 - 1.5)} ${f(y2 + dy)}" stroke="${farg}" stroke-width="2.2" stroke-linecap="round"/>`;
      }
    }
  }
  // Toppen.
  const sektor = (k, fill, stroke) => kvar === 4
    ? `<ellipse cx="${cx}" cy="${cy}" rx="${f(rx * k)}" ry="${f(ry * k)}" fill="${fill}" ${stroke}/>`
    : `<path d="M${cx} ${cy} L${pt(a, 0, k)} A${f(rx * k)} ${f(ry * k)} 0 ${stor} 1 ${pt(b, 0, k)} Z" fill="${fill}" ${stroke}/>`;
  s += sektor(1, topp, LINE);
  if (innerK) s += sektor(innerK, inner, `stroke="none"`);
  // Pynt per kvarvarande fjärdedel, bakifrån och fram.
  const kvarBitar = [...KVAR_BITAR[kvar]].sort((p, q) => Math.sin(((p + 0.5) * Math.PI) / 2) - Math.sin(((q + 0.5) * Math.PI) / 2));
  for (const q of kvarBitar) s += bit(q, (t, k) => pt(t, 0, k).split(" ").map(Number));
  return s;
}

// --- Pizza: fyra fjärdedelar på ett skärbräde --------------------------------
const pizza = (kvar) =>
  shadow(28, 39.5, 22) +
  `<path d="M46 31 L54 29" stroke="#3B3350" stroke-width="5.8" stroke-linecap="round"/><path d="M46 31 L54 29" stroke="#B0805A" stroke-width="3.6" stroke-linecap="round"/>` +
  `<ellipse cx="27" cy="33" rx="23" ry="7.2" fill="#B0805A" ${LINE}/>` +
  `<ellipse cx="27" cy="31.6" rx="23" ry="7.2" fill="#E0B98C" ${LINE}/>` +
  smulor(kvar, [[16, 35], [36, 35.5], [44, 32], [10, 32.5], [27, 37], [40, 34]]) +
  rund({
    cx: 27, cy: 28.5, rx: 19, ry: 6.6, h: 2.4, kvar, topp: "#E0A85E", sida: "#C98A4B", snitt: "#F7C948",
    innerK: 0.84, inner: "#F7C948",
    bit: (q, p) => {
      const m = 45 + 90 * q;
      const [x1, y1] = p(m - 18, 0.45);
      const [x2, y2] = p(m + 16, 0.68);
      const [x3, y3] = p(m - 8, 0.74);
      return `<ellipse cx="${x1}" cy="${y1}" rx="2.4" ry="1.5" fill="#D7354A" ${THIN}/>` +
        `<ellipse cx="${x2}" cy="${y2}" rx="2.4" ry="1.5" fill="#D7354A" ${THIN}/>` +
        `<path d="M${f(x3 - 1.6)} ${y3} Q${x3} ${f(y3 - 1.6)} ${f(x3 + 1.6)} ${y3} Q${x3} ${f(y3 + 1.2)} ${f(x3 - 1.6)} ${y3} Z" fill="#4FA05A"/>`;
    },
  });

// --- Tårta: tre lager, jordgubbar och ett ljus på fat på fot -----------------
const tarta = (kvar) =>
  shadow(28, 42.5, 12) +
  `<path d="M22 43 H34 L32 37.5 H24 Z" fill="${KANT}" ${THIN}/>` +
  `<ellipse cx="28" cy="37" rx="23" ry="4.6" fill="#fff" ${LINE}/>` +
  smulor(kvar, [[12, 37.5], [44, 37], [17, 39], [39, 39.2], [9, 36.4], [47, 36.2]]) +
  rund({
    cx: 28, cy: 18, rx: 17, ry: 6, h: 15, kvar, topp: "#FDBBD4", sida: "#FDEBF2", snitt: DEG,
    lager: [[4.6, "#fff"], [7.4, "#E8577A"], [10.6, "#fff"]],
    bit: (q, p) => {
      const m = 45 + 90 * q;
      const [x, y] = p(m, 0.58);
      if (q === 2) {
        return `<rect x="${f(x - 1.6)}" y="${f(y - 10)}" width="3.2" height="10" rx="1" fill="#7FC7E8" ${THIN}/>` +
          `<path d="M${x} ${f(y - 17)} Q${f(x + 3)} ${f(y - 13)} ${x} ${f(y - 11.5)} Q${f(x - 3)} ${f(y - 13)} ${x} ${f(y - 17)} Z" fill="#F7C948" ${THIN}/>`;
      }
      const g = (dx, dy) => `${f(x + dx)} ${f(y + dy)}`;
      return `<path d="M${g(-2.8, -2.6)} Q${g(0, -4.2)} ${g(2.8, -2.6)} Q${g(2, 1.8)} ${g(0, 2.2)} Q${g(-2, 1.8)} ${g(-2.8, -2.6)} Z" fill="#EF4E5A" ${THIN}/>` +
        `<path d="M${g(-1.8, -3)} L${g(0, -4.6)} L${g(1.8, -3)}" fill="none" stroke="#4FA05A" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`;
    },
  });

const RATTER = {
  "mat-kakor": kakor,
  "mat-bullar": bullar,
  "mat-glass": glass,
  "mat-frukt": frukt,
  "mat-mackor": mackor,
  "mat-pannkakor": pannkakor,
  "mat-soppa": soppa,
  "mat-tacos": tacos,
  "mat-pizza": pizza,
  "mat-tarta": tarta,
};

/** id → { viewBox, w, art (hel), steg: [3/4, 1/2, 1/4] } */
export const MAT_KONST = Object.fromEntries(Object.entries(RATTER).map(([id, rita]) =>
  [id, { viewBox: VB, w: W, art: rita(4), steg: [rita(3), rita(2), rita(1)] }]));

let klar = false;

/** Slå in dekormatens varor och konst i registren (idempotent). */
export function registreraMat() {
  if (klar) return;
  klar = true;
  registerShopItems(MAT_VAROR);
  registerItemArt(MAT_KONST);
}
