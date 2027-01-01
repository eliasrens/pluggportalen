// ============================================================================
// Sådd för preview/preview-hem.html (#996): Mattematchen (bara för ?roll=admin).
//   * en aktiv, en stoppad och en kommande tävling
//   * en som tagit slut av sig själv: resultatet sparas när den öppnas
//   * en avslutad med sparat resultat
// Hem läser inget av det här, så läsningarna på Hem är de samma (15 och 9).
// ============================================================================

import { buildResult } from "../../src/tavling/mm-teacher-core.js";

const DAG = 864e5;
const ts = (ms) => ({ seconds: Math.floor(ms / 1000), nanoseconds: 0, toMillis: () => ms, toDate: () => new Date(ms) });
const KLASSER = {
  "4a": ["alva", "bilal", "cleo", "dante", "ebba", "fadi", "gry"],
  "4b": ["hugo", "ines", "jonas", "klara", "liam", "maja"],
  "5a": ["nils", "olivia", "pelle", "rut"],
};
const stor = (n) => n[0].toUpperCase() + n.slice(1);

/** @param {(path:string, data:object) => void} satt */
export function seed(satt) {
  const tavling = (id, name, status, start, slut, klasser, { svar = true, sparat = false } = {}) => {
    const doc = { name, status, participatingClassIds: klasser, startAt: ts(Date.now() + start * DAG), endAt: ts(Date.now() + slut * DAG), counterShards: 5, createdBy: "stub-admin" };
    const scores = [], stats = [], counters = [];
    klasser.forEach((classId, k) => {
      let summa = 0;
      KLASSER[classId].forEach((n, i) => {
        if (!svar || i === KLASSER[classId].length - 1) return; // den sista har inte svarat
        const uid = `stub-${n}`, s = { uid, classId, correct: 0, incorrect: 0 };
        for (let t = 0; t <= 10; t++) {
          s[`c${t}`] = Math.max(1, 14 - t - i + k * 2);
          s[`w${t}`] = t > 6 ? 3 + i * 2 : i;
          s.correct += s[`c${t}`];
          s.incorrect += s[`w${t}`];
        }
        summa += s.correct;
        stats.push(s);
        scores.push({ uid, name: stor(n), classId, correct: s.correct });
        satt(`mathCompetitions/${id}/studentStats/${uid}`, { ...s, __name__: uid }); // __name__: stubbens documentId()
        satt(`mathCompetitions/${id}/scores/${uid}`, { uid, name: stor(n), classId, correct: s.correct });
      });
      counters.push({ classId, correct: summa });
      if (svar) satt(`mathCompetitions/${id}/classCounters/${classId}_0`, { classId, correct: summa });
    });
    if (sparat) {
      doc.result = buildResult({
        scores, stats, counters, participatingIds: klasser, now: Date.now() + slut * DAG,
        classes: klasser.map((id) => ({ id, name: id.toUpperCase(), studentIds: KLASSER[id] })),
      });
    }
    satt(`mathCompetitions/${id}`, doc);
  };
  tavling("mm-aktiv", "Mattematchen januari", "active", -6, 8, ["4a", "4b", "5a"]);
  tavling("mm-stopp", "Tabellveckan", "stopped", -2, 5, ["4b"]);
  tavling("mm-snart", "Mattematchen februari", "active", 20, 34, ["4a", "4b"], { svar: false });
  tavling("mm-slut", "Mattematchen december", "active", -20, -4, ["4a", "4b"]);
  tavling("mm-klar", "Mattematchen november", "finished", -50, -36, ["4a", "4b", "5a"], { sparat: true });
}
