// ============================================================================
// Rolltabellen: elevens egna och lärarens dokument, lästa av varje konto.
// ----------------------------------------------------------------------------
// Klassens och skolans gemensamma dokument prövas i firestore-rules-konton och
// -egen-klass. Här prövas resten med samma konton (helpers/konton-env.js): varje
// dokument hör till eleven kompis i 4a, eller till en match i 4a som kompis är med
// i. Eleverna elev och bada är alltså samma klass, annan är en annan klass.
//
// Sista testet jämför med firestore.rules: en ny samling måste in i någon av de
// tre filerna.
//
// Körs via:  npm run test:rules
// ============================================================================

import { test, before, beforeEach, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { collection, collectionGroup, doc, getDoc, getDocs, setDoc } from "firebase/firestore";
import { KONTON, createKontonEnv, provaKonton, seedKonton } from "./helpers/konton-env.js";

let env;
before(async () => { env = await createKontonEnv("pluggportalen-rules-rolltabell"); });
beforeEach(async () => {
  await env.testEnv.clearFirestore();
  await seedKonton(env);
});
after(async () => { await env.testEnv.cleanup(); });

const MED_KLASSEN = ["ak4", "admin"]; // årskursläraren som har 4a, och admin
const LARARE = ["ak4", "ak5", "admin"];
const EGET = true;
const uid = "kompis";
const classId = "4a";

// [sökväg, lärarna som läser, läser kompis själv?, innehåll]
const ELEVENS = [
  ["studentCredentials/kompis", MED_KLASSEN, false, { username: uid }],
  ["studentData/kompis/lasresaAttempts/a1", MED_KLASSEN, EGET],
  ["studentData/kompis/ekvationsresa/state", MED_KLASSEN, EGET],
  ["studentData/kompis/ekvationsresaAttempts/t1", MED_KLASSEN, EGET],
  ["studentData/kompis/brakresa/state", MED_KLASSEN, EGET],
  ["studentData/kompis/brakresaRounds/r1", MED_KLASSEN, EGET],
  ["studentData/kompis/brakresaRewards/e1", MED_KLASSEN, EGET],
  ["studentData/kompis/brakresaHunts/d1", MED_KLASSEN, EGET],
  ["studentData/kompis/provMynt/p1", MED_KLASSEN, EGET],
  ["studentData/kompis/mmMynt/d1", MED_KLASSEN, EGET],
  ["studentData/kompis/myntDag/d1", MED_KLASSEN, EGET],
  ["matchdagenInst/kompis", MED_KLASSEN, EGET],
  ["matchdagen/kompis", MED_KLASSEN, EGET],
  ["matchdagen/kompis/matcher/m1", MED_KLASSEN, EGET],
  ["hittaRattAttempts/forsok-kompis-01", MED_KLASSEN, EGET, { uid }],
  ["hittaRattBest/kompis", MED_KLASSEN, EGET],
  ["liveClock/kompis", [], EGET],
];
const TAVLINGEN = [
  ["mathCompetitions/c1/answers/a1", MED_KLASSEN, EGET, { uid, classId }],
  ["mathCompetitions/c1/liveAnswers/a1", MED_KLASSEN, EGET, { uid, classId }],
  ["mathCompetitions/c1/studentStats/kompis", MED_KLASSEN, EGET, { uid, classId }],
];
const KLASSCENTRET = [
  ["classCenters/4a/expMembers/kompis", MED_KLASSEN, EGET],
  ["classCenters/4a/donations/d1", MED_KLASSEN, false, { uid }],
];
const PROV_OCH_LAXOR = [
  ["prov/pr1", LARARE, false, { createdBy: "ak4" }],
  ["provTillfallen/p1/privat/facit", MED_KLASSEN, false, { facit: {} }],
  ["provTillfallen/p1/svar/kompis", MED_KLASSEN, EGET, { elevId: uid, classId }],
  ["provTillfallen/p1/rattning/kompis", MED_KLASSEN, EGET, { elevId: uid, classId, aterlamnad: true }],
  ["laxor/l1/elev/kompis", MED_KLASSEN, EGET, { classId }],
  ["fragestunder/f1/svar/kompis", MED_KLASSEN, EGET, { classId }],
  ["brakresaRecommendations/r1", MED_KLASSEN, EGET, { studentId: uid, active: true }],
  ["brakresaSecrets/r1", [], false],
];
const PARTIER = [
  ["schackMynt/kompis", MED_KLASSEN, EGET],
  ["schackPartier/parti1", MED_KLASSEN, EGET, { vit: uid, svart: "motspelare", classId }],
  ["mdVanskap/match1", MED_KLASSEN, EGET, { spelare: [uid, "motspelare"], classId }],
  ["mdVanskap/match1/privat/kompis", MED_KLASSEN, EGET, { classId }],
  ["mdVanskap/match1/facit/kompis", MED_KLASSEN, false, { classId }],
  ["mdVanskapElev/kompis", MED_KLASSEN, EGET],
];
const LIVE = [
  ["answers/a1", MED_KLASSEN, EGET, { uid, classId }],
  ["players/kompis", MED_KLASSEN, EGET, { uid, classId, name: uid }],
  ["sbPrivate/snapshot", MED_KLASSEN, false],
  ["sbAnswers/1_kompis", MED_KLASSEN, EGET, { uid }],
  ["sbScores/1", MED_KLASSEN, EGET],
  ["grPlayers/kompis", MED_KLASSEN, EGET],
  ["grEvents/e1", MED_KLASSEN, EGET],
  ["grMeta/m1", MED_KLASSEN, EGET],
  ["grPrivate/snapshot", MED_KLASSEN, false],
  ["dkPlayers/kompis", MED_KLASSEN, EGET],
  ["dkEvents/e1", MED_KLASSEN, EGET],
  ["dkMeta/m1", MED_KLASSEN, EGET],
  ["dkSelf/kompis", [], EGET],
  ["dkSecret/kompis", [], false],
  ["dkPrivate/snapshot", MED_KLASSEN, false],
  ["msEvents/e1", MED_KLASSEN, false, { uid }],
  ["msPlayers/kompis", MED_KLASSEN, EGET],
  ["msPublic/questions", MED_KLASSEN, EGET],
  ["msPrivate/snapshot", MED_KLASSEN, false],
  ["msLas/4a", [], false],
  ["kgPlayers/kompis", MED_KLASSEN, EGET],
  ["kgSelf/kompis", [], EGET],
  ["kgSecret/kompis", [], false],
  ["kgEvents/e1", MED_KLASSEN, false, { uid }],
  ["kgPublic/questions", MED_KLASSEN, EGET],
  ["kgPrivate/snapshot", MED_KLASSEN, false],
  ["coinReceipts/kompis", MED_KLASSEN, EGET],
  ["counters/4a_0", MED_KLASSEN, false, { classId }],
].map(([stig, ...rest]) => [`liveSessions/s1/${stig}`, ...rest]);

// Dokumenten som reglerna slår upp för underdokumenten.
const GRUND = {
  "mathCompetitions/c1": { participatingClassIds: [classId] },
  "provTillfallen/p1": { classId, status: "oppet" },
  "laxor/l1": { classId, arkiverad: false },
  "fragestunder/f1": { classId, status: "oppen" },
  "liveSessions/s1": { format: "klassmatchen", status: "live", participatingClassIds: [classId] },
};

async function provaRader(rader) {
  await env.seed(async (db) => {
    for (const [stig, data] of Object.entries(GRUND)) await setDoc(doc(db, stig), data);
    for (const [stig, , , data = { x: 1 }] of rader) await setDoc(doc(db, stig), data);
  });
  const fel = [];
  for (const [stig, larare, eget] of rader) {
    const las = (db) => getDoc(doc(db, stig));
    await provaKonton(env, stig, las, larare).catch((e) => fel.push(`${stig}: ${e.message}`));
    await (eget ? assertSucceeds : assertFails)(las(env.som(uid)))
      .catch((e) => fel.push(`${stig}: kompis ${eget ? "ska få" : "ska nekas"}: ${e.message}`));
    // Som lista utan villkor: aldrig för elever, utloggade eller en lärare utan klassen.
    const samling = stig.slice(0, stig.lastIndexOf("/"));
    for (const konto of KONTON.filter((k) => k !== "ak4" && k !== "admin" && !larare.includes(k))) {
      await assertFails(getDocs(collection(env.som(konto), samling)))
        .catch((e) => fel.push(`${samling} som lista: ${konto} ska nekas: ${e.message}`));
    }
  }
  assert.deepEqual(fel, []);
}

test("elevens egna dokument: eleven själv, lärare med eleven och admin", () => provaRader(ELEVENS));
test("Mattematchens svar och statistik: eleven själv, lärare med klassen och admin", () => provaRader(TAVLINGEN));
test("Klasscentrets EXP per elev och gåvor: lärare med klassen och admin", () => provaRader(KLASSCENTRET));
test("prov, läxor, frågestunder och Bråkresan: eleven själv, lärare med klassen och admin", () => provaRader(PROV_OCH_LAXOR));
test("schackpartier och vänskapsmatcher: spelarna, lärare med klassen och admin", () => provaRader(PARTIER));
test("Live-matchens dokument: deltagaren, lärare med klassen och admin", () => provaRader(LIVE));

test("rättningen läses av eleven först när den är återlämnad", async () => {
  await env.seed(async (db) => {
    await setDoc(doc(db, "provTillfallen/p1"), GRUND["provTillfallen/p1"]);
    await setDoc(doc(db, "provTillfallen/p1/rattning/kompis"), { elevId: uid, classId, aterlamnad: false });
  });
  await provaKonton(env, "inte återlämnad", (db) => getDoc(doc(db, "provTillfallen/p1/rattning/kompis")), MED_KLASSEN);
  await assertFails(getDoc(doc(env.som(uid), "provTillfallen/p1/rattning/kompis")));
});

test("svar och rättning över alla samlingar utan villkor: bara admin", async () => {
  await env.seed(async (db) => {
    await setDoc(doc(db, "mathCompetitions/c1/answers/a1"), { uid, classId });
    await setDoc(doc(db, "provTillfallen/p1/rattning/kompis"), { elevId: uid, classId, aterlamnad: true });
  });
  const elever = KONTON.filter((k) => k !== "ak4" && k !== "admin");
  for (const samling of ["answers", "rattning"]) {
    for (const konto of elever) await assertFails(getDocs(collectionGroup(env.som(konto), samling)));
    await assertSucceeds(getDocs(collectionGroup(env.som("admin"), samling)));
  }
});

test("lärarkonton: kontot självt och admin; säsongen läses av alla", async () => {
  await provaKonton(env, "teacherAccounts", (db) => getDoc(doc(db, "teacherAccounts/ak4")), ["ak4", "admin"]);
  await provaKonton(env, "som lista", (db) => getDocs(collection(db, "teacherAccounts")), ["admin"]);
  await provaKonton(env, "config/season", (db) => getDoc(doc(db, "config/season")), KONTON);
});

// --- Fullständigheten -------------------------------------------------------------

/** Varje match-väg i reglerna, underdokumenten med hela vägen: laxor/{x}/elev/{y} blir laxor, *, elev, *. */
function vagarIReglerna() {
  const stack = [];
  const ut = [];
  for (const rad of readFileSync(new URL("../firestore.rules", import.meta.url), "utf8").split("\n")) {
    const m = rad.match(/^(\s*)match\s+(\/\S+)\s*\{/);
    if (!m) continue;
    while (stack.length && stack.at(-1).djup >= m[1].length) stack.pop();
    stack.push({ djup: m[1].length, vag: m[2] });
    const vag = stack.map((s) => s.vag).join("").replace("/databases/{database}/documents", "");
    if (vag) ut.push(vag.slice(1).replace(/\{[^}]*\}/g, "*"));
  }
  return ut;
}

test("varje samling i firestore.rules prövas med alla konton i någon av filerna", () => {
  const har = [...ELEVENS, ...TAVLINGEN, ...KLASSCENTRET, ...PROV_OCH_LAXOR, ...PARTIER, ...LIVE]
    .map(([stig]) => stig.split("/").map((del, i) => (i % 2 ? "*" : del)).join("/"));
  const vagar = vagarIReglerna();
  assert.ok(vagar.length > 90, `för få vägar hittades (${vagar.length})`);
  // Prövas i den här filens egna tester, eller i -konton och -egen-klass.
  const andra = [
    "teacherAccounts/*", "config/season", "*/answers/*", "*/rattning/*", "*",
    "subjects/*", "subjects/*/areas/*", "students/*", "studentData/*", "classes/*", "classProjections/*", "classProjects/*",
    "mathCompetitions/*", "mathCompetitions/*/scores/*", "mathCompetitions/*/classCounters/*", "mattematchKlass/*",
    "liveSessions/*", "liveSessions/*/grPublic/*", "liveSessions/*/dkPublic/*",
    "classCenters/*", "classCenters/*/expShards/*", "classCenters/*/fund/*", "classCenters/*/kassa/*",
    "classCenters/*/kassaHistorik/*", "classCenters/*/trophies/*", "classCenters/*/layout/*", "classCenters/*/layoutHistory/*",
    "hittaRattBoards/*", "hittaRattMeta/*", "hittaRattPokaler/*", "hittaRattPacks/*", "hittaRattBilder/*",
    "provTillfallen/*", "schackKlass/*", "mdLobby/*", "mdTopplista/*", "laxor/*", "fragestunder/*",
  ];
  const kanda = new Set([...har, ...andra]);
  assert.deepEqual(vagar.filter((v) => !kanda.has(v)), [], "nya samlingar utan rolltest");
  assert.deepEqual([...kanda].filter((v) => !vagar.includes(v)), [], "samlingar som inte finns i reglerna");
});
