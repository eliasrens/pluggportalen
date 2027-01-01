// Hjältemanteln i 3D. Måtten kommer ur art-wearables-rygg.js, och kragen och vecken ur baksidan i bak-plagg.js.

import { LINJE, black, ritat } from "../delar.js";
import { pa, streck } from "../bildform.js";
import { kurva, mjuk } from "../nat.js";
import { urBild } from "../plaggbild.js";
import { fall, hogkant, nacken, ryggkarta, tyg } from "../ryggsaker.js";

const B = urBild("rygg", 52, 44), ROD = "#EF6F6C", ROD_MORK = "#D95550", GUL = "#F7C948", KANT = LINJE * 0.85;
const TOPP = B.y(11), NER = B.y(39.5), SVANS = 6; // den som har svans får en kortare mantel, så att svansen syns under den
const bred = (y) => 21 + 6 * mjuk(TOPP - 4, NER, y), smal = (y) => 20 + 7 * mjuk(TOPP - 4, NER, y) - 6 * (1 - mjuk(TOPP + 4, TOPP + 8, y)); // smalast under en krage som går runt sidorna

function cape(matt, sallskap) {
  // På den som har svans når den kortare manteln inte ut nedanför armarna. Där är tyget brett ända upp, så att det syns på båda
  // sidor om halsen, och kragen går över tygets kant och intill huvudet i stället för runt sidorna.
  const over = Boolean(matt.svans), halv = over ? bred : smal;
  const ner = Math.min(NER - (matt.svans ? SVANS : 0), matt.buk - 7), bak = fall(ryggkarta(matt, sallskap), { fran: TOPP - 2, till: NER + 3, halv, luft: 1.8 });
  /** Vecken: tyget går i vågor som blir djupare neråt, och nederkanten har samma bågar. */
  const vag = (x, y) => Math.cos(((x - 50) / halv(y)) * 2.5 * Math.PI) * mjuk(TOPP, NER, y);
  const djup = (x, y) => bak(x, y) + 0.8 + 0.8 * vag(x, y);
  const punkt = (u, v) => { const y = TOPP + (ner - TOPP) * v; return [50 + u * halv(y), y + (over ? 3.4 * u ** 8 * (1 - v) ** 5 : 0) + 1.5 * v * Math.cos(u * 2.5 * Math.PI)]; };
  const led = (y) => { const v = mjuk(TOPP, ner - 6, y); return [["rygg", 1 - v], ["ryggN", v]]; };
  const veck = [[20, 15, 17, 26, 15.4, 36], [26, 16, 26, 26, 26, 37], [32, 15, 35, 26, 36.6, 36]].map((p) => [0, 1, 2].map((i) => [B.x(p[2 * i]), Math.min(ner - 2, B.y(p[2 * i + 1]))]));
  // Kragen är ett enda band: utanpå tyget, runt eller över kanten och in till halsen på var sida. Där har den ett eget streck, för konturen
  // ligger inne i kroppen. I sängen är bara delen på ryggen kvar: bandet in till halsen blir ett trassel när det plattas till.
  const nacke = nacken(matt, 17, 0.4), mitt = Array.from({ length: 9 }, (_, i) => { const u = i / 4 - 1, x = 50 + u * 18.5; return [x, B.y(11.6) - 2.6 * u * u, -bak(x, B.y(11.6)) - 6 + 3 * u ** 4]; });
  const inat = (u, t) => mitt[u < 0 ? 0 : 8].map((v, k) => v + (nacke(u)[k] - v) * t + (k ? 0 : 5 * u * t * (1 - t)));
  const slut = (u) => (over ? nacke(0.6 * u) : nacke(u)), upp = (u) => [[50 + 16.5 * u, TOPP - 4.5, -bak(50 + 16.5 * u, TOPP) + 1.5], [50 + 11 * u, TOPP - 0.6, -13]]; // ovanför tyget och in under huvudet
  const arm = (u) => (over ? upp(u) : [inat(u, 0.25), inat(u, 0.6)]), smalna = over ? [0.55, 0.74] : [0.6, 1];
  const krage = [slut(-1), ...arm(-1).reverse(), ...mitt, ...arm(1), slut(1)], bredd = (t) => { const d = mjuk(...smalna, Math.abs(2 * t - 1)); return [4.6 - (over ? 3.2 : 2.8) * d, 1.5 - 0.6 * d]; };
  const fast = [krage[0], krage.at(-1)], strecket = (u) => {
    if (!over) return [0.7, 0.85, 1, 1.12].map((t) => inat(u, t));
    const p = [0.07, 0.035, 0].map((t) => kurva(krage, u < 0 ? t : 1 - t)); return [...p, p[2].map((v, k) => v + (v - p[1][k]) * 0.6)];
  };
  return [
    tyg(led, punkt, djup, ROD, { kant: KANT }),
    ...veck.flatMap((p) => [ritat(led, pa(streck(p, 2.6 * B.s), (x, y) => djup(x, y) + 0.8, 0.9, -1), ROD_MORK), black(led, pa(streck(p, 2.2), (x, y) => -djup(x, y) + 0.8, 0.9))]),
    { ...hogkant("ryggF", krage, bredd, GUL, { kant: KANT, nv: 34 }), fram: -3, fast },
    ...[-1, 1].map((u) => ({ ...black("ryggF", hogkant("ryggF", strecket(u), () => [over ? 3 : 3.5, over ? 1.1 : 0.6], GUL, { nv: 10 }).nat), fast })),
    hogkant("ryggL", over ? mitt.map(([x, y]) => [50 + (x - 50) * 1.18, y, -bak(x, y) - 1]) : mitt, () => [4.6, over ? 3.5 : 1.5], GUL, { kant: KANT, nv: 16 }),
  ];
}

export const recept = { plats: "rygg", utanpa: 1, sover: { bred: ({ svans }) => [svans ? 1.34 : 1.52, 1.2] }, delar: cape };
