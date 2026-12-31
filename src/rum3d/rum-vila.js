// ============================================================================
// Rummet i 3D (#1029): var figuren hamnar när den sitter eller sover. Ren geometri, inget three.
//
//   sittplats(sak, p)       → { sort: "sitta", nyckel, x, z, riktning, hojd }
//   sovplats(sak, matt)     → { sort: "sova", nyckel, x, z, riktning, hojd, huvud: { x, z }, rot, sov, langs, at }
//       matt    figurens mått på rygg, från huvudets mitt (figur.matt()): { topp, fot, svans, hojd }
//       x, z    mitt på figuren: dit tittar kameran        huvud   huvudets mitt i rummet
//       rot     hur gruppen är vriden: huvudet åt −z när den är 0
//       langs   huvudets plats längs sängen, at = åt sidan. Båda från sängens mitt, till täcket (rum-tacke.js)
//   mattHojd(saker, p)      → så högt ovanför golvet figuren står
//
// sak är en rad ur rum-anvand.js: { nyckel, recept, plats: { x, z, r }, ruta }. Sittandet och sovandet sparas aldrig.
// ============================================================================

const RYMS = 0.75; // så långt från soffans ände sitter figuren som närmast
const LUFT = 0.02;
const KANT = 0.05; // täcket når så långt utanför svansen
const MITT = 0.3; // från huvudets mitt till figurens mitt
const MATTA = 0.02; // mönstret ligger ovanpå mattans höjd

export function sittplats({ nyckel, plats: { x, z, r }, recept: { sitt: [hojd, fram], yta: [bredd] } }, p) {
  // I en bred soffa sitter figuren på den sida den kom ifrån.
  const [s, c] = [Math.sin((r * Math.PI) / 2), Math.cos((r * Math.PI) / 2)], halv = Math.max(0, bredd / 2 - RYMS);
  const sida = Math.max(-halv, Math.min(halv, (p.x - x) * c - (p.z - z) * s));
  return { sort: "sitta", nyckel, x: x + s * fram + c * sida, z: z + c * fram - s * sida, riktning: Math.atan2(c, s), hojd };
}

export function sovplats({ nyckel, plats: { x, z, r }, recept: { sov } }, matt) {
  // Huvudet på kudden. Öron och hatt ska inte gå genom gaveln, men fötterna ska också få plats: de går före.
  const langs = Math.min(Math.max(sov.huvud, sov.fran + matt.topp + LUFT), Math.max(sov.huvud, sov.till - matt.fot - LUFT));
  // Svansen ligger åt höger. I en smal säng får figuren flytta sig lite, så att täcket räcker över den.
  const at = Math.min(0, sov.bredd / 2 - KANT - matt.svans);
  const rot = (r * Math.PI) / 2 + (sov.langs === "x" ? Math.PI / 2 : 0), [s, c] = [Math.sin(rot), Math.cos(rot)];
  const dit = (sida, fram) => ({ x: x + sida * c + fram * s, z: z - sida * s + fram * c });
  return { sort: "sova", nyckel, ...dit(at, langs + MITT), riktning: Math.PI / 2 - rot, hojd: sov.hojd, huvud: dit(at, langs), rot, sov, langs, at };
}

export function mattHojd(saker, { x, z }) {
  let hojd = 0;
  for (const { recept, ruta: [x0, z0, x1, z1] } of saker) {
    if (recept.sort === "matta" && x > x0 && x < x1 && z > z0 && z < z1) hojd = Math.max(hojd, recept.hojd + MATTA);
  }
  return hojd;
}
