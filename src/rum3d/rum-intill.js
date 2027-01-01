// ============================================================================
// Rummet i 3D (#1043): hur nära möblerna är det figuren bär i höger hand, till figurens satIntill. Ren geometri.
//
//   intill(p, riktning, lador) → { sida, fram }   0–1: så nära är en möbel vid sidan av och framför saken
//       p = figurens plats      lador = möblerna ur lasSaker (rum-nara.js)
//
// En lucka på högst en halvmeter mellan två möbler räknas som fylld, så att armen inte svänger ut och in längs en rad.
// Talen ändras jämnt med platsen och riktningen, så armen hoppar aldrig. Var figuren går och står ändras inte.
// ============================================================================

import { arDjur } from "./rum-ledigt.js";

const SAKEN = 0.4; // meter: så långt ut åt handens sida den bärs
const LAGST = 0.4; // det som är lägre än så går saken över
const UTE = -0.15, INNE = 0.1; // så långt in i möbeln är saken när armen börjar dras in, och när den är helt inne
const LUCKA = 0.71; // en halvmeter mellan två möbler, och en decimeter in i var och en: så stor lucka räknas som fylld

const mjuk = (a, b, v) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); };

export function intill(p, riktning, lador) {
  const [c, s] = [Math.cos(riktning), Math.sin(riktning)], mobler = lador.filter((l) => !arDjur(l.nyckel) && l.y1 > LAGST);
  /** En punkt `ut` åt figurens hand och `fram` från dess mitt. */
  const punkt = (ut, fram) => [p.x + fram * c + ut * s, p.z + fram * s - ut * c];
  /** Så långt in i närmaste möbel den är. Minus = utanför. */
  const djup = (ut, fram) => {
    const [x, z] = punkt(ut, fram);
    return Math.max(-1, ...mobler.map((l) => Math.min(x - l.x0, l.x1 - x, z - l.z0, l.z1 - z)));
  };
  const [sx, sz] = punkt(SAKEN, -0.05);
  /** Är saken minst så djupt in, eller i en lucka mellan två möbler längs gången där den är det på båda sidor? */
  const minst = (djupt) => {
    let bak = -Infinity, fram = Infinity;
    for (const l of mobler) {
      let a = -Infinity, b = Infinity; // där linjen längs gången är så djupt inne i möbeln
      for (const [fran, hall, lagst, hogst] of [[sx, c, l.x0 + djupt, l.x1 - djupt], [sz, s, l.z0 + djupt, l.z1 - djupt]]) {
        if (Math.abs(hall) < 1e-9) { if (fran < lagst || fran > hogst) b = -Infinity; continue; }
        const [t0, t1] = [(lagst - fran) / hall, (hogst - fran) / hall];
        a = Math.max(a, Math.min(t0, t1));
        b = Math.min(b, Math.max(t0, t1));
      }
      if (a > b) continue;
      if (b < 0) bak = Math.max(bak, b);
      else if (a > 0) fram = Math.min(fram, a);
      else return true;
    }
    return fram - bak <= LUCKA;
  };
  let fylld = UTE;
  for (let del = (INNE - UTE) / 2; del > 1e-4; del /= 2) if (minst(fylld + del)) fylld += del;
  // Står möbler både framför och bakom kroppen är luckan en gång som figuren står tvärs i, inte en rad den går längs.
  const mot = (hall) => Math.max(djup(-0.1, 0.3 * hall), djup(-0.1, 0.6 * hall));
  const rad = 1 - mjuk(-0.15, 0.05, Math.min(mot(1), mot(-1)));
  // Efter den sista möbeln finns ingen lucka att fylla, så då kommer armen ut lika fort som efter en ensam.
  const sida = Math.max(mjuk(UTE, INNE, djup(SAKEN, -0.05)), rad * mjuk(UTE, INNE, fylld));
  return { sida, fram: (1 - sida) * mjuk(-0.1, 0.1, Math.min(djup(SAKEN, 0.3), djup(0.05, 0.3))) };
}
