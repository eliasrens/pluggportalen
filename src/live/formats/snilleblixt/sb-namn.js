// ============================================================================
// Snilleblixten: förnamnen till "bakom <Namn>" på elevskärmen (#558, #1011)
// ----------------------------------------------------------------------------
// Ur klassprojektionen (sessionscachad, en läsning per klass) – bara för de
// klasser eleven själv går i. Andra klassers elever står utan namn.
//   skapaFornamn(classIds, naarKlart) → { namn: { uid: förnamn }, ladda() }
//   ladda() läser högst var 20:e sekund. Fel ger bara utelämnade namn.
// ============================================================================

import { firstName } from "./snilleblixt-elev.js";

const OMLAS_MS = 20_000;

export function skapaFornamn(classIds, naarKlart) {
  const namn = {};
  let senast = 0;
  async function lasKlass(dc, kanLasaKlass, classId) {
    try {
      if (!(await kanLasaKlass(classId))) return;
      const { members } = await dc.getClassProjection(classId);
      for (const [uid, m] of Object.entries(members || {})) if (m?.namn) namn[uid] = firstName(m.namn);
    } catch {}
  }
  function ladda() {
    if (Date.now() - senast < OMLAS_MS) return;
    senast = Date.now();
    Promise.all([import("../../../data-content.js"), import("../../../data-classes.js")])
      .then(([dc, { kanLasaKlass }]) => Promise.all((classIds || []).map((id) => lasKlass(dc, kanLasaKlass, id))))
      .then(naarKlart, () => {});
  }
  return { namn, ladda };
}
