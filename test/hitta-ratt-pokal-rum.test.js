// Kartmästare-pokalerna i huset (src/hitta-ratt/hr-pokal-rum.js) mot en Firestore i
// minnet: vilka pokaler eleven har när pokaldokumentet finns, är tomt eller saknas.
// Kör: node --test test/hitta-ratt-pokal-rum.test.js

import assert from "node:assert/strict";
import { test } from "node:test";
import { installeraMinnesFirestore } from "./helpers/minnes-firestore-loader.js";

const fs = await installeraMinnesFirestore();
const { laddaHusPokaler } = await import("../src/hitta-ratt/hr-pokal-rum.js");

const KARTA = "hrpokal-sverige-stader";
const SCHACK = "hrpokal-schack-damen";
const post = { titel: "Sveriges städer", typ: "point" };
const schack = { pokaler: { damen: 1 } };

const pokaler = (uid, packs) => fs.setDoc(fs.doc(fs.db, "hittaRattPokaler", uid), { packs });

test("dokumentet finns: elevens kartor först och sedan schackpokalen med sin ritning", async () => {
  await pokaler("alma", { "sverige-stader": post });
  const res = await laddaHusPokaler({ uid: "alma", schack });
  assert.deepEqual([...res.pokaler.keys()], [KARTA, SCHACK]);
  assert.equal(res.pokaler.get(KARTA).namn, "Kartmästare – Skolrekord Sveriges städer");
  assert.match(res.pokaler.get(SCHACK).ritning({}), /<svg/);
});

test("tomt packs och inget dokument: bara schackpokalen, och utan schack ingen alls", async () => {
  await pokaler("clara", {});
  for (const uid of ["clara", "omar"]) {
    assert.deepEqual([...(await laddaHusPokaler({ uid, schack })).pokaler.keys()], [SCHACK]);
    assert.equal((await laddaHusPokaler({ uid })).pokaler.size, 0);
  }
});

test("en läsning per elev och hus, även för en klasskamrat", async () => {
  await pokaler("ines", { "sverige-stader": post });
  fs.nollstall();
  for (let i = 0; i < 3; i++) await laddaHusPokaler({ uid: "ines" });
  assert.equal((await laddaHusPokaler({ uid: "kim" })).pokaler.size, 0);
  assert.deepEqual(fs.rakna.logg, ["las hittaRattPokaler/ines", "las hittaRattPokaler/kim"]);
});
