// Enhörningen i 3D. Måtten kommer ur unicornArt (src/art-characters-art.js).

import { bana, hogst, kulYta } from "../bildform.js";
import { klam, normaler, ror, slinga } from "../nat.js";
import { BLACK, TUNN, black, kinder, ogon, ritat } from "../delar.js";
import { HUVUD, SPETSORON, SVANS, form, gommer, huvud, leende, nosmatt, nosparti, orubbat, par, prick, spetsoron, stdHuvud, stdKropp, stdMatt, svansBana } from "../standard.js";

const VIT = "#ffffff", LJUS = "#FDEBF2", ROSA = "#F5C1CB", GULD = "#F7C948", MAN = ["#F890B7", "#B79BE0", "#7FC7E8"];
const NOS = nosmatt(46, 9, 6.2, 23), ansikte = hogst(huvud, kulYta(...NOS));

/** Manen: [banan, mitten, färgen]. */
const TOFSAR = [
  ["M30 18 Q24 26 28 36 Q34 30 36 22 L30 18", [30.5, 27], MAN[0]],
  ["M28 34 Q24 42 30 50 Q35 43 34 35 L28 34", [30, 42], MAN[1]],
  ["M32 48 Q30 56 37 60 Q40 53 37 47 L32 48", [35, 53], MAN[2]],
];
const TJOCK = 9, UTANFOR = 0.7;

/** En tofs med streck där den går in i huvudet. Tofsens egen kontur smalnar av där, annars blir den avbrutna hårstreck bredvid. */
function tofs([d, mitt, farg]) {
  const utanpa = (p) => (Math.hypot(...p.map((v, k) => (v - HUVUD[0][k]) / HUVUD[1][k])) - 1) * 20, inne = (p) => utanpa(p) < 0; // ungefär i mått
  const kant = bana(d, 5).map((p) => { const v = p.map((x, k) => x - mitt[k]), l = Math.hypot(...v); return v.map((x) => x * (1 + (UTANFOR - TUNN / 2) / l)); });
  const vid = ([x, y], b) => [mitt[0] + x * Math.sin(b), mitt[1] + y * Math.sin(b), (TJOCK + UTANFOR) * Math.cos(b)];
  // Från tofsens mitt, fram (0) och bak (π), ut mot kanten: där börjar huvudet.
  const mot = (v, fran) => { let ute = fran, dold = Math.PI / 2; for (let i = 0; i < 12; i++) { const m = (ute + dold) / 2; if (inne(vid(v, m))) dold = m; else ute = m; } return vid(v, ute); };
  const forst = kant.findIndex((v, i) => inne(vid(v, Math.PI / 2)) && !inne(vid(kant.at(i - 1), Math.PI / 2)));
  const inuti = [...kant.slice(forst), ...kant.slice(0, forst)].filter((v) => inne(vid(v, Math.PI / 2)));
  const ring = [...inuti.map((v) => mot(v, 0)), ...inuti.map((v) => mot(v, Math.PI)).reverse()];
  const del = form("huvud", d, mitt, farg, { fram: TJOCK, kant: TUNN }), n = normaler(del.nat);
  const kanter = del.nat.pos.map((p, i) => TUNN * klam(utanpa(p.map((v, k) => v + n[i][k] * TUNN)) / 4, 0.15));
  return [{ ...del, kanter }, black("huvud", slinga([...ring, ring[0]], 1.3, 4))];
}

export const recept = {
  matt: stdMatt({
    ansikte, mun: 49, svans: { ...SVANS, r: 6 },
    sticker: [...SPETSORON, { namn: "horn", fot: [50, 16, 2], spets: [50, -1, 2], r: 3.5 }],
  }),
  delar: (matt) => [
    ...stdKropp(matt, VIT, LJUS, { fotter: ROSA }),
    // regnbågssvansen har ingen kontur i bilden heller
    ritat("svans", ror(svansBana("M64 94 Q82 96 84 82"), 4.5, { nu: 10, nv: 14 }), MAN[0], { glod: 0.6 }),
    ritat("svans", ror(svansBana("M66 90 Q78 90 80 80"), 2.6, { nu: 8, nv: 14, platt: [1, 1.9] }), MAN[2], { glod: 0.6 }),
    ...spetsoron(VIT, ROSA),
    ...orubbat([form("huvud", "M50 -1 L46.5 16 L53.5 16 L50 -1", [50, 12], GULD, { z: 2, fram: 3 })], { hattar: gommer("partyhatt", "kockmossa", "hw-pumpahuvud") }),
    stdHuvud(VIT),
    // man i tre färger längs ena sidan
    ...TOFSAR.flatMap(tofs),
    nosparti(NOS, LJUS), ...par((d) => prick("huvud", 50 + d * 3, 45, 1.3, ansikte, BLACK)), leende(ansikte, 49, 5),
    ...ogon(huvud), ...kinder(huvud, 44),
  ],
};
