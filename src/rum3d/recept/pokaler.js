// Recept i 3D: pokalerna. Så skrivs ett recept: delar.js. Förlagorna är hr-pokal-art.js och schack-pokal-art.js.
//
//   pokalRecept(nyckel)      nyckel = "hrpokal-<kartpaket>" eller "hrpokal-schack-<pokal>". Samma svar tills något ändras
//   kannPokaler(lista)       listan från laddaHusPokaler: bara den vet vad lärarens egna kartor ("e-…") visar
//
// Kartpokalerna skiljer sig åt som i 2D: globens motiv, markören (nål eller område) och rosettens färg.
// Skylten med kartans namn hör inte till receptet.

import { bandFarg, motivFor } from "../../hitta-ratt/hr-pokal-art.js";
import { packIdFranNyckel } from "../../hitta-ratt/hr-pokal.js";
import { cyl, kula, lada, BLA, GUL, INK, LILA, ROD, TRA } from "./delar.js";
import { bojtRor, medKant, ror, stjarna } from "./former-hem.js";
import { TUNN, pa, prick } from "./former-sasong.js";

const VIT = "#ffffff", GULM = "#e0a82e", GULL = "#ffe7a0", TRAM = "#8a6242", KRAM = "#fff3dc";
const LAND = "#6fc66f", LANDM = "#4fa65a", HAVM = "#5aa9cf";

const JORD = { mitt: [0, 0.378, 0], r: [0.14, 0.14, 0.14] };
const ENHET = 0.14 / 26; // 2D ritar motiven på en glob med radien 26 och mitten i (50, 50)
/** En punkt i 2D-bilden → riktningen på globen. */
const riktning = (x, y) => {
  const h = Math.asin((50 - y) / 26.05);
  return [Math.asin(Math.max(-1, Math.min(1, (x - 50) / 26.05 / Math.cos(h)))), h];
};

/** Landen som runda fläckar: [x, y, radie, mörkt?] i 2D-bildens mått. */
const MOTIV = {
  sverige: [[56, 31, 4.5], [55.5, 38, 5], [54, 45, 5], [53, 52, 5], [51.5, 58, 5], [49, 64, 4.5], [47.5, 69, 3], [46, 33, 2.6, 1], [43, 39, 2.8, 1], [40.8, 46, 2.4, 1], [64, 43.5, 2.2]],
  europa: [[33.5, 44, 5], [40, 42, 7.5], [47, 42, 7], [55, 38, 7.5], [63, 38, 7], [67, 42, 5], [60, 50, 4], [60.5, 56, 2.8], [53.5, 56, 2.4], [56, 62, 2.4], [47.5, 28, 2.8, 1]],
  varlden: [[34, 38, 6], [39, 38, 4.5], [34, 46, 4.8], [35.5, 54, 4], [36, 60, 2.2], [57, 36, 5.5], [64, 37, 6.5], [68, 43, 4.5], [56.5, 45, 4.8], [57.5, 54, 4], [57.5, 62, 3]],
  platser: [[35, 40, 6.5], [42, 40, 6], [35.5, 49, 5.5], [36, 57, 3.8], [60, 39, 6], [67, 43, 5.5], [59.5, 48, 5.5], [57, 56, 4], [56, 62, 2.6]],
};
const MARKOR = { point: { sverige: [53, 42], europa: [48, 40] }, area: { sverige: [52, 50], europa: [42, 44] } };

const land = (motiv, varv) => MOTIV[motiv].flatMap(([x, y, r, mork]) => {
  const [a, h] = riktning(x, y);
  return prick(JORD, a + varv, h, r * ENHET, mork ? LANDM : LAND, { kant: 0.008, sidor: 10, tjock: 0.012 });
});

