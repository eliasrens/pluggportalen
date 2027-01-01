// ============================================================================
// Rummet i 3D (#1009): alla ändringar, som ren logik. Varje funktion tar elevens
// studentData och ger tillbaka vad som ska skrivas – inget sparas här (rum-spara.js).
//
//   stallUt(sd, { id, rum, plats }, opt)       en sak ur lådan → + nyckel
//   flytta(sd, { nyckel, rum, plats }, opt)    inom rummet eller till ett annat
//   laggILada(sd, { nyckel }, opt)
//   djurUt(sd, { id, rum, plats }, opt)        även flytt, inom rummet eller till ett annat
//   djurILada(sd, { id }, opt)
//   valjGolv(sd, { rum, golv }, opt)
//   stallFonster(sd, { rum, fonster }, opt)    { vagg, u, y } | { borta: true } | null
//   tugga(sd, { id }, opt)                     → + steg (MAT_TUGGOR = uppäten)
//   aterstall(sd, foto, opt)                   ångra: foto = lasRum3d(…).rum från före ändringen
//     → { ok: true, patch, sd }  eller  { ok: false, skal, text }  (text = raden till eleven)
//   opt = { pokaler }, som i lasRum3d
//
// patch = { "<fältväg>": värde | BORT }. Vägarna görs bara i skillnad(): alla ligger under
// `room.tre` eller `extraRooms.<n>.tre`. Enda undantaget är tuggan (matTugg.<id>).
// 2D-rummets fält kan alltså inte nås härifrån. Bara det som ändrats skrivs, nyckel för
// nyckel, så att två flikar inte skriver över varandras saker.
// ============================================================================

import { matSteg } from "../data-room.js";
import { getItem, itemIdFromKey } from "../shop-items.js";
import { MAT_TUGGOR } from "../mat-katalog.js";
import { nyPlaceringsNyckel } from "../rum-promenad-golv.js";
import { agdaDjur, agerAntal } from "./rum-agda.js";
import { giltigNyckel, lasRum3d, raTre, renDjurplats, renPlats, rentFonster, rentGolv } from "./rum-data.js";
import { GOLV, MAX_DJUR, MAX_SAKER, TRE_VERSION } from "./rum-tal.js";

/** Värdet i en patch som betyder "ta bort fältet". */
export const BORT = Symbol("bort");

const TEXTER = {
  "fullt-djur": `Det får plats ${MAX_DJUR} djur. Lägg tillbaka ett först.`,
  "fullt-saker": `Det får plats ${MAX_SAKER} saker i rummet. Lägg tillbaka en först.`,
  slut: "Du har inga fler av den i lådan.",
  "finns-inte": "Den ligger inte framme längre.",
  "inget-rum": "Det rummet har du inte.",
  "far-inte-plats": "Den får inte plats där.",
  "gammal-sida": "Rummet har fått en ny version. Ladda om sidan.",
};
const nej = (skal) => ({ ok: false, skal, text: TEXTER[skal] });

const rot = (index) => (index === 0 ? "room.tre" : `extraRooms.${index - 1}.tre`);
const raRum = (sd, index) => raTre((index === 0 ? sd?.room : sd?.extraRooms?.[String(index - 1)])?.tre);
const lika = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const avrunda = (p) => Object.fromEntries(Object.entries(p).map(([k, v]) => [k, typeof v === "number" ? Math.round(v * 100) / 100 + 0 : v]));

/** Det som skiljer rummen `nya` från det inlästa `fore`, plus städning av det som inte räknas. */
function skillnad(sd, fore, nya) {
  const patch = {};
  nya.forEach((ny, i) => {
    const ra = raRum(sd, i);
    const bas = rot(i);
    for (const slag of ["saker", "djur"]) {
      for (const n of Object.keys(ra[slag])) if (!Object.hasOwn(ny[slag], n) && giltigNyckel(n)) patch[`${bas}.${slag}.${n}`] = BORT;
      for (const [n, plats] of Object.entries(ny[slag])) {
        const gammal = Object.hasOwn(fore[i][slag], n) ? fore[i][slag][n] : null;
        if (!lika(gammal, plats)) patch[`${bas}.${slag}.${n}`] = plats;
      }
    }
    if (ny.golv !== fore[i].golv) patch[`${bas}.golv`] = ny.golv;
    if (!lika(ny.fonster, fore[i].fonster)) patch[`${bas}.fonster`] = ny.fonster || BORT;
    if (ra.v !== TRE_VERSION && Object.keys(patch).some((vag) => vag.startsWith(`${bas}.`))) patch[`${bas}.v`] = TRE_VERSION;
  });
  return patch;
}

