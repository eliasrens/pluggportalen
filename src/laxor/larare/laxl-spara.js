// ============================================================================
// Läxor B (#938, spec §6.3 punkt 6, §7.2): Spara – "läxan sparas först när
// filen är uppladdad". Ordningen:
//   1. valideraUtkast: en plan per klass (inget laddas upp om något är fel)
//   2. filerna laddas upp en i taget med ett gemensamt förlopp (0–1). Samma
//      valda fil till flera klasser laddas upp en gång PER KLASS (docs/LAXOR.md
//      beslut 2: reglerna släpper bara in klassens egna elever i mappen); en
//      fil från en annan läxa (Kopiera till annan klass) hämtas och laddas upp
//      i den nya läxans mapp
//   3. läxdokumenten skrivs
//   4. redigering: filer som inte används längre raderas
// Går något fel raderas filerna som hann laddas upp men aldrig fick en läxa.
//
// Firebase kommer in via `deps` (laxl-data.js + laxor-storage.js i sidan,
// fejkar i test/laxor-larare.test.js) – modulen själv är ren.
// ============================================================================

import { gamlaFiler, valideraUtkast } from "./laxl-ops.js";

/**
 * @param {object} utkast
 * @param {{
 *   original?: object|null,          // den sparade läxan vid redigering (med id)
 *   nu?: number,
 *   onProgress?: (andel: number) => void,
 *   signal?: AbortSignal,
 *   deps: {
 *     nyttLaxaId: () => string,
 *     laddaUpp: (blob, sokvag, { mime, onProgress, signal }) => Promise<unknown>,
 *     hamtaBlob: (sokvag: string) => Promise<Blob>,
 *     sparaLaxa: (laxaId, classId, value, original) => Promise<unknown>,
 *     raderaFil: (sokvag: string) => Promise<unknown>,
 *   },
 * }} o
 * @returns {Promise<{ ok: boolean, errors: string[], warnings: string[], ids: string[], kopieringFel?: string }>}
 */
export async function sparaUtkast(utkast, { original = null, nu = Date.now(), onProgress, signal, deps }) {
  const v = valideraUtkast(utkast, {
    nu,
    laxaIdFor: () => (original ? original.id : deps.nyttLaxaId()),
    arkiverad: original?.arkiverad === true,
  });
  if (!v.ok) return { ok: false, errors: v.errors, warnings: v.warnings, ids: [] };

  const alla = v.planer.flatMap((p) => p.uppladdningar);
  const totalt = alla.reduce((s, x) => s + (x.storlek || 1), 0) || 1;
  let klart = 0;
  onProgress?.(0);
  const uppladdade = [];
  const blobar = new Map(); // en fil från en annan läxa hämtas en gång
  const stada = () => Promise.all(uppladdade.map((s) => deps.raderaFil(s).catch(() => {})));

  try {
    for (const x of alla) {
      let blob = x.kalla.fil;
      if (!blob) {
        if (!blobar.has(x.kalla.sokvag)) {
          blobar.set(x.kalla.sokvag, deps.hamtaBlob(x.kalla.sokvag).catch((err) => {
            throw Object.assign(new Error(`Filen ”${x.filnamn}” gick inte att kopiera. Välj filen igen.`), { kopiering: x.bilagaId, orsak: err });
          }));
        }
        blob = await blobar.get(x.kalla.sokvag);
      }
      const storlek = x.storlek || 1;
      await deps.laddaUpp(blob, x.sokvag, {
        mime: x.mime,
        signal,
        onProgress: (a) => onProgress?.(Math.min(1, (klart + a * storlek) / totalt)),
      });
      uppladdade.push(x.sokvag);
      klart += storlek;
      onProgress?.(klart / totalt);
    }
  } catch (err) {
    await stada();
    throw err;
  }

  const ids = [];
  try {
    for (const p of v.planer) {
      await deps.sparaLaxa(p.laxaId, p.classId, p.value, original);
      ids.push(p.laxaId);
      // Den här läxans filer har nu en läxa – de ska inte städas bort.
      for (const x of p.uppladdningar) uppladdade.splice(uppladdade.indexOf(x.sokvag), 1);
    }
  } catch (err) {
    await stada();
    err.sparade = ids; // läxor som hann sparas (flera klasser)
    throw err;
  }

  if (original) await Promise.all(gamlaFiler(original, v.planer).map((s) => deps.raderaFil(s).catch(() => {})));
  return { ok: true, errors: [], warnings: v.warnings, ids };
}
