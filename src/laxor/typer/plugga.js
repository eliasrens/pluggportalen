// ============================================================================
// Läxor (#937, spec §2) – bilagetypen "plugga": ett område i Plugga (ämne →
// område, ev. spelläge). Eleven får ett kort som går direkt till
// #/elev/omrade?subj=&area= (pluggaAdress).
//   { subjectId, areaId, mode|null }
// ============================================================================

import { GRANS, arText, resultat, tecken, trimmad } from "./delat.js";

/** Elevens adress till området (och spelläget, när läraren valt ett). */
export function pluggaAdress({ subjectId, areaId, mode }) {
  const q = new URLSearchParams({ subj: subjectId, area: areaId });
  if (mode) q.set("mode", mode);
  return `#/elev/omrade?${q}`;
}

export default {
  id: "plugga",
  namn: "Öva i Plugga",
  ikon: "🎯",
  beskrivning: "Ett område i Plugga som eleven övar på.",

  validera(b) {
    const fel = [];
    const subjectId = trimmad(b.subjectId);
    const areaId = trimmad(b.areaId);
    if (!arText(subjectId)) fel.push('ämnet ("subjectId") saknas');
    else if (tecken(subjectId) > GRANS.pluggaId || subjectId.includes("/")) fel.push("ämnets id har fel form");
    if (!arText(areaId)) fel.push('området ("areaId") saknas');
    else if (tecken(areaId) > GRANS.pluggaId || areaId.includes("/")) fel.push("områdets id har fel form");
    let mode = null;
    if (b.mode !== undefined && b.mode !== null && b.mode !== "") {
      if (!arText(b.mode) || tecken(b.mode.trim()) > GRANS.mode) fel.push('spelläget ("mode") har fel form');
      else mode = b.mode.trim();
    }
    return resultat(fel, [], { subjectId, areaId, mode });
  },
};
