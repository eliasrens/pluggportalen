// ============================================================================
// Rummet i 3D (#1012, utbruten ur rum-inne.js i #1029): allt i rummet som eleven kan stå vid. Ren geometri.
//
//   const { saker, lador } = lasSaker(rum, dorrar)     dorrar = rumDorrar(rum), var och en med sitt golv (dorrGolv)
//       saker   raderna till rum-anvand.js: { nyckel, id, recept, plats: { x, z, r }, ruta, pa, till? }
//       lador   lådorna runt det som kan skymma figuren, till rum-skymt.js
//   foljDjuren(saker, lador, objekt)   djuren går omkring: raderna och lådorna flyttas dit de är nu. objekt(nyckel) i scenen
// ============================================================================

import { itemIdFromKey } from "../shop-items.js";
import { dorrGolv } from "./rum-dorrar.js";
import { arDjur, djurNyckel, receptAv } from "./rum-ledigt.js";
import { platsIRum } from "./rum-plats.js";

export function lasSaker(rum, dorrar) {
  const saker = [], lador = [];
  const lagg = (nyckel, id, plats, pa) => {
    const recept = receptAv(nyckel), [b, d] = plats.r % 2 ? [...recept.yta].reverse() : recept.yta;
    const ruta = [plats.x - b / 2, plats.z - d / 2, plats.x + b / 2, plats.z + d / 2];
    saker.push({ nyckel, id, recept, plats, ruta, pa });
    if (!pa && recept.sort !== "matta") lador.push({ nyckel, x0: ruta[0], z0: ruta[1], x1: ruta[2], z1: ruta[3], y1: recept.hojd });
  };
  for (const [nyckel, p] of Object.entries(rum.saker)) {
    if (!("vagg" in p)) lagg(nyckel, itemIdFromKey(nyckel), platsIRum(rum.saker, nyckel), p.pa);
    else {
      const { x, z, in: inat } = dorrGolv(rum.matt, p), halv = receptAv(nyckel).yta[0] / 2;
      const [hx, hz] = [Math.abs(inat.z) * halv, Math.abs(inat.x) * halv];
      saker.push({ nyckel, id: itemIdFromKey(nyckel), recept: receptAv(nyckel), plats: { x, z, r: 0 }, ruta: [x - hx, z - hz, x + hx, z + hz] });
    }
  }
  for (const [id, p] of Object.entries(rum.djur)) lagg(djurNyckel(id), djurNyckel(id), { ...p, r: 0 });
  for (const { nyckel, till, golv: { x, z, in: inat } } of dorrar) {
    const ruta = [x - Math.abs(inat.z) / 2, z - Math.abs(inat.x) / 2, x + Math.abs(inat.z) / 2, z + Math.abs(inat.x) / 2];
    saker.push({ nyckel, id: "dorr", recept: receptAv("dorr"), plats: { x, z, r: 0 }, ruta, till });
  }
  return { saker, lador };
}

export function foljDjuren(saker, lador, objekt) {
  for (const s of saker) {
    const o = arDjur(s.nyckel) && objekt(s.nyckel);
    if (!o) continue;
    const { x, z } = o.grupp.position, [b, d] = s.recept.yta;
    s.plats = { x, z, r: 0 };
    s.ruta = [x - b / 2, z - d / 2, x + b / 2, z + d / 2];
    const l = lador.find((r) => r.nyckel === s.nyckel);
    if (l) Object.assign(l, { x0: s.ruta[0], z0: s.ruta[1], x1: s.ruta[2], z1: s.ruta[3] });
  }
}
