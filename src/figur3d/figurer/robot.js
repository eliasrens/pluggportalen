// Roboten i 3D, och dess senare utseenden (ROBOT_EVOLUTION). Måtten kommer ur src/art-characters-robot.js, och ryggen
// ur robotBak (src/avatar-bak/bak-figurer.js). De senare stegen har ingen bild bakifrån: där är ryggen vald.
//
//   recept       steg 1, det som visas i dag
//   steg         { 2: Megarobot, kraft, vass, blixt }

import { ladHuvud, ladKropp, ladYta, lada, ladaUr, tagg } from "../kantigt.js";
import { skapaMatt } from "../fasten.js";
import { agg, bana, ror } from "../nat.js";
import { BLACK, HANDFRAM, LINJE, TUNN, arm, benen, black, del, kinder, ogon, ritat } from "../delar.js";
import { drag, flack, form, gommer, linje, over, par, prick, stickerPar, tat, uppstick } from "../standard.js";

const METALL = "#A9C2DE", MORK = "#7E97B8", GUL = "#F2A93B", ROD = "#EF6F6C", GRON = "#6FC66F", VIT = "#ffffff";

/** <rect> som path. */
const rekt = (x, y, b, h, r) =>
  `M${x + r} ${y} L${x + b - r} ${y} Q${x + b} ${y} ${x + b} ${y + r} L${x + b} ${y + h - r} Q${x + b} ${y + h} ${x + b - r} ${y + h} L${x + r} ${y + h} Q${x} ${y + h} ${x} ${y + h - r} L${x} ${y + r} Q${x} ${y} ${x + r} ${y}`;
const lock = (led, [x, y, b, h, r], yta, farg, val) => flack(led, rekt(x, y, b, h, r), [x + b / 2, y + h / 2], yta, farg, { steg: 5, ringar: 3, ...val });
/** <line> eller <path> i luften: ett runt streck. */
const trad = (led, punkter, bredd = LINJE, nv = 6) => black(led, ror(punkter, bredd / 2, { nu: 8, nv }));
const kula = (led, [x, y, z], r, farg) => del(led, agg([x, y, z], [r - 1.1, r - 1.1, r - 1.1], 14, 8), farg, { kant: TUNN });
const lampor = (y, r, yta, dx = 8) => [[-dx, GUL], [0, ROD], [dx, GRON]].map(([x, farg]) => prick("bal", 50 + x, y, r, yta, farg));

/**
 * En robot. huvud, kropp, fot, ora = <rect> i bilden (de två sista till höger), med halva djupet sist.
 * armar = { V, H } paths, hander = { V, H, r }.
 * Axeln (armarnas första punkt) ligger strax utanför lådans sida.
 */
function robot({ metall = METALL, mork = MORK, huvud, kropp, fot, ora, ogon: oga, mun, kind, armar, hander, armbredd, handkant = TUNN, vila, sticker, rygg, hals, platar, leder, ansikte, extra }) {
  const H = ladaUr(huvud.slice(0, 5), huvud[5]), K = ladaUr(kropp.slice(0, 5), kropp[5]);
  const F = ladaUr(fot.slice(0, 5), fot[5], 3), hy = ladYta(H), ky = ladYta(K), hylla = (y) => (x, v) => ky(x, v) + y;
  const V = [...hander.V, HANDFRAM], HO = [...hander.H, HANDFRAM], start = (d) => d.match(/M([\d.]+) ([\d.]+)/).slice(1).map(Number);
  const val = { tjock: armbredd / 2, nave: hander.r ? hander.r - handkant / 2 : 0, handfarg: mork, handkant };
  return {
    matt: skapaMatt({
      kropp: ladKropp(K), huvud: ladHuvud(H), ogon: oga, mun, vila: { upp: 115, sova: 12, ...vila },
      leder: { armV: { vid: [...start(armar.V), 0] }, armH: { vid: [...start(armar.H), 0] }, ...leder },
      hand: { V, H: HO, r: (hander.r || 5) - 1 },
      fot: { x: F.c[0] - 50, y: F.c[1], z: 3, r: F.halv, horn: Math.min(F.r, F.halv[1]) },
      hals: { nacke: K.c[1] - K.halv[1] + 3, fram: K.c[1] - K.halv[1] + 8, ...(platar ? forbiPlatar(ladKropp(K), platar) : {}), ...hals },
      // Hatten är lika stor som i bilden, men sitter uppe på det platta huvudet i stället för runt det. Den lutar bakåt så
      // att skärmen går fri från lådans kant fram.
      hatt: { kant: H.c[1] - H.halv[1] + 0.5, lut: 12, platt: true },
      sticker, rygg,
    }),
    delar: (matt) => [
      ...benen(matt.fot, mork, mork, { tjock: 3.4, form: (led, fx) => [
        del(led, lada({ ...F, c: [fx, F.c[1], F.c[2]] }), mork),
        ...(fot[6] ? [prick(led, fx < 50 ? 30 : 70, 107, 2.2, ladYta({ ...F, c: [fx, F.c[1], F.c[2]] }), fot[6])] : []),
      ] }),
      del("bal", lada(K), metall),
      black("bal", ror([[50, K.c[1] - K.halv[1] + 2, 0], [50, H.c[1] + H.halv[1] - 2, 0]], 7, { nu: 12, nv: 2 })), // halsen: strecket mellan huvud och kropp
      ...arm("armV", armar.V, hander.V, metall, 0, val), ...arm("armH", armar.H, hander.H, metall, 0, val),
      del("huvud", lada(H), metall),
      ...(ora ? par((d) => skruvora(d, ora, { ...H, mork })) : []),
      ...ansikte(hy), ...ogon(hy, oga), ...kinder(hy, ...kind),
      ...extra({ hy, ky, ovanpa: hylla(0.4), H, K, metall, mork }),
    ],
  };
}

