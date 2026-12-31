// ============================================================================
// Rummet i 3D (#1012): dörrarna mellan rummen. Ren geometri, ingen DOM och inget three.
//
//   rumDorrar(rum)        → [{ nyckel, plats: { vagg, u, y }, till }]   till = rummets index, eller null
//   dorrGolv(matt, plats) → { x, z, in: { x, z }, riktning }   punkten på golvet i dörren, och hållet in i rummet
//
// Dörren på vänster vägg finns i alla rum och leder till rummet före. I rum 1 är den husets dörr och leder
// ingenstans. Dörren till nästa rum sitter på höger vägg och finns bara när eleven har köpt ett rum till.
//
// Hänger det redan något där när rummet köps, sitter dörren på närmaste lediga plats längs väggen.
// Ingenting eleven har hängt upp flyttas.
// ============================================================================

import { itemIdFromKey } from "../shop-items.js";
import { receptFor } from "./recept.js";
import { fonsterPlats, vaggLage, vaggLangd } from "./rum-plats.js";
import { DORR, DORR_NASTA, VAGG_STEG } from "./rum-tal.js";

const EPS = 1e-6;

function nastaPlats(rum) {
  const { yta: [bredd], hojd } = receptFor("dorr"), { vagg, u, y } = DORR_NASTA;
  const upptaget = [];
  const lagg = (id, p) => {
    const { yta: [b], hojd: h } = receptFor(id);
    if (p?.vagg === vagg && p.y - h / 2 < y + hojd / 2 - EPS) upptaget.push([p.u - b / 2, p.u + b / 2]);
  };
  for (const [nyckel, p] of Object.entries(rum.saker)) lagg(itemIdFromKey(nyckel), p);
  lagg("fonster", fonsterPlats(rum));
  if (!upptaget.length) return DORR_NASTA;
  const ledig = (v) => !upptaget.some(([a, b]) => v - bredd / 2 < b - EPS && a < v + bredd / 2 - EPS);
  const halv = (vaggLangd(rum.matt, vagg) - bredd) / 2;
  for (let steg = 0; steg <= 2 * halv + EPS; steg += VAGG_STEG) {
    for (const v of [u - steg, u + steg]) if (Math.abs(v) <= halv + EPS && ledig(v)) return { vagg, u: v, y };
  }
  return DORR_NASTA; // hela väggen är full
}

export function rumDorrar(rum) {
  const { index = 0, antalRum = 1 } = rum;
  const ut = [{ nyckel: "dorr", plats: DORR, till: index > 0 ? index - 1 : null }];
  if (index < antalRum - 1) ut.push({ nyckel: "dorr-nasta", plats: nastaPlats(rum), till: index + 1 });
  return ut;
}

export function dorrGolv(matt, plats) {
  const { x, z, ry } = vaggLage(matt, plats);
  // Väggens framsida pekar in i rummet. + 0 gör −0 till 0.
  const inat = { x: Math.round(Math.sin(ry)) + 0, z: Math.round(Math.cos(ry)) + 0 };
  return { x, z, in: inat, riktning: Math.atan2(inat.z, inat.x) };
}
