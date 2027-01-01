// ============================================================================
// Regel-tester: 3D-rummets uppgifter (#1009, docs/DATAMODELL.md `tre`).
// ----------------------------------------------------------------------------
// 3D-rummet behöver ingen ny regel: eleven får redan skriva sitt eget rum. Testerna
// visar det med precis de fältvägar src/rum3d/ skriver, att en maträtt som äts upp i 3D
// går igenom matTuggOk utan att placements rörs, och att ingen annan kan skriva.
// Körs av `npm run test:rules` (kräver emulatorn).
// ============================================================================

import { after, before, beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import { assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { deleteField, doc, getDoc, setDoc, updateDoc } from "firebase/firestore";
import { installeraFirebaseStubbe } from "./helpers/firebase-stub-loader.js";
import { createRollerEnv, seedRoller } from "./helpers/roller-env.js";
import { MAT_VAROR } from "../src/mat-katalog.js";

let env;
before(async () => { env = await createRollerEnv("pluggportalen-rules-test-rum3d"); });
after(async () => { if (env?.testEnv) await env.testEnv.cleanup(); });

const START = {
  coins: 40, ownedItems: ["soffa", "mat-tarta", "rum-2"], matTugg: { "mat-tarta": 2 },
  room: { placements: { "mat-tarta": { x: 48, y: 62 } }, paletteId: "mynta" },
  brakdrake: { id: "d1", level: 3, name: "Gnista", stowed: false, room: 0 },
};
beforeEach(async () => {
  await env.testEnv.clearFirestore();
  await seedRoller(env);
  await env.seed((db) => setDoc(doc(db, "studentData", "e4a"), START));
});
const sd = (uid) => doc(env.elev(uid), "studentData", "e4a");

describe("room.tre och extraRooms.<n>.tre (#1009)", () => {
  it("eleven ställer ut, flyttar mellan rum och lägger i lådan; alla andra fält är kvar", async () => {
    await assertSucceeds(updateDoc(sd("e4a"), { "room.tre.saker.soffa#2": { x: 1, z: 0, r: 0 }, "room.tre.djur.brakdraken": { x: 0, z: 0 }, "room.tre.djur.hund#abc": { x: 0, z: 0 }, "room.tre.v": 1, "room.tre.golv": "rutigt" }));
    await assertSucceeds(updateDoc(sd("e4a"), { "room.tre.saker.soffa#2": deleteField(), "extraRooms.0.tre.saker.soffa#2": { vagg: 1, u: 0, y: 1 }, "extraRooms.0.tre.v": 1 }));
    const { extraRooms, room: { tre, ...room }, ...resten } = (await getDoc(sd("e4a"))).data();
    assert.deepEqual(tre, { v: 1, golv: "rutigt", saker: {}, djur: { brakdraken: { x: 0, z: 0 }, "hund#abc": { x: 0, z: 0 } } });
    assert.deepEqual(extraRooms, { 0: { tre: { v: 1, saker: { "soffa#2": { vagg: 1, u: 0, y: 1 } } } } });
    assert.deepEqual({ ...resten, room }, START);
  });

  it("den sista tuggan i 3D: ett steg i taget, placements står kvar", async () => {
    const uppAten = { "matTugg.mat-tarta": deleteField(), "room.tre.saker.mat-tarta": deleteField() };
    await assertSucceeds(updateDoc(sd("e4a"), { "room.tre.saker.mat-tarta": { x: 0, z: 0, r: 0 }, "room.tre.v": 1 }));
    await assertFails(updateDoc(sd("e4a"), uppAten), "från steg 2");
    await assertSucceeds(updateDoc(sd("e4a"), { "matTugg.mat-tarta": 3 }));
    await assertSucceeds(updateDoc(sd("e4a"), uppAten));
    const efter = (await getDoc(sd("e4a"))).data();
    assert.deepEqual([efter.matTugg, efter.room.tre.saker, efter.room.placements], [{}, {}, START.room.placements]);
  });

  it("alla tio rätter: de fyra skrivningar som E ger går igenom, och placements är identisk (#1019)", async () => {
    installeraFirebaseStubbe(); // bara SDK:n från CDN byts ut. Skrivningarna går till emulatorn
    const { BORT, tugga } = await import("../src/rum3d/rum-andra.js");
    await (await import("../src/art-items.js")).loadCollectionArt();
    const ratter = MAT_VAROR.map((v) => v.id);
    const placements = { soffa: { x: 20, y: 70, rot: 1 }, ...Object.fromEntries(ratter.map((id, i) => [id, { x: 10 + i, y: 60 }])) };
    const saker = Object.fromEntries(ratter.map((id, i) => [id, { x: -3 + i * 0.5, z: 0, r: 0 }]));
    let nu = { coins: 40, ownedItems: ["soffa", ...ratter], room: { placements, paletteId: "mynta", tre: { v: 1, saker } }, extraRooms: { 0: { placements: { soffa: { x: 1, y: 70 } } } } };
    await env.seed((db) => setDoc(doc(db, "studentData", "e4a"), nu));
    const { extraRooms } = nu;
    for (const id of ratter) for (const steg of [1, 2, 3, 4]) {
      const svar = tugga(nu, { id });
      assert.equal(svar.steg, steg, id);
      await assertSucceeds(updateDoc(sd("e4a"), Object.fromEntries(Object.entries(svar.patch).map(([vag, v]) => [vag, v === BORT ? deleteField() : v]))));
      nu = (await getDoc(sd("e4a"))).data();
      assert.equal(nu.matTugg[id], steg === 4 ? undefined : steg, id);
      assert.equal(Object.hasOwn(nu.room.tre.saker, id), steg < 4, id);
      assert.deepEqual([nu.room.placements, nu.extraRooms], [placements, extraRooms], `${id} ${steg}`);
    }
    assert.deepEqual([nu.matTugg, nu.room.tre.saker], [{}, {}]);
  });

  it("en klasskamrat och en utloggad kan inte ändra rummet", async () => {
    await assertFails(updateDoc(sd("e4b"), { "room.tre.golv": "rutigt" }));
    await assertFails(updateDoc(doc(env.unauth(), "studentData", "e4a"), { "room.tre.golv": "rutigt" }));
  });
});
