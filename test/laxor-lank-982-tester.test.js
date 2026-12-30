// Testarens kantfall för läxlänken utan inloggning (#982), i samma rigg som
// laxor-lank-982.test.js: annan klass på en kvarlämnad länk, sista länken gäller,
// inplanterade och gamla mål genom hela inloggningen.
// Ren Node: node --test test/laxor-lank-982-tester.test.js

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const RIGG = fileURLToPath(new URL("./helpers/laxlank-rig.mjs", import.meta.url));
const kor = async (arg) => {
  const { stdout } = await promisify(execFile)(process.execPath, [RIGG, JSON.stringify(arg)], { timeout: 60_000, maxBuffer: 4e6 });
  const r = JSON.parse(stdout);
  return { ...r, sist: r.bilder.at(-1) };
};
const LANK = "#/elev/laxor?id=laxa-a";
const mal = (hash, alderMin = 0) => ({ session: { "pluggportalen.efterInloggning": JSON.stringify({ hash, agare: null, tid: Date.now() - alderMin * 60_000 }) } });

describe("läxlänken, testarens kantfall (#982)", () => {
  it("en kvarlämnad länk visar aldrig läxan för en elev i en annan klass", async () => {
    const r = await kor({ hash: "#/", lager: mal(LANK), steg: [["login", "cleo"]] });
    assert.deepEqual(r.sist, { hash: LANK, vy: "finns inte" });
    assert.ok(!r.spar.some((v) => v.startsWith("läxa:")));
  });
  it("två länkar före inloggningen: den sista gäller", async () => {
    const r = await kor({ hash: LANK, steg: [["ga", "#/elev/laxor"], ["login", "alva"]] });
    assert.deepEqual(r.sist, { hash: "#/elev/laxor", vy: "läxlistan" });
  });
  it("inplanterade adresser utanför elevsidorna och gamla mål ger huset", async () => {
    for (const l of [mal("https://ont.se"), mal("//ont.se"), mal("#//ont.se"), mal("#/larare/hem"), mal(LANK, 31)]) {
      const r = await kor({ hash: "#/", lager: l, steg: [["login", "alva"]] });
      assert.equal(r.sist.hash, "#/elev/hus", JSON.stringify(l));
      assert.deepEqual(r.lager.session, {});
    }
  });
});
