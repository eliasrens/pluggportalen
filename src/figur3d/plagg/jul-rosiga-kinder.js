// De rosiga kinderna i 3D. Måtten kommer ur jul-art-kostymer.js. De är lite genomskinliga, som i bilden, med en snöflinga och glitter.

import { glas, ritat } from "../delar.js";
import { fyll, langsYtan, oval, pa, streck } from "../bildform.js";
import { urBild } from "../plaggbild.js";

const B = urBild("ansikte", 60, 26), VIT = "#ffffff";
const glitter = (x, y, r) => Array.from({ length: 9 }, (_, i) => { const a = (i * Math.PI) / 4, k = (i % 2 ? 0.34 : 1) * r * B.s; return [x + k * Math.sin(a), B.y(y) - k * Math.cos(a)]; });

function rosigaKinder({ huvud }) {
  // Lite längre in än i bilden på ett smalt huvud, annars hänger de utanför snett framifrån. Kinden är rund: formerna följer ytan ut åt sidan, så att de behåller sin bredd.
  const lagg = (nat, x, lyft) => pa(langsYtan(nat, huvud.yta, x), huvud.yta, lyft), y = B.y(21), ut = Math.min(23 * B.s, 0.86 * huvud.bredd(y)), [V, H] = [50 - ut, 50 + ut];
  return [
    ...[V, H].map((x) => glas("huvud", lagg(fyll(oval(x, y, 5.6 * B.s, 3.6 * B.s, 20), [x, y], 4), x, 1.2), "#F890B7", 0.85, { glod: 0.7 })),
    ...[0, 60, 120].map((v) => { const c = 3.4 * B.s * Math.cos((v * Math.PI) / 180), s = 3.4 * B.s * Math.sin((v * Math.PI) / 180); return ritat("huvud", lagg(streck([-1, -0.5, 0, 0.5, 1].map((k) => [H + k * c, B.y(20.5) + k * s]), 1.5 * B.s), H, 1.6), VIT, { glod: 0.8 }); }),
    ritat("huvud", lagg(fyll(oval(H, B.y(20.5), B.s, B.s, 8), [H, B.y(20.5)], 1), H, 1.9), "#BFE3F2", { glod: 0.7 }),
    ...[[-3, 16.5, 1.6], [3, 24.5, 1.2]].map(([x, h, r]) => ritat("huvud", lagg(fyll(glitter(V + x * B.s, h, r), [V + x * B.s, B.y(h)], 1), V, 1.7), VIT, { glod: 0.9 })),
  ];
}

export const recept = { plats: "ansikte", delar: rosigaKinder };