/** Skruvörat och strecket där det sitter fast. */
function skruvora(d, [x, y, b, h], H) {
  const my = y + h / 2, ry = h / 2 - 1.1;
  return [
    del("huvud", agg([50 + d * (x + b / 2 - 50), my, 0], [b / 2 - 1.1, ry, 4.4], 14, 8), H.mork, { kant: TUNN }),
    black("huvud", agg([50 + d * H.halv[0], my, 0], [1.2, ry + 1.6, 6], 14, 6)),
  ];
}

/** Ryggen i steg 1: batterilucka med blixt, galler och skruvar i nacken. */
const baksida = ({ hy, ky, mork, H, K }, lucka = [40, 68, 20, 24, 4]) => {
  const [x, y, b, h, r] = lucka, mx = x + b / 2, my = y + h / 2, [hx, hh] = [H.halv[0] - 7.5, H.halv[1] - 6.2];
  // Spegelvänd mot robotBak: figurens x går åt andra hållet när man ser den bakifrån.
  const blixt = `M${mx - 2.5} ${my - 9} L${mx - 0.5} ${my - 1.5} L${mx - 5.5} ${my - 1.5} L${mx + 3} ${my + 9} L${mx + 0.5} ${my + 1} L${mx + 5.5} ${my + 1} L${mx - 2.5} ${my - 9}`;
  return [
    lock("bal", [x - 1.1, y - 1.1, b + 2.2, h + 2.2, r + 1.1], ky, BLACK, { sida: -1, glod: 2 }),
    lock("bal", [x + 1.1, y + 1.1, b - 2.2, h - 2.2, r - 1.1], ky, mork, { sida: -1, lyft: 0.8 }),
    flack("bal", blixt, [mx, my], ky, GUL, { sida: -1, lyft: 1.1 }),
    { ...linje(bana(blixt), (u, v) => ky(u, v) + 0.7, TUNN * 0.7, 18, -1), led: "bal" },
    ...(K.c[1] + K.halv[1] - 5 > y + h + 2 ? [flack("bal", rekt(mx - 7, K.c[1] + K.halv[1] - 6, 14, 2.6, 1.3), [mx, K.c[1] + K.halv[1] - 4.7], ky, mork, { sida: -1 })] : []),
    ...[-6, 0, 6].map((v) => linje([[40, 36 + v], [47, 36 + v], [53, 36 + v], [60, 36 + v]], hy, 2.6, 4, -1)),
    ...par((d) => [-1, 1].map((v) => flack("huvud", rekt(50 + d * hx - 1.5, H.c[1] + v * hh - 1.5, 3, 3, 1.5), [50 + d * hx, H.c[1] + v * hh], hy, mork, { sida: -1 }))),
  ];
};

