// ============================================================================
// Pluggporten – Hitta rätt! på SERVERN (functions/hitta-ratt-core.js, #609)
// ----------------------------------------------------------------------------
// Eleven skriver ALDRIG poäng, personbästa eller topplista (firestore.rules
// nekar). Klienten skapar bara hittaRattAttempts/{id} (startedAt = serverns
// tid via regeln) och skickar sina SVAR hit när omgången är slut. Kärnan
// räknar om allt med samma delade moduler som klienten (./hitta-ratt/ =
// GENERERAD kopia av src/hitta-ratt/delat/ + packens facit, npm run
// sync:hitta-ratt). Samma deps-injektion som guldrush-core/login-core, så
// kärnan testas direkt mot Firestore-emulatorn (test/functions-hitta-ratt-core.test.mjs).
//
// submit(deps, uid, { attemptId, svar }) – arkitektur §4.1:
//   1. Försöket måste finnas, tillhöra anroparen, vara "open" och ≤ 6 h gammalt.
//   2. Hitta rätt! måste vara aktiverat i någon av elevens klasser (och inte
//      dolt i någon) – samma regel som menyn (modulesHiddenForStudent).
//   3. raknaOmgang: svaren täcker exakt packens items, tider rimliga, allt
//      räknas om här. Klientens totalsumma finns inte i anropet.
//   4. EN transaktion: försöket → done + result · hittaRattBest/{uid}
//      (battre – ett sämre försök ökar bara attempts) · topplistans entry för
//      ANROPAREN (namn ur students/{uid}.namn, klass ur classes/{id}.name –
//      aldrig ur anropet) · leaders räknas om ur alla entries och
//      hittaRattMeta/ledare uppdateras om de ändrats, ihop med de berörda
//      elevernas hittaRattPokaler (hitta-ratt-pokaler.js) · studentData.coins +=
//      godkända svar (§26).
//   5. Omförsök med samma attemptId (nätfel, dubbelklick) → samma svar,
//      coins: 0. Idempotent.
//
// Egna pack (packId "e-…", #633, arkitektur §11.4): packen läses ur
// hittaRattPacks I transaktionen (hitta-ratt-egna.js lasEgetPack). Saknas den
// → not-found; elevens klasser ∩ packens classIds = ∅ → permission-denied;
// försöket startat före packens facitAt → failed-precondition "ändrad" (innan
// raknaOmgang). Personbästa får v = packens version (fel v = saknat) och skrivs
// ALLTID; topplista + ledare bara om packens leaderboard är PÅ. Topplistans
// klass = elevens klass bland packens classIds; ledarna får packens scope.
//
// taBortElev(deps, uid) – admin/delete-student.mjs: tar bort elevens entry ur
// alla topplistor, räknar om ledarna, raderar pokaler, personbästa och försök.
//
// stangTopplista(deps, packId) – topplistan och packens ledare tas bort i EN
// transaktion → Kartmästare-pokalen försvinner ur alla hus vid nästa
// rendering (huset ritar bara pack som finns i elevens hittaRattPokaler).
// Idempotent. stangTopplistaTx(tx, deps, packId) är samma sak inne i en
// annan transaktion – hittaRattSattTopplista AV (hitta-ratt-egna.js, #635).
//
// API (deps = { db, FieldValue, Timestamp, now?(), packs? })
//   submit → { packId, leaderboard: false, result, pb, nyttRekord, coins }
//     Topplistan bär namn ur hela skolan och läses bara av lärare (#1011), så
//     svaret till eleven innehåller varken rader eller plats.
//   HrFel(code, message) – code = HttpsError-kod, message på svenska
// ============================================================================

import { PACKS } from "./hitta-ratt/packs.js";
import { raknaOmgang, HrFel } from "./hitta-ratt/omgang.js";
import { battre, matt, ledare } from "./hitta-ratt/rank.js";
import { arEget, lasEgetPack } from "./hitta-ratt-egna.js";
import { skrivPokaler } from "./hitta-ratt-pokaler.js";

export { HrFel };

export const MODUL_ID = "hittaratt";
export const MAX_ALDER_MS = 6 * 3600 * 1000;
const ATTEMPT_RE = /^[A-Za-z0-9_-]{8,64}$/;
const MAX_SVAR = 300;

const refs = (db, uid, packId, attemptId) => ({
  attempt: db.collection("hittaRattAttempts").doc(attemptId),
  best: db.collection("hittaRattBest").doc(uid),
  board: db.collection("hittaRattBoards").doc(packId || "-"),
  meta: db.collection("hittaRattMeta").doc("ledare"),
  data: db.collection("studentData").doc(uid),
});

const kortNamn = (v, max = 40) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/**
 * Elevens namn och klass, läst på servern. Kräver att Hitta rätt! är
 * aktiverat i någon av elevens klasser och inte dolt i någon.
 */
