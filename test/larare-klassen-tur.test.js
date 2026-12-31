// ============================================================================
// Klassen (#995): klassens listor och kartor skrivs hela, så sparningarna går i tur och ordning.
// Körs mot förhandsvisningarnas minnes-Firestore med 20 ms per svar; i webbläsaren:
// admin/qa-mina-klasser-e2e.mjs.
// Ren Node: node --test test/larare-klassen-tur.test.js
// ============================================================================

import { before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { installeraMinnesFirestore } from "./helpers/minnes-firestore-loader.js";

const fs = await installeraMinnesFirestore();
const { iTur } = await import("../src/larare-klassen/tur.js");
const { sparaAnpassning, sparaElevModuler } = await import("../src/matchdagen/md-inst-data.js");
const { andraKlassensElever } = await import("../src/teacher-class-accounts.js");

const MD = ["matchdagen"];
const klass = async (falt) => {
  await fs.setDoc(fs.doc(fs.db, "classes/tur"), falt);
  return { id: "tur", ...structuredClone(falt) };
};

describe("två sparningar samtidigt", () => {
  before(() => (globalThis.__ppStub.fordrojning = 20));
  it("Matchdagen för en elev och för valda elever: båda finns kvar", async () => {
    const cls = await klass({ studentIds: ["hugo", "ines", "jonas"] });
    await Promise.all([
      iTur(cls, () => sparaAnpassning(cls, "hugo", { pa: true, inst: null })),
      iTur(cls, () => sparaElevModuler(cls, ["ines", "jonas"], true)),
    ]);
    assert.deepEqual(fs.las("classes/tur").elevModuler, { hugo: MD, ines: MD, jonas: MD });
    assert.deepEqual(cls.elevModuler, { hugo: MD, ines: MD, jonas: MD });
  });
  it("två elever tas ur klassen och en läggs till: listan stämmer", async () => {
    const cls = await klass({ studentIds: ["a", "b", "c"] });
    const utan = (x) => (ids) => ids.filter((id) => id !== x);
    await Promise.all([andraKlassensElever(cls, utan("a")), andraKlassensElever(cls, utan("b")), andraKlassensElever(cls, (ids) => [...ids, "d"])]);
    assert.deepEqual(fs.las("classes/tur").studentIds, ["c", "d"]);
    assert.deepEqual(cls.studentIds, ["c", "d"]);
  });
  it("går en sparning fel körs nästa ändå, på det som faktiskt är sparat", async () => {
    const cls = await klass({ studentIds: ["a", "b"] });
    const [fel] = await Promise.allSettled([andraKlassensElever(cls, () => { throw new Error("nej"); }), andraKlassensElever(cls, (ids) => ids.filter((id) => id !== "b"))]);
    assert.equal(fel.status, "rejected");
    assert.deepEqual(fs.las("classes/tur").studentIds, ["a"]);
  });
});

it("ingen under Klassen skriver elevModuler, enabledModules, studentIds eller schemat utanför kön", () => {
  const src = new URL("../src/", import.meta.url);
  const filer = [...["", "larare-klassen/", "matchdagen/larare/"].flatMap((d) => readdirSync(new URL(d, src)).filter((f) => f.endsWith(".js")).map((f) => d + f))]
    .filter((f) => !/^data|^teacher-classes-create/.test(f)); // Admin → Skapa klass: klassen finns inte än
  for (const f of filer) {
    readFileSync(new URL(f, src), "utf8").split("\n").forEach((rad, i, alla) => {
      if (/\b(sparaAnpassning|sparaElevModuler|sparaKlassPa|sparaKlass|setClassStudents|setClassHiddenModules|setClassSchema)\(/.test(rad) && !/^\s*(\/\/|\*)/.test(rad)) {
        assert.match(alla.slice(Math.max(0, i - 3), i + 1).join("\n"), /iTur\(cls|klassensTur\(cls/, `${f}:${i + 1}`);
      }
    });
  }
});
