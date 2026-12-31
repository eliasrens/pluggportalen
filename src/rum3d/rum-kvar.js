// ============================================================================
// Rummet i 3D (#1011): det som ännu inte är bekräftat av servern, sparat i webbläsaren.
//
//   minns(meId, patch, bas)   patch ur rum-andra.js, bas = { väg: värdet före } | {} tömmer
//   kvarFor(meId, sd)         → patch: det som ska göras om, för samma elev
//
// Behövs när sidan stängs eller laddas om innan en skrivning gått fram. Elevens uid är med i
// nyckeln, så att en kamrat på samma dator aldrig får det (som i laxor/elev/lxe-tabell-spara.js).
// En väg görs bara om när servern fortfarande har värdet från före ändringen. Har eleven möblerat
// på en annan dator sedan dess gäller det nya. Här ligger bara platser, inga namn.
// ============================================================================

import { BORT, varde } from "./rum-andra.js";

const NYCKEL = "pp:rum3d:kvar:";
const minne = new Map(); // när localStorage är avstängt eller fullt

const packa = (v) => (v === BORT || v === undefined ? {} : { v });
const packaUpp = (o) => (o && Object.hasOwn(o, "v") ? o.v : BORT);

/** Lika värden, i vilken ordning fälten än står (Firestore sorterar om dem). */
export function samma(a, b) {
  if (a === b) return true;
  if (!a || !b || typeof a !== "object" || typeof b !== "object") return false;
  const nycklar = Object.keys(a);
  return nycklar.length === Object.keys(b).length && nycklar.every((k) => Object.hasOwn(b, k) && samma(a[k], b[k]));
}

export function minns(meId, patch, bas) {
  const rader = Object.fromEntries(Object.keys(patch).map((vag) => [vag, { till: packa(patch[vag]), fran: packa(bas[vag]) }]));
  const text = Object.keys(rader).length ? JSON.stringify(rader) : null;
  try {
    if (text) localStorage.setItem(NYCKEL + meId, text);
    else localStorage.removeItem(NYCKEL + meId);
    minne.delete(meId);
  } catch {
    if (text) minne.set(meId, text);
    else minne.delete(meId);
  }
}

export function kvarFor(meId, sd) {
  let text = minne.get(meId);
  try {
    text ??= localStorage.getItem(NYCKEL + meId);
  } catch { /* avstängt */ }
  let rader;
  try {
    rader = JSON.parse(text || "{}") || {};
  } catch {
    return {};
  }
  const nu = (vag) => packa(varde(sd, vag));
  return Object.fromEntries(Object.entries(rader)
    .filter(([vag, rad]) => rad && samma(nu(vag), rad.fran) && !samma(nu(vag), rad.till))
    .map(([vag, rad]) => [vag, packaUpp(rad.till)]));
}