export async function elevInfo(db, uid) {
  const [stu, klasser] = await Promise.all([
    db.collection("students").doc(uid).get(),
    db.collection("classes").where("studentIds", "array-contains", uid).get(),
  ]);
  const lista = klasser.docs.map((d) => ({ id: d.id, ...d.data() }));
  const har = (c, falt) => Array.isArray(c[falt]) && c[falt].includes(MODUL_ID);
  const pa = lista.filter((c) => har(c, "enabledModules"));
  if (!pa.length || lista.some((c) => har(c, "hiddenModules"))) {
    throw new HrFel("permission-denied", "Hitta rätt! är inte aktiverat för din klass.");
  }
  const paNamn = (a, b) => String(a.name || "").localeCompare(String(b.name || ""), "sv") || (a.id < b.id ? -1 : 1);
  pa.sort(paNamn);
  return {
    namn: kortNamn(stu.exists ? stu.data().namn : "") || "Elev",
    klass: kortNamn(pa[0].name, 20) || "?",
    klasser: lista.sort(paNamn).map((c) => ({ id: c.id, name: kortNamn(c.name, 20) || "?" })),
  };
}

const sammaLista = (a, b) => Array.isArray(a) && a.length === b.length && a.every((v, i) => v === b[i]);

export async function submit(deps, uid, data) {
  const { db, FieldValue } = deps;
  const now = deps.now || Date.now;
  const packs = deps.packs || PACKS;
  const attemptId = data?.attemptId;
  if (typeof attemptId !== "string" || !ATTEMPT_RE.test(attemptId)) throw new HrFel("invalid-argument", "Ogiltigt försök.");
  if (!Array.isArray(data.svar) || data.svar.length > MAX_SVAR) throw new HrFel("invalid-argument", "Svaren saknas.");

  const info = await elevInfo(db, uid);
  const aRef = db.collection("hittaRattAttempts").doc(attemptId);

  return db.runTransaction(async (tx) => {
    const aSnap = await tx.get(aRef);
    if (!aSnap.exists) throw new HrFel("not-found", "Omgången finns inte.");
    const a = aSnap.data();
    if (a.uid !== uid) throw new HrFel("permission-denied", "Omgången är inte din.");
    const egen = arEget(a.packId);
    const pack = egen ? await lasEgetPack(tx, db, a.packId, info) : packs[a.packId];
    if (!pack) throw new HrFel("not-found", "Okänd karta.");
    const r = refs(db, uid, pack.id, attemptId);
    const lb = pack.leaderboard !== false;
    const vEgen = egen ? { v: pack.v } : {};

    const [bSnap, boardSnap, metaSnap] = await Promise.all([
      tx.get(r.best),
      lb ? tx.get(r.board) : null,
      lb ? tx.get(r.meta) : null,
    ]);
    const bestRa = bSnap.exists ? bSnap.data().packs?.[pack.id] || null : null;
    const bestNu = bestRa && (!egen || bestRa.v === pack.v) ? bestRa : null; // gammal version = saknat
    const boardData = boardSnap?.exists ? boardSnap.data() : {};
    const inaktuell = egen && !!boardSnap?.exists && boardData.v !== pack.v; // försvarsrad (§11.4.6)
    const entries = { ...(inaktuell ? {} : boardData.entries || {}) };

    if (a.status === "done") {
      // Omförsök: samma resultat, inga nya coins (idempotent).
      return { packId: pack.id, leaderboard: false, result: a.result, pb: bestNu, nyttRekord: !!a.nyttRekord, coins: 0 };
    }
    if (a.status !== "open") throw new HrFel("failed-precondition", "Omgången är redan avslutad.");
    const startMs = a.startedAt?.toMillis?.();
    const nuMs = now();
    if (!Number.isFinite(startMs) || nuMs - startMs > MAX_ALDER_MS) {
      throw new HrFel("deadline-exceeded", "Omgången är för gammal – starta en ny.");
    }
    if (egen && startMs < pack.facitAtMs) {
      throw new HrFel("failed-precondition", "Läraren har ändrat kartan – starta en ny omgång.");
    }

    const res = raknaOmgang(pack, data.svar, { startMs, nuMs });
    const nytt = battre(matt(res, pack.typ), bestNu, pack.typ);
    const pb = nytt
      ? { typ: pack.typ, ...matt(res, pack.typ), max: res.max, n: res.n, attempts: (bestNu?.attempts || 0) + 1, at: nuMs, ...vEgen }
      : { ...bestNu, attempts: (bestNu.attempts || 0) + 1 };

    tx.set(r.best, { packs: { [pack.id]: pb } }, { merge: true });

    if (lb) {
      const gammal = entries[uid];
      const entry = { n: info.namn, k: egen ? pack.klass : info.klass, ...matt(pb, pack.typ), at: pb.at || nuMs };
      if (!gammal || nytt || gammal.n !== entry.n || gammal.k !== entry.k) {
        entries[uid] = entry;
        const leaders = ledare(entries, pack.typ);
        const lista = { packId: pack.id, typ: pack.typ, titel: pack.titel, max: res.max, ...vEgen, leaders, updatedAt: FieldValue.serverTimestamp() };
        if (inaktuell) tx.set(r.board, { ...lista, entries });
        else tx.set(r.board, { ...lista, entries: { [uid]: entry } }, { merge: true });
        const packsFore = (metaSnap.exists && metaSnap.data().packs) || {};
        if (!sammaLista(packsFore[pack.id]?.uids, leaders) || !sammaLista(boardData.leaders, leaders)) {
          const post = { uids: leaders, titel: pack.titel, typ: pack.typ, ...(pack.scope ? { scope: pack.scope } : {}) };
          tx.set(r.meta, { packs: { [pack.id]: post }, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
          skrivPokaler(tx, deps, pack.id, packsFore, { ...packsFore[pack.id], ...post });
        }
      }
    }

    const coins = res.godkanda;
    if (coins > 0) tx.set(r.data, { coins: FieldValue.increment(coins) }, { merge: true });

    const result = { typ: res.typ, max: res.max, n: res.n, godkanda: res.godkanda, ...matt(res, pack.typ), fragor: res.fragor };
    tx.update(aRef, { status: "done", result, nyttRekord: nytt, coins, finishedAt: FieldValue.serverTimestamp() });

    return { packId: pack.id, leaderboard: false, result, pb, nyttRekord: nytt, coins };
  });
}

/**
 * Ta bort en elev ur Hitta rätt! (admin/delete-student.mjs, arkitektur §4.3):
 * entry ur alla topplistor + omräknade ledare, pokaler, personbästa och försök.
 * @returns {Promise<{ boards: string[], attempts: number }>}
 */
export async function taBortElev(deps, uid) {
  const { db, FieldValue } = deps;
  const boards = await db.collection("hittaRattBoards").get();
  const meta = db.collection("hittaRattMeta").doc("ledare");
  const andrade = [];
  for (const b of boards.docs) {
    if (!b.data().entries?.[uid]) continue;
    await db.runTransaction(async (tx) => {
      const [snap, metaSnap] = await Promise.all([tx.get(b.ref), tx.get(meta)]);
      const d = snap.data() || {};
      const entries = { ...(d.entries || {}) };
      delete entries[uid];
      const leaders = ledare(entries, d.typ);
      tx.set(b.ref, { ...d, entries, leaders, updatedAt: FieldValue.serverTimestamp() });
      const packsFore = (metaSnap.exists && metaSnap.data().packs) || {};
      const post = { uids: leaders, titel: d.titel || b.id, typ: d.typ };
      tx.set(meta, { packs: { [b.id]: post }, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
      skrivPokaler(tx, deps, b.id, packsFore, { ...packsFore[b.id], ...post });
    });
    andrade.push(b.id);
  }
  const forsok = await db.collection("hittaRattAttempts").where("uid", "==", uid).get();
  const batch = db.batch();
  forsok.docs.forEach((d) => batch.delete(d.ref));
  batch.delete(db.collection("hittaRattBest").doc(uid));
  batch.delete(db.collection("hittaRattPokaler").doc(uid));
  await batch.commit();
  return { boards: andrade, attempts: forsok.size };
}

/**
 * Transaktionsdelen av stangTopplista (arkitektur §11.5): läser topplistan och
 * ledarna och raderar dem. Firestore kräver alla läsningar före första
 * skrivningen – anroparen gör sina EGNA läsningar före och skrivningar efter.
 * @returns {Promise<boolean>} fanns något att ta bort
 */
export async function stangTopplistaTx(tx, deps, packId) {
  const { db, FieldValue } = deps;
  const board = db.collection("hittaRattBoards").doc(packId);
  const meta = db.collection("hittaRattMeta").doc("ledare");
  const [b, m] = await Promise.all([tx.get(board), tx.get(meta)]);
  const iMeta = m.exists && !!m.data().packs?.[packId];
  if (b.exists) tx.delete(board);
  if (iMeta) {
    tx.set(meta, { packs: { [packId]: FieldValue.delete() }, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
    skrivPokaler(tx, deps, packId, m.data().packs, null);
  }
  return b.exists || iMeta;
}

/**
 * Stäng av ett packs skoltopplista (epic 2/2-toggle, arkitektur §4.3):
 * hittaRattBoards/{packId} raderas och hittaRattMeta/ledare.packs.{packId}
 * tas bort i samma transaktion. Ett andra anrop är en no-op.
 * @returns {Promise<{ fanns: boolean }>}
 */
export async function stangTopplista(deps, packId) {
  if (typeof packId !== "string" || !/^[a-z0-9-]{1,60}$/.test(packId)) throw new HrFel("invalid-argument", "Okänd karta.");
  return deps.db.runTransaction(async (tx) => ({ fanns: await stangTopplistaTx(tx, deps, packId) }));
}
