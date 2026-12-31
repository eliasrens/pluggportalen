// Hjältemanteln i 3D. Måtten kommer ur art-wearables-rygg.js, och kragen och vecken ur baksidan i bak-plagg.js.

import { LINJE, black, ritat } from "../delar.js";
import { mjuk, pa, streck } from "../nat.js";
import { urBild } from "../plaggbild.js";
import { fall, hogkant, nacken, ryggkarta, tyg } from "../ryggsaker.js";

const B = urBild("rygg", 52, 44), ROD = "#EF6F6C", ROD_MORK = "#D95550", GUL = "#F7C948", KANT = LINJE * 0.85;
const TOPP = B.y(11), NER = B.y(39.5), SVANS = 6; // den som har svans får en kortare mantel, så att svansen syns under den
const halv = (y) => 20 + 7 * mjuk(TOPP - 4, NER, y) - 6 * (1 - mjuk(TOPP + 4, TOPP + 8, y)); // smalast under kragen, som går runt sidorna

function cape(matt, sallskap) {
  const ner = Math.min(NER - (matt.svans ? SVANS : 0), matt.buk - 7), bak = fall(ryggkarta(matt, sallskap), { fran: TOPP - 2, till: NER + 3, halv, luft: 1.8 });
  /** Vecken: tyget går i vågor som blir djupare neråt, och nederkanten har samma bågar. */
  const vag = (x, y) => Math.cos(((x - 50) / halv(y)) * 2.5 * Math.PI) * mjuk(TOPP, NER, y);
  const djup = (x, y) => bak(x, y) + 0.8 + 0.8 * vag(x, y);
  const punkt = (u, v) => { const y = TOPP + (ner - TOPP) * v; return [50 + u * halv(y), y + 1.5 * v * Math.cos(u * 2.5 * Math.PI)]; };
  const led = (y) => { const v = mjuk(TOPP, ner - 6, y); return [["rygg", 1 - v], ["ryggN", v]]; };
  const veck = [[20, 15, 17, 26, 15.4, 36], [26, 16, 26, 26, 26, 37], [32, 15, 35, 26, 36.6, 36]].map((p) => [0, 1, 2].map((i) => [B.x(p[2 * i]), Math.min(ner - 2, B.y(p[2 * i + 1]))]));
  // Kragen är ett enda band: utanpå tyget, runt dess sidor och in till halsen på var sida. Där har den ett eget streck, för konturen
  // ligger inne i kroppen. I sängen är bara delen på ryggen kvar: bandet in till halsen blir ett trassel när det plattas till.
  const nacke = nacken(matt, 17, 0.6), mitt = Array.from({ length: 9 }, (_, i) => { const u = i / 4 - 1, x = 50 + u * 18.5; return [x, B.y(11.6) - 2.6 * u * u, -bak(x, B.y(11.6)) - 6 + 3 * u ** 4]; });
  const inat = (u, t) => mitt[u < 0 ? 0 : 8].map((v, k) => v + (nacke(u)[k] - v) * t + (k ? 0 : 5 * u * t * (1 - t)));
  const krage = [inat(-1, 1), inat(-1, 0.6), inat(-1, 0.25), ...mitt, inat(1, 0.25), inat(1, 0.6), inat(1, 1)], bredd = (t) => { const d = mjuk(0.6, 1, Math.abs(2 * t - 1)); return [4.6 - 2.8 * d, 1.5 - 0.6 * d]; };
  const fast = [krage[0], krage.at(-1)];
  return [
    tyg(led, punkt, djup, ROD, { kant: KANT }),
    ...veck.flatMap((p) => [ritat(led, pa(streck(p, 2.6 * B.s), (x, y) => djup(x, y) + 0.8, 0.9, -1), ROD_MORK), black(led, pa(streck(p, 2.2), (x, y) => -djup(x, y) + 0.8, 0.9))]),
    { ...hogkant("ryggF", krage, bredd, GUL, { kant: KANT, nv: 34 }), fram: -3, fast },
    ...[-1, 1].map((u) => ({ ...black("ryggF", hogkant("ryggF", [0.7, 0.85, 1, 1.12].map((t) => inat(u, t)), () => [3.5, 0.6], GUL, { nv: 10 }).nat), fast })),
    hogkant("ryggL", mitt, () => [4.6, 1.5], GUL, { kant: KANT, nv: 16 }),
  ];
}

export const recept = { plats: "rygg", sover: { bred: [1.52, 1.2] }, delar: cape };
