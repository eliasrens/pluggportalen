// Kartmästare-pokalerna i huset (src/hitta-ratt/hr-pokal-rum.js) mot en Firestore i
// minnet: vad som ritas och vilka placeringar som städas när elevens pokaldokument
// finns, är tomt eller saknas.
// Kör: node --test test/hitta-ratt-pokal-rum.test.js

import assert from "node:assert/strict";
import { test } from "node:test";
import { installeraMinnesFirestore } from "./helpers/minnes-firestore-loader.js";

const fs = await installeraMinnesFirestore();
const { laddaHusPokaler } = await import("../src/hitta-ratt/hr-pokal-rum.js");

const KARTA = "hrpokal-sverige-stader";
const TAPPAD = "hrpokal-europa-lander-20";
const SCHACK = "hrpokal-schack-damen";
const rum = () => [{ [KARTA]: { x: 1, y: 2 }, [TAPPAD]: { x: 3, y: 4 }, [SCHACK]: { x: 5, y: 6 }, soffa: { x: 7, y: 8 } }];
const post = { titel: "Sveriges städer", typ: "point" };
const schack = { pokaler: { damen: 1 } };

const pokaler = (uid, packs) => fs.setDoc(fs.doc(fs.db, "hittaRattPokaler", uid), { packs });

test("dokumentet finns: elevens kartor och schackpokalen ritas, en tappad karta städas", async () => {
  await pokaler("alma", { "sverige-stader": post });
  const r = rum();
  const res = await laddaHusPokaler({ uid: "alma", rum: r, schack });
  assert.deepEqual([...res.pokaler.keys()].sort(), [SCHACK, KARTA].sort());
  assert.equal(res.pokaler.get(KARTA).namn, "Kartmästare – Skolrekord Sveriges städer");
  assert.deepEqual(res.rensade, [0]);
  assert.deepEqual(Object.keys(r[0]), [KARTA, SCHACK, "soffa"]);
});

test("tomt packs: alla kartor är tappade, schackpokalen står kvar", async () => {
  await pokaler("clara", {});
  const r = rum();
  await laddaHusPokaler({ uid: "clara", rum: r, schack });
  assert.deepEqual(Object.keys(r[0]), [SCHACK, "soffa"]);
});

test("inget dokument: kartornas placeringar rörs inte, schackpokalen ritas och städas som vanligt", async () => {
  const r = rum();
  const med = await laddaHusPokaler({ uid: "omar", rum: r, schack });
  assert.deepEqual([[...med.pokaler.keys()], med.rensade], [[SCHACK], []]);
  assert.deepEqual(r, rum());
  const utan = await laddaHusPokaler({ uid: "omar", rum: r });
  assert.deepEqual([utan.pokaler.size, utan.rensade], [0, [0]]);
  assert.deepEqual(Object.keys(r[0]), [KARTA, TAPPAD, "soffa"]);
});

test("en läsning per elev och hus, även för en klasskamrat", async () => {
  await pokaler("ines", { "sverige-stader": post });
  fs.nollstall();
  for (let i = 0; i < 3; i++) await laddaHusPokaler({ uid: "ines" });
  assert.equal((await laddaHusPokaler({ uid: "kim" })).pokaler.size, 0);
  assert.deepEqual(fs.rakna.logg, ["las hittaRattPokaler/ines", "las hittaRattPokaler/kim"]);
});