/** En kartnål med spetsen på platsen, eller en ljus ring runt ett område. */
function markor(typ, motiv) {
  if (typ === "area") {
    const [a, h] = riktning(...(MARKOR.area[motiv] ?? [62, 42])), r = 6.5 * ENHET;
    return [...prick(JORD, a, h, r, "#f3e6a0", { kant: 0, ut: 0.009, sidor: 18 }), ...Array.from({ length: 9 }, (_, i) => {
      const v = (i * 2 * Math.PI) / 9;
      return prick(JORD, a + (Math.sin(v) * r) / (0.14 * Math.cos(h)), h + (Math.cos(v) * r) / 0.14, 0.0085, INK, { ut: 0.012, sidor: 8 });
    }).flat()];
  }
  const [x, y] = MARKOR.point[motiv] ?? [40, 40], spets = pa(JORD, ...riktning(x, y + 12), 0.004).pos, topp = pa(JORD, ...riktning(x, y - 3), 0.026).pos;
  const ut = (d) => pa(JORD, ...riktning(x, y - 3), 0.026 + d).pos;
  return [
    ror(spets, topp, [0.034, 0.004], ROD, { sidor: 12, kant: 0.01 }),
    kula(0.037, ROD, topp, { kant: 0.01 }),
    kula(0.016, VIT, ut(0.029), { kant: 0 }),
  ];
}

const torn = () => {
  const [x, y, z] = pa(JORD, ...riktning(63.5, 46), 0.006).pos;
  return [cyl([0.004, 0.017, 0.085], KRAM, [x, y + 0.01, z], { sidor: 10, kant: 0.009 })];
};

/** Sockeln, skylten och foten är lika på alla. */
const sockel = [
  lada([0.24, 0.09, 0.2], TRAM, [0, 0.047, 0], { runda: 0.018, kant: TUNN }),
  lada([0.2, 0.04, 0.165], TRA, [0, 0.112, 0], { runda: 0.014, kant: TUNN }),
  ...medKant(lada([0.126, 0.042, 0.012], GUL, [0, 0.047, 0.101], { runda: 0 }), 0.007),
  ...[[0.09, 0.008], [0.065, -0.007]].map(([b, dy]) => lada([b, 0.006, 0.006], GULM, [0, 0.047 + dy, 0.108], { runda: 0, kant: 0 })),
  cyl([0.027, 0.056, 0.04], GULM, [0, 0.152, 0], { sidor: 14, kant: 0.012 }),
  cyl([0.018, 0.018, 0.09], GUL, [0, 0.2, 0], { sidor: 10, kant: 0.012 }),
];
const rosett = (farg) => [1, -1].flatMap((s) => [
  ...[-1, 1].map((d) => ror([d * 0.036, 0.132, s * 0.062], [d * 0.006, 0.188, s * 0.028], [0.01, 0.019], farg, { sidor: 8, andar: true, kant: 0.009 })),
  kula(0.019, farg, [0, 0.192, s * 0.024], { kant: 0.009 }),
]);

function kartpokal(motiv, typ, farg) {
  return {
    yta: [0.5, 0.5], hojd: 0.6, sort: "smasak",
    delar: [
      ...sockel, ...rosett(farg),
      kula(0.14, BLA, JORD.mitt, { kant: TUNN }),
      ...(motiv === "varlden" ? [-1, 1].flatMap((s) => bojtRor([1.1, 0.6, 0.2, -0.2, -0.6, -1.1].map((h) => pa(JORD, s * 0.33, h, 0).pos), 0.004, HAVM, { sidor: 5, kant: 0 })) : []),
      ...land(motiv, 0), ...land(motiv, Math.PI),
      ...(motiv === "platser" ? torn() : []),
      ...markor(typ, motiv),
      // Bågen runt globen, med knopparna och stjärnan.
      ...bojtRor(Array.from({ length: 11 }, (_, i) => [Math.sin((i * Math.PI) / 10) * 0.168, 0.378 + Math.cos((i * Math.PI) / 10) * 0.168, 0]), 0.012, GUL, { sidor: 8, kant: 0.01 }),
      ...[1, -1].map((s) => cyl([0.015, 0.015, 0.03], GULM, [0, 0.378 + s * 0.15, 0], { sidor: 10, kant: 0.008 })),
      ...stjarna(0.043, GUL, [0, 0.572, 0], { tjock: 0.022, kant: 0.01, fri: true }),
    ],
  };
}

