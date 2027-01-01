// ============================================================================
// Hitta rätt! – Kartmästare-pokalerna i huset (src/hitta-ratt/hr-pokal-rum.js) · #610
// ----------------------------------------------------------------------------
// Bron mellan elevens pokaldokument (hittaRattPokaler/{uid}, skrivs av
// functions/hitta-ratt-pokaler.js) och rummet i 3D (rum3d/rum-pokaler.js).
// EN läsning per hus (#231), cachad POKALER_TTL_MS per elev. hr-data.js nollar
// cachen när eleven själv skickat en omgång, så en ny etta ser pokalen direkt.
//
// API
//   hamtaPokaler(uid)      → { packId: { titel, typ, scope? } }, eller null när
//                            dokumentet saknas eller inte gick att läsa
//   invalideraPokaler()
//   laddaHusPokaler({ uid, schack }) → { pokaler: Map<nyckel, pokal> }
//       schack = husägarens studentData.schack: schackets pokaler (#798, t.ex.
//       "Damens besegrare") kommer samma väg – ingen extra läsning, konsten
//       laddas dynamiskt bara när eleven har en.
// ============================================================================

import { db } from "../firebase-config.js";
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { minaPokaler, schackPokaler } from "./hr-pokal.js";

const POKALER_TTL_MS = 60_000;
const cache = new Map(); // uid → { at, p: Promise<packs|null> }

/** Elevens kartor ur hittaRattPokaler/{uid} (eleven själv och klasskamrater). Läsfel cachas inte. */
export function hamtaPokaler(uid) {
  const nu = Date.now();
  const hit = cache.get(uid);
  if (hit && nu - hit.at < POKALER_TTL_MS) return hit.p;
  const p = getDoc(doc(db, "hittaRattPokaler", uid))
    .then((s) => (s.exists() ? s.data().packs || {} : null))
    .catch(() => {
      if (cache.get(uid)?.p === p) cache.delete(uid);
      return null;
    });
  cache.set(uid, { at: nu, p });
  return p;
}

export function invalideraPokaler() {
  cache.clear();
}

/** Elevens pokaler: kartorna hen leder och schackets. */
export async function laddaHusPokaler({ uid, schack = null }) {
  const [packs, schackLista] = await Promise.all([hamtaPokaler(uid), laddaSchackPokaler(schack)]);
  const mina = Object.fromEntries(Object.entries(packs || {}).map(([id, p]) => [id, { ...p, uids: [uid] }]));
  return { pokaler: new Map([...minaPokaler({ packs: mina }, uid), ...schackLista].map((p) => [p.nyckel, p])) };
}

/** Schackets pokaler (#798) med sin ritning – modulerna laddas bara när eleven har en. */
async function laddaSchackPokaler(schack) {
  if (!schack?.pokaler || typeof schack.pokaler !== "object" || !Object.keys(schack.pokaler).length) return [];
  try {
    const [{ SCHACK_POKALER }, { schackPokalSvg }] = await Promise.all([
      import("../schack/schack-mynt-delat.js"), import("../schack/schack-pokal-art.js"),
    ]);
    return schackPokaler(schack, SCHACK_POKALER).map((p) => ({ ...p, ritning: (o) => schackPokalSvg(o) }));
  } catch {
    return []; // laddningsfel: pokalen visas inte den här gången
  }
}
