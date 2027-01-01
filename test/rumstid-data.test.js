// Rumstid per klass (#1023): det som skrivs och läses i classes/{id}.
// Kör: node --test test/rumstid-data.test.js
import { test } from "node:test";
import assert from "node:assert/strict";
import { installeraMinnesFirestore } from "./helpers/minnes-firestore-loader.js";

const fs = await installeraMinnesFirestore();
const { sparaRumstid, lasRumstid } = await import("../src/data-class-rumstid.js");
const ref = fs.doc(fs.db, "classes/4a");

test("sparaRumstid skriver bara fältet rumstid, som en bool", async () => {
  await fs.setDoc(ref, { name: "4A", studentIds: ["e1"] });
  for (const pa of [true, false]) {
    await sparaRumstid("4a", pa);
    assert.deepEqual((await fs.getDoc(ref)).data(), { name: "4A", studentIds: ["e1"], rumstid: pa });
  }
});

test("lasRumstid: bara exakt true är på, och en server som inte svarar ger ett fel", async () => {
  for (const [v, pa] of [[true, true], [false, false], ["true", false]]) {
    await fs.setDoc(ref, { name: "4A", rumstid: v });
    assert.equal(await lasRumstid("4a"), pa);
  }
  await assert.rejects(lasRumstid("4a", 0), /inget svar/);
});