/** Värdet på en fältväg, undefined när det saknas. */
export const varde = (sd, vag) => vag.split(".").reduce((o, s) => (o && typeof o === "object" && Object.hasOwn(o, s) ? o[s] : undefined), sd);

/** studentData med patchen gjord. Ändrar inte `sd`, och delar allt som inte berörs. */
export function medPatch(sd, patch) {
  const ut = { ...sd };
  for (const [vag, nytt] of Object.entries(patch)) {
    const steg = vag.split(".");
    const sist = steg.pop();
    let o = ut;
    for (const s of steg) {
      const v = o[s];
      o = o[s] = v && typeof v === "object" && !Array.isArray(v) ? { ...v } : {};
    }
    if (nytt === BORT) delete o[sist];
    else o[sist] = nytt;
  }
  return ut;
}

/** Läs, låt `fn` ändra en kopia av rummen, och räkna ut vad som ska skrivas. */
function andra(sd, opt, fn) {
  const { rum: fore, nyare } = lasRum3d(sd, opt);
  if (nyare) return nej("gammal-sida");
  const kopia = fore.map((r) => ({ ...r, saker: { ...r.saker }, djur: { ...r.djur } }));
  const svar = fn(kopia) || {};
  if (svar.skal) return nej(svar.skal);
  const { extra, ...resten } = svar;
  // Resultatet läses som det skulle sparas: det som inte får stå framme skrivs aldrig.
  const efter = lasRum3d(medPatch(sd, { ...skillnad(sd, fore, kopia), ...extra }), opt).rum;
  const patch = { ...skillnad(sd, fore, efter), ...extra };
  return { ok: true, ...resten, patch, sd: medPatch(sd, patch) };
}

const rumMed = (alla, slag, nyckel) => alla.find((r) => Object.hasOwn(r[slag], nyckel));
const antalSaker = (r) => Object.keys(r.saker).length;

/** Platsen i ren form. En småsak måste stå på en möbel på golvet i samma rum. */
function provaPlats(rum, plats, nyckel) {
  const p = renPlats(plats, rum.matt);
  if (!p) return null;
  if (p.pa) {
    const under = p.pa !== nyckel && Object.hasOwn(rum.saker, p.pa) ? rum.saker[p.pa] : null;
    if (!under || under.pa || "vagg" in under) return null;
  }
  return avrunda(p);
}

/** Tar bort saken och småsakerna som står på den. → [[nyckel, plats]] för småsakerna */
function lyft(rum, nyckel) {
  delete rum.saker[nyckel];
  const pa = Object.entries(rum.saker).filter(([, p]) => p.pa === nyckel);
  for (const [n] of pa) delete rum.saker[n];
  return pa;
}

export function stallUt(sd, { id, rum, plats }, opt) {
  return andra(sd, opt, (alla) => {
    const har = alla[rum];
    if (!har) return { skal: "inget-rum" };
    const framme = alla.flatMap((r) => Object.keys(r.saker)).filter((n) => n.split("#")[0] === id).length;
    if (framme >= agerAntal(sd, id, opt?.pokaler)) return { skal: "slut" };
    if (antalSaker(har) >= MAX_SAKER) return { skal: "fullt-saker" };
    // Nyckeln är ledig i hela huset, så att saken kan flytta mellan rummen med samma nyckel.
    const nyckel = nyPlaceringsNyckel(Object.assign({}, ...alla.map((r, i) => ({ ...raRum(sd, i).saker, ...r.saker }))), id);
    const p = giltigNyckel(nyckel) && provaPlats(har, plats);
    if (!p) return { skal: "far-inte-plats" };
    har.saker[nyckel] = p;
    return { nyckel };
  });
}

