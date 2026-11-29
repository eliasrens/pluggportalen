// ============================================================================
// Matchdagen: en egen namne-spelare för tolv elever i 4B – ren kärna (#919)
// ----------------------------------------------------------------------------
// Skriptet admin/md-namne-spelare-4b.mjs läser klassen, eleverna och karriärerna och
// använder de här funktionerna (enhetstestade, test/md-namne-spelare-4b.test.js):
//
//   hittaKlass(klasser)                 → { klass } | { fel }     klassen "4B" – exakt EN, annars stopp
//   matchaElever(elever, namn?)          → [{ fornamn, uid?, elevNamn?, status: "hittad" | "saknas" | "flera", traffar }]
//   planeraSpelare(K, fornamn, slump?)   → { status, spelare?, patch? }  för ETT matchdagen/{uid}-dokument
//
// Spelaren: { id: "k" + bas 36, namn: förnamnet (listans stavning), pos "ANF", nr 1–99 som ingen i
// klubben har, st 1, xp 0, grundpelare: true, kapten: false } – sist i `reserver`, så att eleven byter
// in hen (bytIn) och tränar hen i lägret som vilken spelare som helst.
//
// grundpelare: true (docs/MATCHDAGEN.md §28): en grundpelare säljs aldrig – kopInfo släpper bara köpta
// reserver, och reglerna (mdUnikaOk) nekar varje skrivning där en grundpelare lämnar klubben. Det är
// också det som skyddar spelaren mot en GAMMAL lokal karriär (kön i md-lokal.js, en öppen flik): den
// skulle skriva reserverna utan spelaren, nekas, och md-spara.js lägger kön ovanpå serverns trupp.
// En köpt spelare (utan flaggan) får däremot lämna klubben – då kunde den gamla kön radera hen.
//
// Idempotent: finns en spelare som heter exakt förnamnet (utan efternamn) i truppen eller
// reserverna läggs ingen till. En slumpad spelare "Elsa Lind" ur FORNAMN räknas inte.
// ============================================================================

import { randomInt } from "node:crypto";

export const KLASS = "4B";
export const NAMN = ["Bahja", "Cindy", "David", "Elsa", "Hiyab", "Idris", "Kayden", "Mayar", "Munasar", "Penny", "Rivan", "Salihom"];
export const RESERVER_MAX = 5; // md-config.js RESERVER_MAX
export const POS = "ANF";

const norm = (s) => String(s ?? "").trim().toLocaleLowerCase("sv-SE");
/** Elevens förnamn: det första ordet i students/{uid}.namn. */
export const fornamnAv = (namn) => String(namn ?? "").trim().split(/\s+/)[0] || "";

/**
 * Klassen ur alla classes: namnet (eller id:t) är "4B" utan hänsyn till stora/små bokstäver.
 * @param {Array<{ id, name? }>} klasser
 */
export function hittaKlass(klasser, namn = KLASS) {
  const traffar = klasser.filter((k) => norm(k.name) === norm(namn) || norm(k.id) === norm(namn));
  if (traffar.length === 1) return { klass: traffar[0] };
  return { fel: traffar.length ? `${traffar.length} klasser heter ${namn}: ${traffar.map((k) => `${k.id} (${k.name ?? "–"})`).join(", ")}` : `ingen klass heter ${namn}` };
}

/**
 * Varje förnamn i listan mot klassens elever (förnamnet, utan hänsyn till stora/små bokstäver).
 * EN träff = "hittad"; ingen = "saknas"; flera = "flera" (ingen får spelaren – vi vet inte vem).
 * @param {Array<{ uid, namn }>} elever
 */
export function matchaElever(elever, namn = NAMN) {
  return namn.map((fornamn) => {
    const traffar = elever.filter((e) => norm(fornamnAv(e.namn)) === norm(fornamn));
    if (traffar.length !== 1) return { fornamn, status: traffar.length ? "flera" : "saknas", traffar };
    return { fornamn, uid: traffar[0].uid, elevNamn: traffar[0].namn, status: "hittad", traffar };
  });
}

const slumpTal = (n) => randomInt(n);
const BAS36_6 = 36 ** 6;

/** Ett id "k" + upp till sex tecken i bas 36 som ingen spelare i klubben (eller till salu) har. */
export function nyttId(tagna, slump = slumpTal) {
  let id;
  do id = `k${slump(BAS36_6).toString(36)}`; while (tagna.has(id));
  return id;
}
/** Det lägsta lediga tröjnumret från 11 (som marknaden) upp till 99, annars 1–10. null om alla är tagna. */
export function ledigtNummer(tagna) {
  for (const nr of [...Array(89)].map((_, i) => 11 + i).concat([...Array(10)].map((_, i) => 1 + i))) {
    if (!tagna.has(nr)) return nr;
  }
  return null;
}

const objekt = (x) => x && typeof x === "object";
/** Marknaden i dokumentet: rader "id|namn|pos|nr|st" (äldre: objekt). */
const saluId = (r) => (objekt(r) ? r.id : String(r).split("|")[0]);
const saluNr = (r) => Number(objekt(r) ? r.nr : String(r).split("|")[3]);

/**
 * Planen för ETT dokument (det som finns i Firestore – marknaden som rader):
 *   "ingenKlubb"  inget dokument, eller ingen trupp
 *   "harRedan"    en spelare heter exakt förnamnet i truppen eller reserverna
 *   "fulla"       reserverna är fulla (5) – ingen ersätts
 *   "laggTill"    { spelare, patch: { reserver } }
 */
export function planeraSpelare(K, fornamn, slump = slumpTal) {
  if (!objekt(K) || !Array.isArray(K.trupp) || !K.trupp.length) return { status: "ingenKlubb" };
  const reserver = Array.isArray(K.reserver) ? K.reserver : [];
  const alla = [...K.trupp, ...reserver].filter(objekt);
  const finns = alla.find((p) => norm(p.namn) === norm(fornamn));
  if (finns) return { status: "harRedan", spelare: finns };
  if (reserver.length >= RESERVER_MAX) return { status: "fulla" };
  const marknad = Array.isArray(K.marknad) ? K.marknad : [];
  const id = nyttId(new Set([...alla.map((p) => p.id), ...marknad.map(saluId)]), slump);
  const nr = ledigtNummer(new Set([...alla.map((p) => Number(p.nr)), ...marknad.map(saluNr)]));
  if (nr == null) return { status: "ingetNummer" }; // högst 12 spelare + 6 till salu – händer inte
  const spelare = { id, namn: fornamn, pos: POS, nr, st: 1, xp: 0, grundpelare: true, kapten: false };
  return { status: "laggTill", spelare, patch: { reserver: [...reserver, spelare] } };
}
