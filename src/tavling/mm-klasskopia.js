// ============================================================================
// Mattematchen – klassens kopia av tävlingen (#1011), ren logik
// ----------------------------------------------------------------------------
// mattematchKlass/{tävling}_{klass-id} = { tavlingId, classId, name, startAt, endAt,
// status, counterShards }. Eleven läser kopian i stället för mathCompetitions, som
// bär alla klassers id och efter avslut resultatet. Hela kopian skrivs varje gång,
// i samma skrivning som tävlingen (mm-teacher-data.js), så en kopia som saknas
// eller är gammal blir rätt vid nästa ändring.
//
// Inga DOM-/Firebase-beroenden: delas av lärarens skrivningar, elevens bevakare
// (mm-watch.js) och admin/backfill-mattematch-klass.mjs.
// ============================================================================

export const KOPIOR = "mattematchKlass";

export const kopiaId = (cid, classId) => `${cid}_${classId}`;

/** Klassens kopia (alla sju fälten) ur tävlingsdokumentet. */
export function klasskopia(cid, comp, classId) {
  return {
    tavlingId: cid, classId, name: comp.name, startAt: comp.startAt, endAt: comp.endAt,
    status: comp.status, counterShards: comp.counterShards ?? 1,
  };
}

/**
 * Elevens kopior → en tävling per tavlingId, i samma form som mathCompetitions men
 * med bara elevens klasser i participatingClassIds.
 */
export function tavlingarUrKopior(kopior) {
  const ut = new Map();
  for (const { tavlingId, classId, ...falt } of kopior || []) {
    const t = ut.get(tavlingId);
    if (t) t.participatingClassIds.push(classId);
    else ut.set(tavlingId, { id: tavlingId, ...falt, participatingClassIds: [classId] });
  }
  return [...ut.values()];
}
