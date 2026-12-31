// Spökmasken i 3D. Måtten kommer ur hw-art-kostymer.js. Ögonen syns genom hålen och blinkar som vanligt.

import { del } from "../delar.js";
import { skal } from "../ansikten.js";
import { bana, innanfor, oval, rutnat, utat } from "../nat.js";
import { malad, rund, urBild } from "../plaggbild.js";

const B = urBild("ansikte", 60, 26), KANT = 3 * B.s, HAL = 7.5 * B.s + KANT / 2;
/** Vänstra halvan, en aning förbi mitten så att halvorna går i varandra. */
const HALVA = "M31 1 L22 1 L12 1 Q4 1 4 6 L4 12 L4 18 Q8 24 12 19 Q16 24 21 19 Q25.5 24 30 19 L31 19.6 L31 10 L31 1";

/** En halva: en ring från hålet ut till maskens kant, lika tjock runt om. */
function halva(spegel, yta) {
  const kant = innanfor(bana(B.d(HALVA), 6), KANT / 2), [cx, cy] = [B.x(19), B.y(12)];
  kant.push(kant[0]);
  const nat = utat(rutnat(kant.length - 1, 8, (_u, v, i) => {
    const w = v * 2 * Math.PI, dx = kant[i][0] - cx, dy = kant[i][1] - cy, l = Math.hypot(dx, dy), inre = Math.min(HAL, l - 0.7) / l, t = inre + (1 - inre) * (0.5 - 0.5 * Math.cos(w));
    const x = cx + dx * t, y = cy + dy * t, X = spegel ? 100 - x : x;
    return [X, y, yta(X, y) + 0.8 * Math.sin(w)];
  }));
  return del("huvud", nat, "#F4F0FF", { kant: KANT, glod: 0.6 });
}

function spokmask(matt) {
  const yta = skal(matt, [B.y(3), B.y(20)], 0.9), fram = (x, y) => yta(x, y) + 0.8;
  return [
    halva(false, yta), halva(true, yta),
    ...malad("huvud", oval(B.x(30), B.y(9), 2 * B.s, 1.4 * B.s, 14), [B.x(30), B.y(9)], fram, "#B79BE0", { lyft: 0.3 }),
    ...[8, 52].flatMap((x) => rund("huvud", B.x(x), B.y(9), 1.6 * B.s, fram, "#F890B7", { lyft: 0.3 })),
  ];
}

export const recept = { plats: "ansikte", delar: spokmask };
