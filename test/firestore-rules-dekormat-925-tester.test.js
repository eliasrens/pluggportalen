// ============================================================================
// Tester #925 – försök knäcka matTuggOk (dekormatens tuggsteg) mot emulatorn.
// ----------------------------------------------------------------------------
// Komplement till firestore-rules-dekormat-925.test.js: andra skrivvägar
// (setDoc/merge, create), andra roller (gammal lärare, årskurskonto, annan
// elev med merge), alla tio rätterna i samma skrivning (1000-uttrycksgränsen)
// och de kända gränserna (reglerna prövar INTE placeringen – se "dokumenterat").
// Körs av `npm run test:rules` (kräver emulatorn).
// ============================================================================

import { after, before, beforeEach, describe, it } from "node:test";
import { assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { doc, getDoc, setDoc, updateDoc, deleteField } from "firebase/firestore";
import { createRollerEnv, seedRoller } from "./helpers/roller-env.js";

let env;
before(async () => {
  env = await createRollerEnv("pluggportalen-rules-test-dekormat-925-tester");
});
after(async () => {
  if (env?.testEnv) await env.testEnv.cleanup();
});

const ALLA = ["mat-kakor", "mat-bullar", "mat-glass", "mat-frukt", "mat-mackor",
  "mat-pannkakor", "mat-soppa", "mat-tacos", "mat-pizza", "mat-tarta"];
const AGT = ["matbord", ...ALLA];

beforeEach(async () => {
  await env.testEnv.clearFirestore();
  await seedRoller(env);
  await env.seed(async (db) => {
    await setDoc(doc(db, "studentData", "e4a"), {
      coins: 40, ownedItems: AGT, matTugg: { "mat-pizza": 3, "mat-kakor": 1 },
      room: { placements: { matbord: { x: 50, y: 80 }, "mat-tarta": { x: 48, y: 62 }, "mat-pizza": { x: 60, y: 62 } } },
    });
    await setDoc(doc(db, "studentData", "e4b"), { coins: 10, ownedItems: ["matbord"], room: { placements: {} } });
  });
});

const sd = (db, uid) => doc(db, "studentData", uid);
const ega = () => sd(env.elev("e4a"), "e4a");
const las = async () => (await getDoc(sd(env.admin(), "e4a"))).data();

describe("#925 tester – andra skrivvägar och roller", () => {
  it("setDoc merge: en giltig tugga går, ett hopp nekas, en tom karta (= byt ut kartan) nekas", async () => {
    await assertSucceeds(setDoc(ega(), { matTugg: { "mat-tarta": 1 } }, { merge: true }), "merge hel → 1");
    await assertFails(setDoc(ega(), { matTugg: { "mat-glass": 2 } }, { merge: true }), "merge hel → 2");
    // En tom karta i en merge ERSÄTTER fältet (kakorna 1 → hel) – ska nekas.
    await assertFails(setDoc(ega(), { matTugg: {} }, { merge: true }), "merge {} nollställer kakorna");
    const d = await las();
    if (d.matTugg["mat-pizza"] !== 3 || d.matTugg["mat-tarta"] !== 1 || d.matTugg["mat-kakor"] !== 1) throw new Error(JSON.stringify(d.matTugg));
  });
  it("setDoc utan merge: behålla matTugg exakt går, byta ut kartan mot en lägre nekas", async () => {
    const d = await las();
    await assertSucceeds(setDoc(ega(), { ...d, coins: 41 }), "hela dokumentet, matTugg oförändrad");
    await assertFails(setDoc(ega(), { ...d, matTugg: { "mat-pizza": 1, "mat-kakor": 1 } }), "pizzan 3 → 1 via setDoc");
    await assertFails(setDoc(ega(), { ...d, matTugg: { "mat-pizza": 3 } }), "kakorna 1 → hel via setDoc");
    await assertFails(setDoc(ega(), { coins: 40, ownedItems: AGT, room: d.room }), "hela matTugg bort via setDoc (kakor på 1)");
  });
  it("create: första dokumentet med matTugg 1 går, 2/3 nekas", async () => {
    await env.seed((db) => import("firebase/firestore").then(({ deleteDoc }) => deleteDoc(sd(db, "e4b"))));
    const b = sd(env.elev("e4b"), "e4b");
    await assertFails(setDoc(b, { ownedItems: ["mat-glass"], matTugg: { "mat-glass": 3 } }), "create på steg 3");
    await assertFails(setDoc(b, { ownedItems: ["mat-glass"], matTugg: { "mat-glass": 2 } }), "create på steg 2");
    await assertFails(setDoc(b, { ownedItems: [], matTugg: { "mat-glass": 1 } }), "create, inte ägd");
    await assertSucceeds(setDoc(b, { ownedItems: ["mat-glass"], matTugg: { "mat-glass": 1 } }), "create steg 1");
  });
  it("andra roller kan inte äta: annan elev (merge), årskurskonto, utloggad (gammal lärare = admin)", async () => {
    await assertFails(setDoc(sd(env.elev("e4b"), "e4a"), { matTugg: { "mat-tarta": 1 } }, { merge: true }), "kamrat merge");
    await assertFails(updateDoc(sd(env.elev("e4b"), "e4a"), { "matTugg.mat-pizza": deleteField() }), "kamrat äter upp pizzan");
    // Ett gammalt lärarkonto (inga roll-claims) räknas som admin under övergången
    // (isLegacyTeacher, #678) och går förbi reglerna – som för alla studentData-fält.
    await assertSucceeds(updateDoc(sd(env.gammal(), "e4a"), { "matTugg.mat-tarta": 1 }), "gammal lärare = admin (övergång)");
    await assertFails(updateDoc(sd(env.ak4(), "e4a"), { "matTugg.mat-pizza": deleteField() }), "årskurskonto");
    await assertFails(updateDoc(sd(env.testEnv.unauthenticatedContext().firestore(), "e4a"), { "matTugg.mat-tarta": 1 }), "utloggad");
  });
  it("blandat i samma skrivning: en giltig + en ogiltig ändring nekas", async () => {
    await assertFails(updateDoc(ega(), { "matTugg.mat-tarta": 1, "matTugg.mat-kakor": 3 }), "tårta +1, kakor +2");
    await assertFails(updateDoc(ega(), { "matTugg.mat-pizza": deleteField(), "matTugg.mat-kakor": deleteField() }), "pizza uppäten + kakor bort från 1");
    await assertFails(updateDoc(ega(), { "matTugg.mat-tarta": 1, "matTugg.mat-kakor": 0 }), "kakor 1 → 0");
  });
  it("1000-uttrycksgränsen: alla tio rätter ett steg samtidigt går (ingen falsk nekan)", async () => {
    const u = {};
    for (const id of ALLA) u[`matTugg.${id}`] = id === "mat-pizza" ? deleteField() : id === "mat-kakor" ? 2 : 1;
    await assertSucceeds(updateDoc(ega(), u), "tio ändrade nycklar");
    const d = await las();
    if (Object.keys(d.matTugg).length !== 9 || d.matTugg["mat-kakor"] !== 2) throw new Error(JSON.stringify(d.matTugg));
  });
});

describe("#925 tester – dokumenterat: reglerna prövar inte placeringen", () => {
  // Spec: "the owner may ... remove when eaten up". Reglerna ser bara steget,
  // inte rummet. Dessa är TILLÅTNA idag; ofarligt (inget tappas, inga mynt),
  // men noteras i rapporten.
  it("nyckeln bort på steg 3 men placeringen kvar i rummet → tillåtet (rätten blir hel i rummet)", async () => {
    await assertSucceeds(updateDoc(ega(), { "matTugg.mat-pizza": deleteField() }));
    if ("mat-pizza" in (await las()).matTugg) throw new Error("borta");
  });
  it("tugga en ägd rätt som inte står i något rum (ligger i lådan) → tillåtet", async () => {
    await assertSucceeds(updateDoc(ega(), { "matTugg.mat-glass": 1 }));
  });
  it("ta bort placeringen och behålla rätten (🗑️) → tillåtet, steget följer med", async () => {
    await assertSucceeds(updateDoc(ega(), { "room.placements": { matbord: { x: 50, y: 80 }, "mat-tarta": { x: 48, y: 62 } } }));
    if ((await las()).matTugg["mat-pizza"] !== 3) throw new Error("steget ska vara kvar");
  });
});
