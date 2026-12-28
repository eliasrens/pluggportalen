// ============================================================================
// Läxor E3 (#944, spec docs/UTVECKLINGSUPPDRAG_LAXOR.md §4.4): Pluggmynt för
// läxträningen – ren logik (inget SDK, ingen DOM; `node --test`
// test/laxor-mynt.test.js). Kopplingen till övningarna och utbetalningen:
// laxor/elev/lxe-mynt.js.
//
//   • 1 mynt per rätt i glosornas "Skriv" och i gångertabellen (Lär dig och
//     Para ihop ger inget). Mynten samlas i en kassa och betalas i klump
//     (källan "laxa" i dagskvittot, src/mynt-dag.js) – aldrig mer än
//     PER_GANG.laxa per utbetalning (delaUpp), så taket skär aldrig en
//     legitim utbetalning.
//   • Bonusar en gång per läxa och elev, sparade i bocken
//     laxor/{id}/elev/{uid}.bonusar: "glosor80:<bilagaId>" (10), "glosor100:<id>"
//     (20), "tabellmal:<id>" (15). Bocken är sanningen – inte "första gången"
//     ur bästa resultatet: en bonus som inte kunde betalas (taket, offline)
//     ges nästa gång eleven når gränsen. EN bonus per utbetalning.
//   • Mynt bara när läxan är synlig, inte arkiverad (även efter slutdatum)
//     och läraren har mynten på (myntPa).
// ============================================================================

import { PER_GANG, myntDag } from "../mynt-dag.js";
import { tillMs } from "./veckans-laxor.js";

export { MYNT_DAG_TAK_TEXT } from "../mynt-dag.js";

export const KALLA = "laxa";
export const MYNT_PER_RATT = 1;
/** Bonusarna (nyckelns prefix → mynt). Reglerna: lxBonusarOk i firestore.rules. */
export const BONUS = Object.freeze({ glosor80: 10, glosor100: 20, tabellmal: 15 });
/** Högst 6 bilagor × 3 bonusar (reglerna: bonusar.size() <= 18). */
export const BONUSAR_MAX = 18;

/** Ger läxan mynt just nu? Synlig, inte arkiverad, myntPa på. */
export function laxaGerMynt(laxa, nu = Date.now()) {
  if (!laxa || laxa.myntPa !== true || laxa.arkiverad === true) return false;
  const fran = tillMs(laxa.synligFran);
  return fran !== null && fran <= nu;
}

export const bonusNyckel = (typ, bilagaId) => `${typ}:${bilagaId}`;
export const bonusBelopp = (nyckel) => BONUS[String(nyckel).split(":")[0]] || 0;

/** Bonusarna en färdig Skriv-omgång ger (i ordning), utom de redan givna. */
export function glosBonusar(procent, bilagaId, givna = []) {
  const ut = [];
  if (procent >= 80) ut.push(bonusNyckel("glosor80", bilagaId));
  if (procent >= 100) ut.push(bonusNyckel("glosor100", bilagaId));
  return ut.filter((k) => !givna.includes(k));
}

/** Bonusen för lärarens mål i gångertabellen, om den inte redan är given. */
export function tabellBonusar(bilagaId, givna = []) {
  const k = bonusNyckel("tabellmal", bilagaId);
  return givna.includes(k) ? [] : [k];
}

/**
 * Bockens fält för en bonus (medDok.falt i data-mynt.js): null = redan given,
 * eller taket klipper bonusen (då sparas den inte – den kommer nästa gång).
 * Saknas bocken skrivs klar: false (reglerna kräver fältet).
 */
export function bonusFalt(fore, nyckel, plan, { classId, uppdaterad }) {
  const givna = Array.isArray(fore?.bonusar) ? fore.bonusar : [];
  if (givna.includes(nyckel) || givna.length >= BONUSAR_MAX) return null;
  if (!plan || plan.mynt < bonusBelopp(nyckel)) return null;
  return { classId, bonusar: [...givna, nyckel], uppdaterad, ...(fore ? {} : { klar: false }) };
}

/** Ett belopp i utbetalningar om högst PER_GANG.laxa. */
export function delaUpp(belopp, max = PER_GANG.laxa) {
  const ut = [];
  for (let kvar = Math.max(0, Math.floor(belopp)); kvar > 0; kvar -= Math.min(kvar, max)) ut.push(Math.min(kvar, max));
  return ut;
}

// --- Kassan: mynten per rätt som väntar på utbetalning -----------------------
// { vantar, betalas, intjanat, takDag } – takDag = svenska dagen då dagstaket
// nåddes (inga fler utbetalningar den dagen; övningen fortsätter).

export const nyKassa = () => ({ vantar: 0, betalas: 0, intjanat: 0, takDag: null });

export const takIdag = (kassa, nu = Date.now()) => kassa.takDag !== null && kassa.takDag === myntDag(nu);

/** Ett rätt svar: +1 i kassan om läxan ger mynt och taket inte är nått. → mynten (0/1). */
export function rattSvar(kassa, laxa, nu = Date.now()) {
  if (!laxaGerMynt(laxa, nu) || takIdag(kassa, nu)) return 0;
  kassa.vantar += MYNT_PER_RATT;
  return MYNT_PER_RATT;
}

/** Nästa utbetalning (≤ PER_GANG.laxa) ur kassan → beloppet (0 = inget att betala). */
export function attBetala(kassa, nu = Date.now()) {
  if (takIdag(kassa, nu)) {
    kassa.vantar = 0;
    return 0;
  }
  const m = Math.min(kassa.vantar, PER_GANG.laxa);
  kassa.vantar -= m;
  kassa.betalas += m;
  return m;
}

/**
 * Svaret från tjanaMynt för `begart` ur kassan. Fel (offline – `res` null)
 * → mynten tillbaka i kassan. Nekat → de släpps (inget evigt omförsök).
 * Taket → takDag, kassan töms.
 */
export function efterBetalning(kassa, begart, res, nu = Date.now()) {
  kassa.betalas -= begart;
  if (!res) {
    kassa.vantar += begart;
    return;
  }
  kassa.intjanat += Number(res.mynt) || 0;
  if (res.tak) noteraTak(kassa, nu);
}

/** Dagstaket nått (också av en bonus): inga fler utbetalningar i dag. */
export function noteraTak(kassa, nu = Date.now()) {
  kassa.takDag = myntDag(nu);
  kassa.vantar = 0;
}

/** Mynten eleven ser på raden: betalda + på väg (taket nått → bara betalda). */
export const visatSaldo = (kassa, nu = Date.now()) =>
  kassa.intjanat + (takIdag(kassa, nu) ? 0 : kassa.vantar + kassa.betalas);

/**
 * Myntradens innehåll (lxe-mynt.js rita, #945): `mynt` = mynten för rätt svar
 * i sessionen – bonusarna står på egna rader och räknas inte in i summan
 * (annars syns samma bonus två gånger). `bonusar` = raderna från den senaste
 * omgången (lxe-mynt.js tömmer dem vid nästa rätt svar, så de inte visas igen
 * i nästa omgång).
 */
export function myntRadDelar(kassa, bonusRader = [], nu = Date.now()) {
  return { mynt: visatSaldo(kassa, nu), bonusar: [...bonusRader], tak: takIdag(kassa, nu) };
}