export const recept = robot({
  huvud: [27, 15, 46, 42, 13, 17], kropp: [33, 60, 34, 44, 10, 12.5], fot: [53, 103, 16, 9, 4.5, 8.5], ora: [71, 30, 5, 12],
  ogon: { y: 34, dx: 9, r: 6 }, mun: 46, kind: [44, 16], vila: { armV: 26, armH: 55 },
  armar: { V: "M35 66 Q28 72 28 80", H: "M65 66 Q76 68 78 75" }, hander: { V: [28, 81], H: [79, 77], r: 5 }, armbredd: 7,
  sticker: [{ namn: "antenn", fot: [50, 15, 0], spets: [50, 1, 0], r: 3.5 }],
  ansikte: (yta) => [drag("M43 46 Q50 51 57 46", yta)],
  extra: (r) => [
    trad("huvud", [[50, 17, 0], [50, 12, 0], [50, 6, 0]]), kula("huvud", [50, 4.5, 0], 3.5, ROD),
    lock("bal", [40, 72, 20, 14, 4], r.ky, MORK), ...lampor(93, 2.6, r.ky),
    ...baksida(r),
  ],
});

const megarobot = robot({
  huvud: [24, 13, 52, 45, 14, 19], kropp: [29, 58, 42, 48, 11, 14], fot: [54, 102, 20, 11, 5.5, 9.5], ora: [74, 28, 6, 14],
  ogon: { y: 34, dx: 10, r: 6.5 }, mun: 47, kind: [45, 16], vila: { armV: 26, armH: 50 },
  armar: { V: "M32 64 Q23 72 23 82", H: "M68 64 Q78 68 80 77" }, hander: { V: [23, 83], H: [81, 79], r: 6 }, armbredd: 8.5,
  sticker: stickerPar("antenn", [60, 13], [62, 0.7], 3), hals: { nacke: 65.5, axel: [62, 119] }, platar: { ute: [25.5, 14.5], under: 63.5, lyft: -4 },
  leder: { armV: { vid: [29, 69, 0] }, armH: { vid: [71, 69, 0] } }, // en lyft arm går utanför boan
  ansikte: (yta) => [drag("M41 47 Q50 53 59 47", yta)],
  extra: (r) => [
    // lite rakare än i bilden, så att de ryms under en hatt
    ...uppstick(par((d) => [trad("huvud", [[50 + d * 9.6, 15, 0], [50 + d * 10.8, 9, 0], [50 + d * 11.8, 4, 0]]), kula("huvud", [50 + d * 12.1, 3.7, 0], 3, d < 0 ? ROD : GRON)]), { hattar: { ...gommer("hw-kattoron", "vikinghjalm", "djuroron"), krona: { ut: -3, upp: 8.8 }, "myst-stjarnkrona": { ut: -3, upp: 8.8 } } }),
    lock("bal", [37, 68, 26, 17, 5], r.ky, MORK),
    flack("bal", "M53 70 L45 78 L50 78 L47 83 L55 75 L50 75 L53 70", [50, 76.5], r.ky, GUL, { lyft: 0.9 }),
    ...lampor(97, 2.8, r.ky),
    ...axlar([61, 55, 14, 8, 4], 11, MORK),
    ...baksida(r, [38, 67, 24, 26, 4]),
  ],
});
/**
 * Vägarna runt halsen förbi axelplattorna, till krage (halsar.js): utanpå dem, och mellan dem in bakom plattans inre kant.
 * ute = [halva bredden, halva djupet], under = plattornas underkant, lyft = hur mycket högre plagget sitter vid sidorna och bak
 */
function forbiPlatar(kropp, { ute, under, lyft, mellan }) {
  const ring = ([bredd, djup], n) => (a) => { const s = Math.sin(a), c = Math.cos(a), R = (Math.abs(s / bredd) ** n + Math.abs(c / djup) ** n) ** (-1 / n); return [R * s, R * c]; };
  const utanfor = ring(ute, 8), inre = mellan && ring(mellan, 4);
  return {
    utanpa: { lyft, runt: (a, y) => { const p = kropp.runt(a, y), q = utanfor(a); return y > under || Math.hypot(...q) < Math.hypot(...p) ? p : q; } },
    ...(inre ? { mellan: { runt: inre } } : {}),
  };
}
/** Axelplattor: <rect> till höger i bilden. */
function axlar([x, y, b, h, r], djup, farg) {
  const l = ladaUr([x, y, b, h, r], djup, 0, TUNN);
  return par((d) => del("bal", lada({ ...l, c: [50 + d * (l.c[0] - 50), l.c[1], 0] }, 3), farg, { kant: TUNN }));
}

