// Mumiebandaget i 3D. Måtten kommer ur hw-art-kostymer.js: ett varv över pannan, ett över nosen och en bit emellan. Varven
// går runt hela huvudet.

import { del, ritat } from "../delar.js";
import { bandet, omkrets, tatt } from "../ansikten.js";
import { pa, streck } from "../bildform.js";
import { ror, rutnat, utat } from "../nat.js";
import { urBild } from "../plaggbild.js";

const B = urBild("ansikte", 60, 26), KANT = 3 * B.s, KRAM = "#FFF3DC", HALV = [2.5 * B.s - KANT / 2, 0.7];

function mumiebandage(matt) {
  const uppe = omkrets(matt, [B.y(0), B.y(10)]), nere = tatt(matt, [B.y(17), B.y(28)]);
  const yu = (s) => B.y(3.5 + 2 * s * s), yn = (s) => B.y(23.5 - 2 * s * s), ovan = (kring) => (x) => kring.z(x) + 2 * HALV[1];
  const t = (y) => Math.min(1, Math.max(0, (y - B.y(4)) / (B.y(21) - B.y(4)))), mitt = omkrets(matt, [B.y(6), B.y(19)]);
  // remsan mitt på går rakt mellan varven, framför ögonen och över nosen
  const z = (y) => Math.max(mitt.z(50), uppe.z(50) + (nere.z(50) - uppe.z(50)) * t(y) ** 3) + 0.4, bred = 4.3 * B.s - KANT / 2;
  const remsa = utat(rutnat(10, 10, (u, v) => { const y = B.y(3 + 19 * v), k = v === 0 || v === 1 ? 0 : 1; return [50 + bred * k * Math.sin(u * 2 * Math.PI), y, z(y) + 0.8 * k * Math.cos(u * 2 * Math.PI)]; }));
  const slut = nere.vid(76, 1);
  return [
    del("huvud", remsa, "#F2E6CC", { kant: KANT, glod: 0.4 }),
    ...bandet(uppe, yu, HALV, KRAM, KANT, { slut: matt.ansikte.bandslut, val: { glod: 0.5 } }), ...bandet(nere, yn, HALV, KRAM, KANT, { slut: matt.ansikte.bandslut, val: { glod: 0.5 } }),
    // vecken i tyget
    ...[["uppe", 10, 4.5, 13, 5.5], ["uppe", 44, 4.6, 47, 3.8], ["nere", 12, 22.8, 15, 21.8], ["nere", 45, 21.8, 48, 22.8]].map(([vilken, x0, y0, x1, y1]) =>
      ritat("huvud", pa(streck([[B.x(x0), B.y(y0)], [B.x(x1), B.y(y1)]], 1.4 * B.s), ovan(vilken === "uppe" ? uppe : nere), 0.35), "#D9C9A8", { glod: 0.5 })),
    ...[10, 15].map((y) => ritat("huvud", pa(streck([[B.x(27), B.y(y)], [B.x(33), B.y(y + 2)]], 1.4 * B.s), (_x, y) => z(y) + 0.8, 0.35), "#D9C9A8", { glod: 0.5 })),
    // den lösa änden till höger
    ritat("huvud", ror([[50 + slut[0], B.y(21), slut[1]], [50 + slut[0] + 1, B.y(23.6), slut[1]], [50 + slut[0] + 0.2, B.y(26.4), slut[1]]], 1.5 * B.s, { nu: 6, nv: 5 }), KRAM, { glod: 0.5 }),
  ];
}

export const recept = { plats: "ansikte", delar: mumiebandage };
