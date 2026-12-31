// ============================================================================
// Regel-tester: dekormat man kan äta (#925, epic Köket, docs/DATAMODELL.md).
// ----------------------------------------------------------------------------
//   studentData.matTugg = { <rätt-id>: 1|2|3 } (saknas = hel). Ägaren tar EN
//   tugga i taget: hel → 1 → 2 → 3, och fjärde tuggan tar bort nyckeln (och
//   placeringen, i samma skrivning – data-room.js sparaMatTugga). Allt annat
//   nekas: hoppa över, backa, andra värden/nycklar, en rätt man inte äger, och
//   en klasskamrat som tittar in (läser) men försöker äta. Orelaterade
//   skrivningar (mynt, rummet) går som förut även med ett halvätet fat.
// Körs av `npm run test:rules` (kräver emulatorn).
// ============================================================================

import { after, before, beforeEach, describe, it } from "node:test";
import { assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { doc, getDoc, setDoc, updateDoc, deleteField, increment } from "firebase/firestore";
import { createRollerEnv, seedRoller } from "./helpers/roller-env.js";

let env;

before(async () => {
  env = await createRollerEnv("pluggportalen-rules-test-dekormat-925");
});
after(async () => {
  if (env?.testEnv) await env.testEnv.cleanup();
});

const AGT = ["mat-tarta", "mat-pizza", "matbord"];
beforeEach(async () => {
  await env.testEnv.clearFirestore();
  await seedRoller(env);
  await env.seed(async (db) => {
    // e4a: hel tårta + pizza på 2/4 (steg 2), ställda i grundrummet.
    await setDoc(doc(db, "studentData", "e4a"), {
      coins: 40, ownedItems: AGT, matTugg: { "mat-pizza": 2 },
      room: { placements: { matbord: { x: 50, y: 80 }, "mat-tarta": { x: 48, y: 62 }, "mat-pizza": { x: 60, y: 62 } } },
    });
    // e4b: ingen dekormat alls, ingen matTugg.
    await setDoc(doc(db, "studentData", "e4b"), { coins: 10, ownedItems: ["matbord"], room: { placements: {} } });
  });
});

const sd = (db, uid) => doc(db, "studentData", uid);
const ega = () => sd(env.elev("e4a"), "e4a");
/** Precis det klienten skriver (data-room.js sparaMatTugga). */
const tugga = (id, steg) => ({ [`matTugg.${id}`]: steg });
const uppAten = (id, placements) => ({ [`matTugg.${id}`]: deleteField(), "room.placements": placements });

describe("studentData.matTugg – dekormatens tuggsteg (#925)", () => {
  it("ägaren tar fyra tuggor: hel → 1 → 2 → 3 → uppäten (nyckel + placering bort i samma skrivning)", async () => {
    await assertSucceeds(updateDoc(ega(), tugga("mat-tarta", 1)), "hel → 3/4");
    await assertSucceeds(updateDoc(ega(), tugga("mat-tarta", 2)), "3/4 → 1/2");
    await assertSucceeds(updateDoc(ega(), tugga("mat-tarta", 3)), "1/2 → 1/4");
    await assertSucceeds(updateDoc(ega(), uppAten("mat-tarta", { matbord: { x: 50, y: 80 }, "mat-pizza": { x: 60, y: 62 } })), "1/4 → lådan");
    const d = (await getDoc(sd(env.admin(), "e4a"))).data();
    if ("mat-tarta" in d.matTugg || "mat-tarta" in d.room.placements) throw new Error("tårtan ska vara hel i lådan");
    // Och den kan ställas ut och ätas igen.
    await assertSucceeds(updateDoc(ega(), { "room.placements.mat-tarta": { x: 40, y: 60 } }));
    await assertSucceeds(updateDoc(ega(), tugga("mat-tarta", 1)), "en ny omgång börjar på hel");
  });
  it("första tuggan på en elev utan matTugg-fält, och en tugga på en andra rätt bredvid", async () => {
    await env.seed((db) => updateDoc(sd(db, "e4b"), { ownedItems: ["matbord", "mat-kakor"] }));
    await assertSucceeds(updateDoc(sd(env.elev("e4b"), "e4b"), tugga("mat-kakor", 1)), "inget matTugg innan");
    await assertSucceeds(updateDoc(ega(), tugga("mat-pizza", 3)), "pizzan 2 → 3, tårtan orörd");
    await assertSucceeds(updateDoc(ega(), { "matTugg.mat-pizza": 3, "matTugg.mat-tarta": 1 }), "pizzan oförändrad + tårtan ett steg");
  });
  it("hoppa över steg nekas", async () => {
    await assertFails(updateDoc(ega(), tugga("mat-tarta", 2)), "hel → 2");
    await assertFails(updateDoc(ega(), tugga("mat-tarta", 3)), "hel → 3");
    await assertFails(updateDoc(ega(), tugga("mat-pizza", 4)), "2 → 4");
    await assertFails(updateDoc(ega(), { "matTugg.mat-pizza": increment(2) }), "+2");
    await assertFails(updateDoc(ega(), uppAten("mat-pizza", { matbord: { x: 50, y: 80 } })), "uppäten redan på steg 2");
  });
  it("backa nekas – ingen återställning av en halväten rätt", async () => {
    await assertFails(updateDoc(ega(), tugga("mat-pizza", 1)), "2 → 1");
    await assertFails(updateDoc(ega(), tugga("mat-pizza", 0)), "2 → 0");
    await assertFails(updateDoc(ega(), { "matTugg.mat-pizza": deleteField() }), "2 → hel");
    await assertFails(updateDoc(ega(), { matTugg: deleteField() }), "hela fältet bort");
    await assertFails(updateDoc(ega(), { matTugg: {} }), "tom karta");
    await assertFails(setDoc(ega(), { coins: 40, ownedItems: AGT, room: { placements: {} } }), "skriv över dokumentet utan matTugg");
  });
  it("andra fält och värden nekas: främmande nycklar, fel typ, decimaltal, text, nästlat", async () => {
    for (const v of ["1", 1.5, null, true, { steg: 1 }, -1]) {
      await assertFails(updateDoc(ega(), tugga("mat-tarta", v)), `värdet ${JSON.stringify(v)}`);
    }
    await assertFails(updateDoc(ega(), tugga("matbord", 1)), "en möbel är ingen dekormat");
    await assertFails(updateDoc(ega(), tugga("mat-tarta#2", 1)), "en placerings-nyckel med #");
    await assertFails(updateDoc(ega(), { "matTugg.mat-tarta": 1, "matTugg.extra": 1 }), "extra nyckel bredvid en giltig tugga");
    await assertFails(updateDoc(ega(), { matTugg: ["mat-tarta"] }), "lista i stället för karta");
    await assertFails(updateDoc(ega(), { matTugg: 3 }), "tal i stället för karta");
    await assertFails(updateDoc(sd(env.elev("e4b"), "e4b"), { matTugg: { "mat-kakor": 1 } }), "en rätt e4b inte äger");
  });
  it("en rätt man inte äger går inte att äta", async () => {
    await assertFails(updateDoc(ega(), tugga("mat-glass", 1)), "glassen ägs inte");
    await assertFails(updateDoc(sd(env.elev("e4b"), "e4b"), tugga("mat-tarta", 1)), "e4b äger ingen tårta");
    await assertFails(updateDoc(ega(), { ownedItems: ["matbord", "mat-tarta"], "matTugg.mat-pizza": 3 }), "pizzan ägs inte längre");
  });
  it("klasskamraten ser steget (läser) men kan inte äta; en elev i en annan klass läser inte; årskurskontot inte heller; admin får", async () => {
    await assertFails(getDoc(sd(env.elev("e5a"), "e4a")));
    await env.seed((db) => updateDoc(doc(db, "students", "e4b"), { classIds: ["4b", "4a"] }));
    const kamrat = env.elev("e4b");
    const las = await assertSucceeds(getDoc(sd(kamrat, "e4a")));
    if (las.data().matTugg["mat-pizza"] !== 2) throw new Error("besökaren ska se pizzan på steg 2");
    await assertFails(updateDoc(sd(kamrat, "e4a"), tugga("mat-tarta", 1)), "kamraten tar en tugga");
    await assertFails(updateDoc(sd(kamrat, "e4a"), tugga("mat-pizza", 3)), "kamraten tar en tugga av pizzan");
    await assertFails(updateDoc(sd(kamrat, "e4a"), uppAten("mat-pizza", {})), "kamraten äter upp");
    await assertFails(updateDoc(sd(env.ak4(), "e4a"), tugga("mat-tarta", 1)), "årskurskontot");
    await assertSucceeds(updateDoc(sd(env.admin(), "e4a"), { "matTugg.mat-pizza": deleteField() }), "admin (förbi reglerna)");
  });
  it("orelaterade skrivningar fungerar som förut med ett halvätet fat i dokumentet", async () => {
    await assertSucceeds(updateDoc(ega(), { coins: 41 }), "mynt");
    await assertSucceeds(updateDoc(ega(), { "room.placements": { matbord: { x: 30, y: 80 }, "mat-pizza": { x: 33, y: 60 } } }), "flytta och lägga tårtan i lådan med 🗑️");
    await assertSucceeds(updateDoc(ega(), { "extraRooms.0.placements": { "mat-tarta": { x: 50, y: 60 } } }), "ställa tårtan i ett annat rum");
    await assertSucceeds(updateDoc(ega(), { "matTugg.mat-pizza": 2 }), "oförändrat steg");
  });
});
