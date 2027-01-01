// ============================================================================
// Rummet i 3D (#1009): läsningen av det sparade 3D-rummet. Ren logik, skriver aldrig.
//
//   lasRum3d(sd, { pokaler }) → { rum: [{ index, antalRum, storlek, matt, paletteId, golv, fonster,
//                                 fonster2d, saker, djur }], bort: [{ rum, slag, nyckel, skal }], nyare }
//   fonsterLage, platsIRum, platsPaMobel: se rum-plats.js
//
// Antal rum, ordning, storlek och väggfärg kommer från getRooms (data-room.js).
// Formen på `tre` står i docs/DATAMODELL.md.
//
// Två flikar, eller trasiga uppgifter, kan ge samma sak två gånger, fler än eleven äger
// eller fler än som får plats. Då gäller alltid samma ordning: rum för rum, i varje rum
// möbler före småsaker som står på dem, sedan nyckelns bokstavsordning. Den första står
// kvar, resten räknas som liggande i lådan och listas i `bort`. Inget skrivs vid läsning;
// nästa ändring (rum-andra.js) städar bort dem ur det sparade.
// ============================================================================

import { getRooms } from "../data-room.js";
import { itemIdFromKey } from "../shop-items.js";
import { agdaDjur, agerAntal } from "./rum-agda.js";
import { GOLV, MAX_DJUR, MAX_SAKER, PA_MAX, RUM_MATT, TRE_VERSION } from "./rum-tal.js";

export { fonsterLage, platsIRum, platsPaMobel } from "./rum-plats.js";

const arKarta = (v) => !!v && typeof v === "object" && !Array.isArray(v);
const inom = (v, max) => Number.isFinite(v) && Math.abs(v) <= max;
const jamfor = new Intl.Collator("en", { numeric: true }).compare;
const iOrdning = (karta) => Object.keys(karta).sort((a, b) => jamfor(a, b) || (a < b ? -1 : 1));

/** Går nyckeln att skriva som en del av en fältväg i Firestore? */
export const giltigNyckel = (n) => typeof n === "string" && /^(?!__)[A-Za-z0-9_-]{1,100}(#[A-Za-z0-9]{1,40})*$/.test(n);

/** En sparad vägg-, golv- eller på-möbel-plats i ren form, eller null när den inte går att använda. */
export function renPlats(p, matt) {
  if (!arKarta(p)) return null;
  if ("vagg" in p) {
    const bredd = p.vagg === 0 || p.vagg === 2 ? matt.b : matt.d;
    if (![0, 1, 2, 3].includes(p.vagg) || !inom(p.u, bredd / 2) || !inom(p.y, matt.h) || p.y < 0) return null;
    return { vagg: p.vagg, u: p.u, y: p.y };
  }
  const r = [1, 2, 3].includes(p.r) ? p.r : 0;
  if ("pa" in p) return giltigNyckel(p.pa) && inom(p.x, PA_MAX) && inom(p.z, PA_MAX) ? { pa: p.pa, x: p.x, z: p.z, r } : null;
  return inom(p.x, matt.b / 2) && inom(p.z, matt.d / 2) ? { x: p.x, z: p.z, r } : null;
}

export function renDjurplats(p, matt) {
  return arKarta(p) && inom(p.x, matt.b / 2) && inom(p.z, matt.d / 2) ? { x: p.x, z: p.z } : null;
}

/** Fönstrets eget 3D-läge: en plats på väggen, { borta: true }, eller null (följ 2D-rummets fönster). */
export function rentFonster(f, matt) {
  if (arKarta(f) && f.borta === true) return { borta: true };
  return arKarta(f) && "vagg" in f ? renPlats(f, matt) : null;
}

export const rentGolv = (id) => (GOLV.some((g) => g.id === id) ? id : GOLV[0].id);

/** Det sparade `tre` som kartor som går att gå igenom, även när något är trasigt. */
export function raTre(tre) {
  return {
    v: tre?.v,
    saker: arKarta(tre?.saker) ? tre.saker : {},
    djur: arKarta(tre?.djur) ? tre.djur : {},
    golv: tre?.golv,
    fonster: tre?.fonster,
  };
}

export function lasRum3d(sd, { pokaler = null } = {}) {
  const bort = [];
  const kvarAvSak = new Map(); // sak-id → hur många till som får stå framme
  const framme = new Set(); // nycklar som redan står i ett rum
  const djurIHuset = new Set(agdaDjur(sd).map((d) => d.id));
  const djurFramme = new Set();

  const tar = (id) => {
    const kvar = kvarAvSak.has(id) ? kvarAvSak.get(id) : agerAntal(sd, id, pokaler);
    kvarAvSak.set(id, Math.max(0, kvar - 1));
    return kvar > 0;
  };

  const rum = getRooms(sd).map(({ tre, storlek, paletteId, window }, index, { length: antalRum }) => {
    const ra = raTre(tre);
    const matt = RUM_MATT[storlek];
    const ut = {
      index, antalRum, storlek, matt, paletteId, golv: rentGolv(ra.golv),
      fonster: rentFonster(ra.fonster, matt), fonster2d: window, saker: {}, djur: {},
    };
    const nej = (slag, nyckel, skal) => bort.push({ rum: index, slag, nyckel, skal });

    const platser = iOrdning(ra.saker).map((nyckel) => [nyckel, renPlats(ra.saker[nyckel], matt)]);
    const provaSak = ([nyckel, plats]) => {
      if (!plats || !giltigNyckel(nyckel)) return nej("saker", nyckel, "trasig");
      if (framme.has(nyckel)) return nej("saker", nyckel, "dubbel");
      const under = plats.pa && Object.hasOwn(ut.saker, plats.pa) ? ut.saker[plats.pa] : null;
      if (plats.pa && (!under || under.pa || "vagg" in under)) return nej("saker", nyckel, "mobeln-borta");
      if (Object.keys(ut.saker).length >= MAX_SAKER) return nej("saker", nyckel, "fullt");
      if (!tar(itemIdFromKey(nyckel))) return nej("saker", nyckel, "for-manga");
      framme.add(nyckel);
      ut.saker[nyckel] = plats;
    };
    platser.filter(([, p]) => !p?.pa).forEach(provaSak);
    platser.filter(([, p]) => p?.pa).forEach(provaSak);

    for (const id of iOrdning(ra.djur)) {
      const plats = renDjurplats(ra.djur[id], matt);
      if (!plats || !giltigNyckel(id)) nej("djur", id, "trasig");
      else if (!djurIHuset.has(id)) nej("djur", id, "inte-har");
      else if (djurFramme.has(id)) nej("djur", id, "dubbel");
      else if (Object.keys(ut.djur).length >= MAX_DJUR) nej("djur", id, "fullt");
      else {
        djurFramme.add(id);
        ut.djur[id] = plats;
      }
    }
    return ut;
  });
  return { rum, bort, nyare: getRooms(sd).some((r) => r.tre?.v > TRE_VERSION) };
}
