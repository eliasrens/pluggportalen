// Amuletten i 3D. Måtten kommer ur art-wearables-hals.js: en slipad sten i ett läderband.

import { TUNN, black, del, ritat } from "../delar.js";
import { brost, krage, ner, smyckesstreck } from "../halsar.js";
import { bana, kudde, pa, ror, streck } from "../nat.js";
import { tat } from "../standard.js";
import { urBild } from "../plaggbild.js";

const B = urBild("hals", 44, 42);

function amulett(matt) {
  const dy = ner(matt), y = (v) => B.y(v) + dy, vid = krage(matt), fram = brost(matt, 62), z0 = fram(50, y(26)) + 1.6;
  const p = [-180, -140, -100, -66, -44].map((g) => vid((g * Math.PI) / 180, 0.5)), spets = [50, y(16.4), fram(50, y(16.4)) + 1.6], [x1, y1] = p.at(-1);
  const halva = [...p, ...[0.35, 0.7].map((t) => { const [x, v] = [x1 + (50 - x1) * t, y1 + (spets[1] - y1) * t]; return [x, v, fram(x, v) + 0.9]; }), spets];
  const slipad = `M50 ${y(15)} L${B.x(31)} ${y(24)} L50 ${y(37)} L${B.x(13)} ${y(24)} L50 ${y(15)}`;
  const sten = kudde(slipad, [50, y(24.6)], { z: z0, inn: 0.6, fram: 2.6, bak: 1.6, varv: 4 });
  const linje = (q, bredd, lyft) => pa(streck(q, bredd), sten.yta, lyft);
  return [
    ...[1, -1].map((d) => del("bal", ror(halva.map(([x, v, z]) => [50 + d * (x - 50), v, z]), 0.9, { nu: 7, nv: 22 }), "#8A6242", { kant: 1 })),
    del("bal", sten, "#58C6A9", { kant: 0 }), smyckesstreck(tat(bana(slipad), 4), z0),
    black("bal", linje([14, 18, 22, 26, 30].map((v) => [B.x(v), y(24)]), TUNN * 0.6, 0.3)), black("bal", linje([16, 20, 24, 30, 36].map((v) => [50, y(v)]), TUNN * 0.6, 0.3)),
    ritat("bal", linje(bana(`M${B.x(17)} ${y(21)} Q${B.x(18.6)} ${y(19)} ${B.x(20.4)} ${y(18.8)}`, 5), 1.2, 0.5), "#C9F0DC", { glod: 0.7 }),
  ];
}

export const recept = { plats: "hals", delar: amulett };