export function flytta(sd, { nyckel, rum, plats }, opt) {
  return andra(sd, opt, (alla) => {
    const fran = rumMed(alla, "saker", nyckel);
    const till = alla[rum];
    if (!fran) return { skal: "finns-inte" };
    if (!till) return { skal: "inget-rum" };
    const pa = lyft(fran, nyckel);
    if (antalSaker(till) + 1 + pa.length > MAX_SAKER) return { skal: "fullt-saker" };
    const p = provaPlats(till, plats, nyckel);
    if (!p || (pa.length && (p.pa || "vagg" in p))) return { skal: "far-inte-plats" };
    till.saker[nyckel] = p;
    for (const [n, q] of pa) till.saker[n] = q; // räknade från möbeln: följer med som de står
  });
}

export function laggILada(sd, { nyckel }, opt) {
  return andra(sd, opt, (alla) => {
    const rum = rumMed(alla, "saker", nyckel);
    if (!rum) return { skal: "finns-inte" };
    lyft(rum, nyckel);
  });
}

export function djurUt(sd, { id, rum, plats }, opt) {
  return andra(sd, opt, (alla) => {
    const till = alla[rum];
    if (!till) return { skal: "inget-rum" };
    if (!agdaDjur(sd).some((d) => d.id === id)) return { skal: "slut" };
    const fran = rumMed(alla, "djur", id);
    if (fran) delete fran.djur[id];
    if (Object.keys(till.djur).length >= MAX_DJUR) return { skal: "fullt-djur" };
    const p = giltigNyckel(id) && renDjurplats(plats, till.matt);
    if (!p) return { skal: "far-inte-plats" };
    till.djur[id] = avrunda(p);
  });
}

export function djurILada(sd, { id }, opt) {
  return andra(sd, opt, (alla) => {
    const rum = rumMed(alla, "djur", id);
    if (!rum) return { skal: "finns-inte" };
    delete rum.djur[id];
  });
}

export function valjGolv(sd, { rum, golv }, opt) {
  return andra(sd, opt, (alla) => {
    if (!alla[rum]) return { skal: "inget-rum" };
    if (!GOLV.some((g) => g.id === golv)) return { skal: "far-inte-plats" };
    alla[rum].golv = golv;
  });
}

export function stallFonster(sd, { rum, fonster }, opt) {
  return andra(sd, opt, (alla) => {
    if (!alla[rum]) return { skal: "inget-rum" };
    const f = fonster && rentFonster(fonster, alla[rum].matt);
    if (fonster && !f) return { skal: "far-inte-plats" };
    alla[rum].fonster = f ? avrunda(f) : null;
  });
}

/**
 * En tugga av en rätt som står framme i 3D. Reglerna (matTuggOk) släpper bara igenom ett
 * steg i taget, så varje tugga är en egen skrivning. Den fjärde tar bort rätten ur 3D-rummet
 * och nollar steget samtidigt; den ligger då hel i lådan. 2D-rummets placering rörs inte.
 */
export function tugga(sd, { id }, opt) {
  return andra(sd, opt, (alla) => {
    const har = (r) => Object.keys(r.saker).find((n) => itemIdFromKey(n) === id), rum = alla.find(har);
    if (!rum || !getItem(id)?.mat) return { skal: "finns-inte" };
    const steg = matSteg(sd, id) + 1;
    if (steg < MAT_TUGGOR) return { steg, extra: { [`matTugg.${id}`]: steg } };
    lyft(rum, har(rum));
    return { steg, extra: { [`matTugg.${id}`]: BORT } };
  });
}

export function aterstall(sd, foto, opt) {
  return andra(sd, opt, (alla) => {
    for (const r of alla) {
      const f = foto[r.index];
      if (f) Object.assign(r, { saker: { ...f.saker }, djur: { ...f.djur }, golv: rentGolv(f.golv), fonster: f.fonster });
    }
  });
}
