// Spökmasken i 3D. Måtten kommer ur hw-art-kostymer.js. Ögonen syns genom hålen och blinkar som vanligt.

import { black, del } from "../delar.js";
import { skal, vidOgonen } from "../ansikten.js";
import { bana, innanfor, oval } from "../bildform.js";
import { antal, rutnat, slinga, utat } from "../nat.js";
import { malad, rund, urBild } from "../plaggbild.js";

const B = urBild("ansikte", 60, 26), KANT = 3 * B.s, HAL = 7.5 * B.s;
/** Vänstra halvan, en bit förbi mitten så att halvorna går i varandra. */
const HALVA = "M35 1 L22 1 L12 1 Q4 1 4 6 L4 12 L4 18 Q8 24 12 19 Q16 24 21 19 Q25.5 24 30 19 L35 19 L35 10 L35 1";

/** Linjen med lika långt mellan punkterna. */
function jamnt(p, antalet) {
  const n = antal(antalet, 28), langd = [0];
  for (let i = 1; i < p.length; i++) langd.push(langd[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  return Array.from({ length: n + 1 }, (_, k) => {
    const s = (k / n) * langd.at(-1), i = Math.max(1, langd.findIndex((v) => v >= s - 1e-9)), t = (s - langd[i - 1]) / (langd[i] - langd[i - 1] || 1);
    return p[i].map((v, j) => p[i - 1][j] + (v - p[i - 1][j]) * t);
  });
}

/** En halva: en ring från hålet runt ögat ut till maskens kant. Strecket går bara runt utsidan, för ögat har sin egen ring. Grodan har inget öga i hålet, och tomtenissens sitter lägre än hålet. De får en egen ring på bildens plats. */
function halva(spegel, yta, matt) {
  const { y: oy, dx, r } = matt.ansikte.ogon;
  const kant = innanfor(bana(B.d(HALVA), 6), KANT / 2), eget = Math.abs(oy - B.y(12)) < 3, [cx, cy] = eget ? [50 - dx, oy] : [B.x(19), B.y(12)], hal = eget ? r + 1.5 : HAL;
  kant.push(kant[0]);
  const runt = eget ? kant : jamnt(kant, 44); // runt ett helt hål behöver ringen lika täta punkter
  const kanter = [], nat = rutnat(runt.length - 1, 8, (_u, v, i) => {
    const w = v * 2 * Math.PI, dx = runt[i][0] - cx, dy = runt[i][1] - cy, l = Math.hypot(dx, dy), inre = (eget ? Math.min(hal, l - 0.7) : hal) / l, ut = 0.5 - 0.5 * Math.cos(w), t = inre + (Math.max(1, inre + 0.5 / l) - inre) * ut; // hålet är alltid runt, och kanten viker undan för det
    const x = cx + dx * t, y = cy + dy * t, X = spegel ? 100 - x : x;
    kanter.push(ut < 0.6 || x > B.x(30.5) ? 0 : KANT);
    return [X, y, yta(X, y) + 0.8 * Math.sin(w)];
  });
  const ring = Array.from({ length: 33 }, (_, i) => { const a = (i / 32) * 2 * Math.PI, x = cx + hal * Math.cos(a), X = spegel ? 100 - x : x, y = cy + hal * Math.sin(a); return [X, y, yta(X, y) + 0.4]; });
  return [{ ...del("huvud", utat(nat), "#F4F0FF", { kant: KANT, glod: 0.6 }), kanter }, ...(eget ? [] : [black("huvud", slinga(ring, KANT / 2, 6))])];
}

function spokmask(matt) {
  const yta = skal(matt, [B.y(3), B.y(20)], vidOgonen(matt) ? 0.9 : 3), fram = (x, y) => yta(x, y) + 0.8;
  return [
    ...halva(false, yta, matt), ...halva(true, yta, matt),
    ...malad("huvud", oval(B.x(30), B.y(9), 2 * B.s, 1.4 * B.s, 14), [B.x(30), B.y(9)], fram, "#B79BE0", { lyft: 0.3 }),
    ...[8, 52].flatMap((x) => rund("huvud", B.x(x), B.y(9), 1.6 * B.s, fram, "#F890B7", { lyft: 0.3 })),
  ];
}

export const recept = { plats: "ansikte", delar: spokmask };