/** Schackpokalen: bägaren med den svarta damen. 2D har samma bild till alla schackpokaler. */
const SCHACK = {
  yta: [0.5, 0.5], hojd: 0.6, sort: "smasak",
  delar: [
    ...sockel, ...rosett(LILA),
    cyl([0.075, 0.03, 0.05], GUL, [0, 0.245, 0], { sidor: 20, kant: 0.014 }),
    cyl([0.12, 0.075, 0.11], GUL, [0, 0.322, 0], { sidor: 20, kant: 0.014 }),
    cyl([0.127, 0.127, 0.03], GULM, [0, 0.385, 0], { sidor: 20, kant: 0.013 }),
    cyl([0.108, 0.108, 0.01], "#c48f22", [0, 0.398, 0], { sidor: 20, kant: 0 }),
    ...[-1, 1].flatMap((s) => bojtRor([[0.11, 0.375], [0.155, 0.37], [0.172, 0.335], [0.155, 0.29], [0.088, 0.272]].map(([x, y]) => [s * x, y, 0]), 0.011, GUL, { sidor: 8, kant: 0.01 })),
    // Rutorna på bägaren, fram och bak.
    ...[1, -1].flatMap((s) => [
      ...[[0.054, INK, 0.1], [0.044, GULL, 0.104]].map(([b, farg, z]) => lada([b, b, 0.03], farg, [0, 0.322, s * z], { runda: 0, kant: 0 })),
      ...[-1, 1].map((d) => lada([0.021, 0.021, 0.03], INK, [d * 0.0105, 0.322 - d * 0.0105, s * 0.107], { runda: 0, kant: 0 })),
    ]),
    // Damen.
    cyl([0.03, 0.055, 0.075], "#46557a", [0, 0.432, 0], { sidor: 14, kant: 0.013 }),
    cyl([0.044, 0.034, 0.022], "#6a7aa3", [0, 0.474, 0], { sidor: 14, kant: 0.01 }),
    kula(0.034, "#46557a", [0, 0.512, 0], { kant: 0.011 }),
    cyl([0.04, 0.03, 0.024], GUL, [0, 0.555, 0], { sidor: 12, kant: 0.009 }),
    ...Array.from({ length: 5 }, (_, i) => (i * 2 * Math.PI) / 5).flatMap((v) => [
      cyl([0.002, 0.014, 0.036], GUL, [Math.sin(v) * 0.032, 0.584, Math.cos(v) * 0.034], { sidor: 6, kant: 0.006 }),
      cyl([0.008, 0.008, 0.014], GULL, [Math.sin(v) * 0.032, 0.606, Math.cos(v) * 0.036], { sidor: 8, kant: 0.005 }),
    ]),
  ],
};

const kanda = new Map(); // kartpaket → { typ, scope }
const byggda = new Map(); // utseende → recept

export function kannPokaler(lista) {
  for (const { packId, typ, scope } of lista) kanda.set(packId, { typ, scope });
}

/** Innan listan har laddats: våra egna kartor med länder, landskap och län är områden, resten är nålar. */
const gissaTyp = (id) => (/^(sverige|europa|varlden)-(lander|landskap|lan)(-|$)/.test(id) ? "area" : "point");

export function pokalRecept(nyckel) {
  const packId = packIdFranNyckel(nyckel);
  if (/^schack(-|$)/.test(packId)) return SCHACK;
  const { typ = gissaTyp(packId), scope } = kanda.get(packId) ?? {};
  const motiv = motivFor(packId, scope), farg = bandFarg(packId).toLowerCase(), utseende = [motiv, typ, farg].join();
  if (!byggda.has(utseende)) byggda.set(utseende, kartpokal(motiv, typ, farg));
  return byggda.get(utseende);
}

export const POKALER = { hrpokal: pokalRecept("hrpokal-"), "hrpokal-schack": SCHACK };