/** Det som är lika i alla tre grenarna i steg 3 (robot3Frame). */
const STOR = {
  huvud: [21, 10, 58, 47, 15, 21], kropp: [26, 57, 48, 48, 12, 15.5], ora: null, vila: { armV: 26, armH: 26, sova: 0, upp: 110 },
};
const storFot = (mork) => [54, 101, 24, 12, 6, 10, blanda(mork)];
/** Vitt till hälften ovanpå fotens färg, som i bilden. */
function blanda(farg) {
  return `#${[1, 3, 5].map((i) => Math.round((parseInt(farg.slice(i, i + 2), 16) + 255) / 2).toString(16).padStart(2, "0")).join("")}`;
}

const K = { metall: "#9FB6D6", mork: "#6E87A8" };
const kraftrobot = robot({
  ...STOR, ...K, fot: storFot(K.mork), ogon: { y: 33, dx: 11, r: 7 }, mun: 46, kind: [45, 18],
  armar: { V: "M28.5 64 Q18 72 17 84", H: "M71.5 64 Q82 72 83 84" }, hander: { V: [17, 86], H: [83, 86], r: 8 }, handkant: LINJE, armbredd: 10,
  sticker: [{ namn: "antenn", fot: [50, 10, 0], spets: [50, -1.4, 0], r: 3.2 }],
  rygg: { djup: 16.2 }, hals: { nacke: 65 }, platar: { ute: [29, 18.2], under: 63, lyft: -6, mellan: [13, 15.5] },
  leder: { armV: { vid: [26, 70, 0] }, armH: { vid: [74, 70, 0] } }, // en lyft arm går utanför det som ligger på plattorna
  ansikte: (yta) => [drag("M39 46 Q50 54 61 46", yta)],
  extra: (r) => [
    trad("huvud", [[50, 12, 0], [50, 7, 0], [50, 3, 0]]), kula("huvud", [50, 1.8, 0], 3.2, GUL),
    ...axlar([62, 53, 16, 9, 4.5], 17, K.mork),
    // kraftkärnan
    prick("bal", 50, 81, 11.1, r.ky, BLACK), prick("bal", 50, 81, 8.9, r.ovanpa, K.mork),
    ritat("bal", agg([50, 81, 16], [6, 6, 3], 16, 8), GUL, { glod: 0.8 }),
    ritat("bal", agg([48, 79, 18.3], [1.8, 1.8, 0.8], 10, 6), VIT, { glod: 1 }),
    ...baksida(r, [37, 67, 26, 26, 4]),
  ],
});

