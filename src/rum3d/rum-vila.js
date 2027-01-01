// ============================================================================
// Rummet i 3D (#1029): var figuren hamnar när den sitter eller sover. Ren geometri, inget three.
//
//   sittplats(sak, p, utanpa) → { sort: "sitta", nyckel, x, z, riktning, hojd }   utanpa = figur.utanpa()
//   sovplats(sak, matt)     → { sort: "sova", nyckel, x, z, riktning, hojd, huvud: { x, z }, rot, sov, langs, at, bredd }
//       matt    figurens mått på rygg, från huvudets mitt (figur.matt()): { topp, fot, vanster, hoger, sjunk, kropp, sak }
//               sjunk = så djupt ligger kroppen i madrassen, kropp = [sida, längs, höjd] för hörn som ska vara under täcket,
//               sak = samma för det den bär i handen och armen som håller det. De ligger på täcket. Tom eller utelämnad = inget
//       x, z    mitt på figuren: dit tittar kameran        huvud   huvudets mitt i rummet
//       rot     hur gruppen är vriden: huvudet åt −z när den är 0
//       langs   huvudets plats längs sängen, at = åt sidan. Båda från sängens mitt, till täcket (rum-tacke.js), som är `bredd` brett
//   mattHojd(saker, p)      → så högt ovanför golvet figuren står
//
// sak är en rad ur rum-anvand.js: { nyckel, recept, plats: { x, z, r }, ruta }. Sittandet och sovandet sparas aldrig.
// ============================================================================

const RYMS = 0.75; // så långt från soffans ände sitter figuren som närmast
const LUFT = 0.02;
const KANT = 0.05; // täcket når så långt utanför svansen …
const BREDARE = 0.2; // … och så mycket bredare än sängens eget får det bli
const MITT = 0.3; // från huvudets mitt till figurens mitt
const MATTA = 0.02; // mönstret ligger ovanpå mattans höjd

export function sittplats({ nyckel, plats: { x, z, r }, recept: { sitt: [hojd, langst, mantel = langst], yta: [bredd] } }, p, utanpa = 0) {
  const fram = langst + (mantel - langst) * utanpa;
  // I en bred soffa sitter figuren på den sida den kom ifrån.
  const [s, c] = [Math.sin((r * Math.PI) / 2), Math.cos((r * Math.PI) / 2)], halv = Math.max(0, bredd / 2 - RYMS);
  const sida = Math.max(-halv, Math.min(halv, (p.x - x) * c - (p.z - z) * s));
  return { sort: "sitta", nyckel, x: x + s * fram + c * sida, z: z + c * fram - s * sida, riktning: Math.atan2(c, s), hojd };
}

export function sovplats({ nyckel, plats: { x, z, r }, recept: { sov, yta } }, matt) {
  // Huvudet på kudden. Öron och hatt ska inte gå genom gaveln, men fötterna ska också få plats: de går före.
  const langs = Math.min(Math.max(sov.huvud, sov.fran + matt.topp + LUFT), Math.max(sov.huvud, sov.till - matt.fot - LUFT));
  // Svansen ligger åt höger. I en smal säng får figuren flytta sig lite, så att täcket räcker över den. Räcker det ändå inte
  // (drakens vingar) blir täcket lite bredare än sängen.
  let bredd = Math.max(sov.bredd, Math.min(matt.vanster + matt.hoger + 2 * KANT, sov.bredd + BREDARE));
  const kant = bredd / 2 - KANT;
  let at = matt.vanster + matt.hoger > 2 * kant ? (matt.vanster - matt.hoger) / 2 : Math.max(matt.vanster - kant, Math.min(0, kant - matt.hoger));
  if (matt.sak?.length) {
    // Det den bär ligger bredvid, till höger. Figuren flyttar sig åt vänster, så att saken inte når in i väggen eller möbeln intill.
    const halv = yta[sov.langs === "x" ? 1 : 0] / 2, ut = Math.max(...matt.sak.map(([sida]) => sida));
    at = Math.min(at, Math.max(halv - ut, matt.vanster - halv));
    bredd = Math.max(bredd, Math.min(2 * (Math.max(matt.vanster - at, at + matt.hoger) + KANT), sov.bredd + BREDARE));
  }
  const rot = (r * Math.PI) / 2 + (sov.langs === "x" ? Math.PI / 2 : 0), [s, c] = [Math.sin(rot), Math.cos(rot)];
  const dit = (sida, fram) => ({ x: x + sida * c + fram * s, z: z - sida * s + fram * c });
  return { sort: "sova", nyckel, ...dit(at, langs + MITT), riktning: Math.PI / 2 - rot, hojd: sov.hojd, huvud: dit(at, langs), rot, sov, langs, at, bredd };
}

export function mattHojd(saker, { x, z }) {
  let hojd = 0;
  for (const { recept, ruta: [x0, z0, x1, z1] } of saker) {
    if (recept.sort === "matta" && x > x0 && x < x1 && z > z0 && z < z1) hojd = Math.max(hojd, recept.hojd + MATTA);
  }
  return hojd;
}
