// ============================================================================
// Rummet i 3D (#1043): hur nära möblerna är det figuren bär i höger hand, till figurens satIntill. Ren geometri.
//
//   intill(p, riktning, lador) → { sida, fram }   0–1: så nära är en möbel vid sidan av och framför saken
//       p = figurens plats      lador = möblerna ur lasSaker (rum-nara.js)
//
// Talen ändras jämnt med platsen och riktningen, så armen hoppar aldrig. Var figuren går och står ändras inte.
// ============================================================================

import { arDjur } from "./rum-ledigt.js";

const SAKEN = 0.4; // meter: så långt ut åt handens sida den bärs
const LAGST = 0.4; // det som är lägre än så går saken över

const mjuk = (a, b, v) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); };

export function intill(p, riktning, lador) {
  const [c, s] = [Math.cos(riktning), Math.sin(riktning)];
  /** Så långt in i närmaste möbel punkten är, `ut` åt figurens hand och `fram` från dess mitt. Minus = utanför. */
  const djup = (ut, fram) => {
    const x = p.x + fram * c + ut * s, z = p.z + fram * s - ut * c;
    return Math.max(-1, ...lador.filter((l) => !arDjur(l.nyckel) && l.y1 > LAGST).map((l) => Math.min(x - l.x0, l.x1 - x, z - l.z0, l.z1 - z)));
  };
  const sida = mjuk(-0.15, 0.1, djup(SAKEN, -0.05));
  return { sida, fram: (1 - sida) * mjuk(-0.1, 0.1, Math.min(djup(SAKEN, 0.3), djup(0.05, 0.3))) };
}
