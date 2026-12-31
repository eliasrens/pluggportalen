// Rigg för figurerna i 3D (#1032): riktiga three i node, en duk som inte ritar, mått på det som skulle synas, och en
// three som räknar vad som har skapats och släppts. Jämför bara tal och strängar, aldrig hela three-objekt.
import { laddaThree } from "../../src/tre/tre-ladda.js";
import { duk } from "./tre-rig.js";

export async function rigg() {
  globalThis.document ??= { createElement: (tagName) => ({ tagName }) };
  if (!document.createElement("canvas").getContext) duk(document);
  return laddaThree();
}

const meshar = (figur) => {
  const ut = [];
  figur.grupp.traverseVisible((o) => { if (o.isMesh) ut.push(o); });
  return ut;
};
/** Det som ritas nu: ett ritanrop per synlig mesh med ett material. */
export const ritas = (figur) => meshar(figur).map((m) => m.name || "skugga").sort();

/** Hörnen i världen, med konturen, så som lederna står. leder = bara det som följer någon av dem helt. */
export function horn(T, figur, leder = null, namn = ["kropp"]) {
  figur.grupp.updateMatrixWorld(true);
  const ut = [];
  for (const m of meshar(figur)) {
    if (!namn.includes(m.name)) continue;
    const { position, skinIndex, skinWeight } = m.geometry.attributes;
    const nr = leder && new Set(leder.map((led) => m.skeleton.bones.findIndex((ben) => ben.name === led)));
    for (let i = 0; i < position.count; i++) {
      if (nr && ![0, 1, 2, 3].some((k) => nr.has(skinIndex.getComponent(i, k)) && skinWeight.getComponent(i, k) === 1)) continue;
      ut.push(m.getVertexPosition(i, new T.Vector3()).applyMatrix4(m.matrixWorld));
    }
  }
  return ut;
}

/** Lådan runt hörnen. */
export function lada(T, figur, { namn, led = null } = {}) {
  const b = new T.Box3().setFromPoints(horn(T, figur, led && [led], namn));
  return { min: { ...b.min }, max: { ...b.max } };
}

/** Alla leder som tal, till att se om något har rört sig. */
export function avtryck(T, figur) {
  figur.grupp.updateMatrixWorld(true);
  const tal = [];
  figur.grupp.traverse((o) => { if (o.isBone) tal.push(...o.matrixWorld.elements.map((v) => v.toFixed(6))); });
  return tal.join();
}

/** three som räknar det som måste släppas. kvar() → antal skapade som inte är släppta, per sort. */
export function raknande(T) {
  const levande = new Map();
  const ut = { ...T };
  for (const namn of ["BufferGeometry", "PlaneGeometry", "MeshLambertMaterial", "MeshBasicMaterial", "CanvasTexture", "Skeleton"]) {
    levande.set(namn, new Set());
    ut[namn] = class extends T[namn] {
      constructor(...a) { super(...a); levande.get(namn).add(this); }
      dispose() { super.dispose(); levande.get(namn).delete(this); }
    };
  }
  return { T: ut, kvar: () => [...levande.values()].reduce((s, m) => s + m.size, 0) };
}