const T = { metall: "#8FA6C4", mork: "#5E7694" }, KLINGA = "#DDE6F2";
const taggrobot = robot({
  ...STOR, ...T, fot: storFot(T.mork), ogon: { y: 33, dx: 11, r: 6.5 }, mun: 48, kind: [38, 19],
  armar: { V: "M28.5 64 Q21.5 70 20 79", H: "M71.5 64 Q78.5 70 80 79" }, hander: { V: [20, 80], H: [80, 80], r: 0 }, armbredd: 8,
  sticker: [{ namn: "tagg", fot: [50, 12, 0], spets: [50, -1, 0], r: 5 }, ...stickerPar("tagg", [64.6, 13], [64.6, 2], 3.5)],
  ansikte: (yta) => [linje(tat([[38, 45], [42, 51], [46, 45], [50, 51], [54, 45], [58, 51], [62, 45]]), over(yta, 0.2), LINJE, 30)],
  extra: (r) => [
    ...[[35.4, 3, 3.5], [50, 0.5, 5], [64.6, 3, 3.5]].flatMap(([x, y, b]) => uppstick([del("huvud", tagg([x, 13.5, 0], [x, y, 0], b, 8), T.mork, { kant: TUNN })], { hattar: {
      ...gommer("keps", "krona", "myst-stjarnkrona", "vikinghjalm", ...(x === 50 ? ["partyhatt"] : ["hw-kattoron", "hw-monsterhorn", "jul-renhorn"])),
      ...(x === 50 ? { "hw-kattoron": {}, "hw-monsterhorn": {}, "jul-renhorn": {} } : {}), kockmossa: { ut: 2, upp: 2 }, "jul-luciakrona": { ut: 3, upp: 2 },
    } })),
    ...par((d) => form(d < 0 ? "armV" : "armH", `M${50 + d * 26} 74 L${50 + d * 45} 90 L${50 + d * 25} 90 L${50 + d * 26} 74`, [50 + d * 31, 85], KLINGA, { z: 1.6, fram: 2.2 })),
    ...par((d) => form("bal", `M${50 + d * 22} 58 L${50 + d * 32} 50 L${50 + d * 20} 51 L${50 + d * 22} 58`, [50 + d * 24.5, 53], T.mork, { z: 14, fram: 3, kant: TUNN })),
    lock("bal", [36, 70, 28, 16, 5], r.ky, T.mork),
    ...["M40 84 Q45 78 50 72", "M48 85 Q53 79 58 73"].map((d) => flackStreck(d, r.ky, KLINGA)),
    ...baksida(r, [37, 67, 26, 26, 4]),
  ],
});
/** Ett streck i färg på en yta, 3 brett. */
function flackStreck(d, yta, farg, led = "bal", bredd = 3) {
  return { ...linje(bana(d, 6), (x, y) => yta(x, y) - 0.4, bredd, 6), led, farg, glod: 0.5 };
}

const B = { metall: "#F7C948", mork: "#E08A3C" }, GNISTA = "#7FC7E8";
const blixtrobot = robot({
  ...STOR, ...B, fot: storFot(B.mork), ogon: { y: 33, dx: 11, r: 6.5 }, mun: 48, kind: [41, 19], vila: { armV: 18, armH: 18, sving: 0.5 },
  armar: { V: "M28.5 64 Q24 72 24.5 82", H: "M71.5 64 Q76 72 75.5 82" }, hander: { V: [25, 83], H: [75, 83], r: 5.6 }, armbredd: 8,
  sticker: [{ namn: "antenn", fot: [50, 10, 0], spets: [54, 0, 0], r: 1.5 }],
  rygg: { djup: 23.5, sjunk: 8, vingar: { x: 82, y: 75, z: -19 } }, // raketerna: armarna svänger halvt så långt för deras skull
  ansikte: (yta) => [
    flack("huvud", "M40 45 Q50 55 60 45 L50 45 L40 45", [50, 47.3], yta, "#7C4A57"),
    drag("M40 45 Q50 55 60 45", yta), drag("M40 45 Q50 45 60 45", yta),
  ],
  extra: (r) => [
    trad("huvud", [[50, 12, 0], [48.5, 8, 0], [46, 5, 0]]), trad("huvud", [[46, 5, 0], [50, 2.5, 0], [54, 0, 0]]),
    // raketer på ryggen, med lågor
    ...par((d) => {
      const x = 50 + d * 32;
      return [
        del("bal", ror([[x, 68, -19], [x, 75, -19], [x, 82, -19]], 4.5, { nu: 12, nv: 4 }), B.mork),
        del("bal", tagg([x, 88, -19], [x, 97.5, -19], 2.6, 8), ROD, { kant: TUNN }),
        del("bal", ror([[50 + d * 20, 75, -12], [50 + d * 28, 75, -19]], 2, { nu: 8, nv: 2 }), B.mork, { kant: TUNN }),
      ];
    }),
    flack("bal", "M56 66 L42 82 L50 82 L45 96 L60 78 L52 78 L56 66", [51, 80], r.ky, GNISTA),
    { ...linje(bana("M56 66 L42 82 L50 82 L45 96 L60 78 L52 78 L56 66"), r.ky, TUNN, 30), led: "bal" },
    ...par((d) => [[30, 24, 16], [37, 24, 18]].map(([y, a, b]) => flackStreck(`M${50 + d * a} ${y} Q${50 + d * 20} ${y} ${50 + d * b} ${y}`, r.hy, B.mork, "huvud"))),
    ...baksida(r, [37, 67, 26, 26, 4]),
  ],
});

export const steg = { 2: megarobot, kraft: kraftrobot, vass: taggrobot, blixt: blixtrobot };
