// ============================================================================
// Rumstid (#1022): det som sparas om elevens tid, och dagens kvitto.
//
//   const s = tidSparning(meId)
//     s.las(dag)               { anvant, snabb, mynt, senast, skrivet } för dagen. mynt = null tills kvittot har gått att läsa
//     s.satt(dag, {…})         ändrar, direkt i webbläsaren
//     s.franServern(dag, falt) studentData.rumstid, som rummet redan har läst
//     s.osparat(dag)           finns det något servern inte har?
//     s.spara(dag) → Promise   skriver studentData.rumstid = { dag, anvant, snabb }, om något är nytt
//   await lasKvitto(meId, dag)   myntDag/{dag} → mynten som ger tid. Kastar när det inte går att läsa
//
// Webbläsaren har räkningen under pp:rum3d:tid:<uid>. Flikarna delar den, så två öppna rum räknar samma tid, och en
// omladdning tappar inget. Elevens uid är med i nyckeln, så en kamrat på samma dator har sin egen tid.
// Till servern skrivs det högsta av det som står där och det som räknats här. Därför gör det inget om samma tid skrivs
// två gånger, och en gammal flik sänker aldrig det en annan dator har räknat.
//
// En flik eller en skrivning som är kvar i går rör aldrig en nyare dag, varken i webbläsaren eller på servern.
// ============================================================================

import { db } from "../firebase-config.js";
import { doc, getDoc, runTransaction } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { currentStudentId, invalidateStudentData } from "../data.js";
import { serverNow } from "../data-class-lock.js";
import { MYNT_DAG_KVITTON, myntDag } from "../mynt-dag.js";
import { dagens, myntSomGerTid, tal } from "./rumstid-rakna.js";

const NYCKEL = "pp:rum3d:tid:";
const TOM = { anvant: 0, snabb: 0, mynt: null, senast: 0, skrivet: 0 };
const hela = (t) => ({ anvant: Math.round(t.anvant), snabb: Math.round(t.snabb) });

/** Har t en senare dag än dag? En dag som inte har kommit än räknas inte: då gick datorns klocka fel när den skrevs. */
const arNyare = (t, dag) => typeof t?.dag === "string" && t.dag > dag && t.dag <= myntDag(serverNow());

export async function lasKvitto(meId, dag) {
  const snap = await getDoc(doc(db, "studentData", meId, MYNT_DAG_KVITTON, dag));
  return myntSomGerTid(snap.exists() ? snap.data() : null);
}

export function tidSparning(meId) {
  let minne = null; // samma som i webbläsaren, för den som har stängt av localStorage
  let server = { dag: null, anvant: 0, snabb: 0 };
  let ko = Promise.resolve();

  function lagrat() {
    try {
      return JSON.parse(localStorage.getItem(NYCKEL + meId));
    } catch {
      return null;
    }
  }
  function las(dag) {
    const ut = { ...TOM };
    for (const t of [minne, lagrat()]) {
      if (t?.dag !== dag) continue;
      for (const falt of ["anvant", "snabb", "senast", "skrivet"]) ut[falt] = Math.max(ut[falt], tal(t[falt]));
      if (Number.isFinite(t.mynt)) ut.mynt = Math.max(ut.mynt ?? 0, t.mynt);
    }
    return ut;
  }
  const passerad = (dag) => [minne, lagrat()].some((t) => arNyare(t, dag));
  function satt(dag, nytt) {
    if (passerad(dag)) return;
    minne = { ...las(dag), ...nytt, dag };
    try {
      localStorage.setItem(NYCKEL + meId, JSON.stringify(minne));
    } catch { /* avstängt eller fullt */ }
  }
  function franServern(dag, falt) {
    if (passerad(dag)) return;
    const t = las(dag), pa = dagens(falt, dag);
    if (server.dag !== dag) server = { dag, anvant: 0, snabb: 0 };
    server = { dag, anvant: Math.max(server.anvant, pa.anvant), snabb: Math.max(server.snabb, pa.snabb) };
    satt(dag, { anvant: Math.max(t.anvant, pa.anvant), snabb: Math.max(t.snabb, pa.snabb) });
  }
  function osparat(dag) {
    const t = hela(las(dag)), pa = server.dag === dag ? server : TOM;
    return t.anvant > pa.anvant || t.snabb > pa.snabb;
  }

  async function skriv(dag) {
    if (!osparat(dag) || currentStudentId() !== meId) return;
    const har = hela(las(dag)), ref = doc(db, "studentData", meId);
    try {
      const nytt = await runTransaction(db, async (tx) => {
        const snap = await tx.get(ref);
        if (!snap.exists()) return null;
        if (arNyare(snap.data().rumstid, dag)) return null;
        const pa = dagens(snap.data().rumstid, dag);
        const ut = { dag, anvant: Math.max(har.anvant, pa.anvant), snabb: Math.max(har.snabb, pa.snabb) };
        if (ut.anvant > pa.anvant || ut.snabb > pa.snabb) tx.update(ref, { rumstid: ut });
        return ut;
      });
      invalidateStudentData(meId);
      if (nytt) franServern(dag, nytt);
    } catch (err) {
      console.warn("Rumstid: tiden gick inte att spara nu, vi försöker igen", err); // den finns kvar i webbläsaren
    }
  }

  return {
    las, satt, franServern, osparat,
    spara(dag) {
      if (osparat(dag)) ko = ko.then(() => skriv(dag));
      return ko;
    },
  };
}
