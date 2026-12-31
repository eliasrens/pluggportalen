// ============================================================================
// Rummet i 3D (#1018): Mysterymaten på golvet. Alla bitar i rummet är ett enda ritanrop.
//
//   bitarna(sd, rum) → [{ id, x, z }]        maten som ligger i rummet, samma lista (floorApples) som 2D-rummet har
//   till2d(plats, rum) → { x, y }            platsen i 2D-rummets procent, till placeApple
//   const bitar = skapaMatbitar(scen)
//   bitar.visa(lista) → ändrades något?      bitar.slapp()
// ============================================================================

import { FLOOR_TOP } from "../art-room.js";
import { floorApplesFromData } from "../data-pet-mat.js";
import { rumRam } from "../rum-promenad-golv.js";
import { cyl, kula } from "./recept/delar.js";
import { byggSak, glodMaterial } from "./rum-bygg.js";

const FRAM = 96, BAK = FLOOR_TOP + 2, SIDA = 4; // så nära kanterna får maten ligga i 2D (varld-rum-mat.js)
const KANT = 0.35; // och här, i meter
const RADIE = 0.11;
const DELAR = [
  kula(RADIE, "#e5484d", [0, RADIE, 0], { kant: 0.018 }),
  cyl([0.012, 0.012, 0.07], "#6b4a2f", [0, RADIE * 2 + 0.02, 0], { kant: 0 }),
  kula(0.035, "#58b368", [0.035, RADIE * 2 + 0.035, 0], { skala: [1.3, 0.5, 0.8], kant: 0 }),
];

const blanda = (v, [a0, a1], [b0, b1]) => b0 + (Math.max(0, Math.min(1, (v - a0) / (a1 - a0))) * (b1 - b0));
const langs = ({ storlek }) => {
  const { l, r } = rumRam(storlek);
  return [l + SIDA, r - SIDA];
};
const meter = (langd) => [-langd / 2 + KANT, langd / 2 - KANT];

export function till2d({ x, z }, rum) {
  const tva = (v) => Math.round(v * 100) / 100;
  return { x: tva(blanda(x, meter(rum.matt.b), langs(rum))), y: tva(blanda(z, meter(rum.matt.d), [BAK, FRAM])) };
}

/** Rummet maten ligger i. Finns det inte ligger den i rum 1, som i 2D. */
const rumFor = ({ room }, antal) => (Number.isInteger(room) && room > 0 && room < antal ? room : 0);

export const bitarna = (sd, rum) => floorApplesFromData(sd || {}).filter((a) => a?.id && rumFor(a, rum.antalRum) === rum.index)
  .map((a) => ({ id: a.id, x: blanda(Number(a.x) || 0, langs(rum), meter(rum.matt.b)), z: blanda(Number(a.y) || 0, [BAK, FRAM], meter(rum.matt.d)) }));

export function skapaMatbitar(scen) {
  const { T } = scen.tre;
  let geo = null, material = null, mesh = null, lage = "";

  return {
    visa(lista) {
      const nytt = lista.map(({ id, x, z }) => [id, x, z]).join();
      if (nytt === lage) return false;
      lage = nytt;
      if (lista.length && (!mesh || mesh.instanceMatrix.count < lista.length)) {
        geo ??= byggSak(T, DELAR);
        material ??= glodMaterial(T);
        mesh?.removeFromParent();
        mesh?.dispose();
        mesh = new T.InstancedMesh(geo, material, Math.max(8, lista.length * 2));
        mesh.frustumCulled = false;
        scen.varld.add(mesh);
      }
      if (!mesh) return true;
      const matris = new T.Matrix4();
      lista.forEach(({ x, z }, i) => mesh.setMatrixAt(i, matris.makeTranslation(x, 0, z)));
      mesh.count = lista.length;
      mesh.visible = lista.length > 0;
      mesh.instanceMatrix.needsUpdate = true;
      return true;
    },
    slapp() {
      mesh?.removeFromParent();
      mesh?.dispose();
      geo?.dispose();
      material?.dispose();
      mesh = null;
      lage = "";
    },
  };
}
