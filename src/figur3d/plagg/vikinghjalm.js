// Vikingahjälmen i 3D. Måtten kommer ur art-wearables-hatt.js.

import { TUNN, black, del } from "../delar.js";
import { STRECK, fotstreck, hattrecept, insida, kupa, vulst, framOchBak } from "../hattar.js";
import { kudde } from "../bildform.js";
import { agg, ror } from "../nat.js";
import { urBild } from "../plaggbild.js";

const B = urBild("hatt", 64, 44), R = 13.4, HORN = ["M12 34 Q5 20 10 6 Q19 12 18 24 L12 34", "M52 34 Q59 20 54 6 Q45 12 46 24 L52 34"];

function vikinghjalm() {
  const topp = B.y(10), nere = 18.5, profil = [0, 15, 30, 45, 60, 75, 90].map((g) => { const a = (g * Math.PI) / 180; return [R * Math.sin(a) ** 0.85, nere - (nere - topp) * Math.cos(a)]; });
  return [
    ...HORN.map((d, i) => del("huvud", kudde(B.d(d), [B.x(i ? 51.5 : 12.5), B.y(21)], { inn: 0.4, fram: 3, varv: 4 }), "#FFF3DC", { kant: STRECK })),
    kupa(profil, "#A8BAD1").del,
    ...framOchBak((s) => [black("huvud", ror(profil.map(([r, y]) => [50, y, s * r]), 0.8, { nu: 5, nv: 10 }))]),
    vulst(13.6, 17.9, [2.7, 1.7], "#8A6242"),
    ...[-45, 0, 45, 90, 135, 180, 225, 270].map((g) => { const a = ((g + 22.5) * Math.PI) / 180; return del("huvud", agg([50 + 15.4 * Math.sin(a), 17.9, 15.4 * Math.cos(a)], [1.4, 1.4, 1.4], 8, 5), "#F7C948", { kant: TUNN * 0.3 }); }),
    insida(14.4, 20.3, "#6B4A30"),
    fotstreck(14.2),
  ];
}

export const recept = hattrecept(vikinghjalm);
