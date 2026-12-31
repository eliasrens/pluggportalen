// ============================================================================
// Läxlänken utan inloggning (#982). Hela appen körs i node (helpers/laxlank-rig.mjs),
// en process per sidladdning:
//   • utloggad → inloggningen → läxan; samma besked som förut när läxan saknas
//   • inloggad som laddar om ser aldrig inloggningen eller beskedet
//   • en annan elev får aldrig den förra elevens läxa, och målet används en gång
//   • målet kan bara vara en elevsida i appen (ui-grund.js)
// Ren Node: node --test test/laxor-lank-982.test.js
// ============================================================================

import { describe, it, beforeEach } from "node:test";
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
const LAXAN = { hash: LANK, vy: "läxa: Läs om havet" };
const PORTEN = { hash: "#/", vy: "inloggning" };
const spegel = (uid) => ({ local: { "pluggportalen.session": JSON.stringify({ studentId: uid, namn: uid, username: uid }) } });

describe("utloggad elev på en läxlänk", () => {
  it("ser inloggningen, aldrig beskedet, och kommer till läxan – en gång", async () => {
    const r = await kor({ hash: LANK, steg: [["login", "alva"], ["loggaUt"], ["login", "bo"]] });
    assert.deepEqual(r.bilder.slice(0, 3), [PORTEN, LAXAN, PORTEN]);
    assert.ok(!r.spar.includes("finns inte"));
    assert.equal(r.sist.hash, "#/elev/hus", "målet är använt");
  });
  it("laddar om porten före inloggningen: läxan ändå", async () => {
    const forst = await kor({ hash: LANK });
    const r = await kor({ hash: "#/", lager: forst.lager, steg: [["login", "alva"]] });
    assert.deepEqual(r.sist, LAXAN);
  });
  it("ny elev väljer figur först och får sedan läxan", async () => {
    const r = await kor({ hash: LANK, steg: [["login", "ny"], ["avatar"]] });
    assert.equal(r.bilder[1].vy, "avatarval");
    assert.deepEqual(r.sist, LAXAN);
  });
  it("ett konto som inte är klart får beskedet på porten, och nästa elev kommer till läxan", async () => {
    const r = await kor({ hash: LANK, steg: [["login", "utandokument"]] });
    assert.deepEqual(r.bilder, [PORTEN, PORTEN]);
    assert.equal(r.besked, "Kontot är inte klart. Säg till din lärare.");
    assert.equal(r.lager.local["pluggportalen.session"], undefined, "utloggad igen");
    const sen = await kor({ hash: LANK, steg: [["login", "utandokument"], ["login", "alva"]] });
    assert.deepEqual(sen.bilder, [PORTEN, PORTEN, LAXAN]);
    assert.ok(!sen.spar.includes("finns inte"));
  });
  it("läxlistan utan id går samma väg", async () => {
    const r = await kor({ hash: "#/elev/laxor", steg: [["login", "alva"]] });
    assert.deepEqual(r.bilder, [PORTEN, { hash: "#/elev/laxor", vy: "läxlistan" }]);
  });
});

describe("läxan saknas, är inte öppen eller hör till en annan klass: samma besked", () => {
  for (const [namn, id, elev] of [["borttagen", "borta", "alva"], ["inte öppen än", "laxa-dold", "alva"], ["annan klass", "laxa-a", "cleo"]]) {
    it(namn, async () => {
      const hash = `#/elev/laxor?id=${id}`;
      const besked = { hash, vy: "finns inte" };
      assert.deepEqual((await kor({ hash, inne: elev, lager: spegel(elev) })).bilder, [besked], "inloggad");
      assert.deepEqual((await kor({ hash, steg: [["login", elev]] })).bilder, [PORTEN, besked], "utloggad");
    });
  }
});

describe("inloggad elev", () => {
  it("som laddar om läxan ser aldrig inloggningen eller beskedet – inte heller utan spegel", async () => {
    for (const lager of [spegel("alva"), {}]) {
      const r = await kor({ hash: LANK, inne: "alva", lager });
      assert.deepEqual(r.bilder, [LAXAN]);
      assert.deepEqual([...new Set(r.spar)], ["laddar", LAXAN.vy]);
    }
  });
});

describe("sessionen har gått ut", () => {
  it("medan läxan är öppen: samma elev kommer tillbaka, en annan till huset", async () => {
    for (const [elev, hash] of [["alva", LANK], ["bo", "#/elev/hus"]]) {
      const r = await kor({ hash: LANK, inne: "alva", lager: spegel("alva"), steg: [["tappa"], ["login", elev]] });
      assert.deepEqual(r.bilder.slice(0, 2), [LAXAN, PORTEN]);
      assert.equal(r.sist.hash, hash, elev);
    }
  });
  it("medan fliken laddas om: samma sak", async () => {
    const { lager } = await kor({ hash: LANK, inne: "alva" });
    for (const [elev, hash] of [["alva", LANK], ["bo", "#/elev/hus"]]) {
      const r = await kor({ hash: LANK, lager, steg: [["login", elev]] });
      assert.deepEqual(r.bilder[0], PORTEN);
      assert.equal(r.sist.hash, hash, elev);
    }
    const r = await kor({ hash: LANK, lager, steg: [["ga", LANK], ["login", "bo"]] });
    assert.deepEqual(r.sist, LAXAN, "bo öppnar själv länken på porten");
  });
  it("förra elevens flik är stängd (spegeln ligger kvar): nästa elevs länk är nästa elevs", async () => {
    const { lager } = await kor({ hash: LANK, inne: "alva" });
    assert.ok(lager.local["pluggportalen.session"], "alvas spegel finns kvar i webbläsaren");
    const r = await kor({ hash: LANK, lager: { local: lager.local }, steg: [["login", "bo"]] });
    assert.deepEqual(r.bilder, [PORTEN, LAXAN]);
  });
  it("förra eleven hade lämnat läxan för huset: nästa elevs länk i samma flik är nästa elevs", async () => {
    const steg = [["ga", "#/elev/hus"]];
    const live = await kor({ hash: LANK, inne: "alva", steg: [...steg, ["tappa"], ["ga", LANK], ["login", "bo"]] });
    assert.deepEqual(live.sist, LAXAN, "sessionen tappas i huset");
    const { lager } = await kor({ hash: LANK, inne: "alva", steg });
    const laddad = await kor({ hash: LANK, lager, steg: [["login", "bo"]] });
    assert.deepEqual(laddad.bilder, [PORTEN, LAXAN], "sessionen är borta när länken laddas");
  });
});

describe("som förut", () => {
  it("vanlig inloggning utan länk landar i huset, utloggning på porten", async () => {
    const r = await kor({ steg: [["login", "alva"], ["loggaUt"]] });
    assert.deepEqual(r.bilder.map((b) => b.hash), ["#/", "#/elev/hus", "#/"]);
    assert.equal(r.sist.vy, "inloggning");
  });
  it("lärarens inloggning går till lärarsidan och glömmer elevens länk", async () => {
    const r = await kor({ hash: LANK, steg: [["ga", "#/larare/hem"], ["larare"]] });
    assert.equal(r.bilder[1].vy, "lararinloggning");
    assert.equal(r.sist.hash, "#/larare/hem");
    assert.deepEqual(r.lager.session, {});
  });
  it("en inloggad lärare på elevens läxlänk skickas inte till porten", async () => {
    assert.deepEqual((await kor({ hash: LANK, inne: "larare" })).bilder, [LAXAN]);
  });
});

describe("målet (ui-grund.js)", () => {
  const m = new Map();
  let mal;
  beforeEach(async () => {
    m.clear();
    globalThis.sessionStorage = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) };
    globalThis.document ??= { getElementById: () => null }; // ui-grund.js slår upp sina ytor vid laddning
    mal = await import("../src/ui-grund.js");
  });
  it("bara elevsidor i appen – varken sparat eller inplanterat går det att lämna sajten", () => {
    for (const h of ["https://ont.se", "//ont.se", "javascript:alert(1)", "#//ont.se", "#/larare/hem", "#/", "", null, "#/elev/x y"]) {
      mal.minnsMal(h);
      assert.equal(m.size, 0, String(h));
      m.set("pluggportalen.efterInloggning", JSON.stringify({ hash: h, agare: null, tid: Date.now() }));
      assert.equal(mal.taMal("alva"), null, String(h));
    }
    m.set("pluggportalen.efterInloggning", "inte json");
    assert.equal(mal.taMal("alva"), null);
  });
  it("glöms när det används, vid fel elev och efter en halvtimme", (t) => {
    mal.minnsMal(LANK);
    assert.equal(mal.taMal("alva"), LANK);
    assert.equal(mal.taMal("alva"), null);
    mal.minnsMal(LANK, "alva");
    assert.equal(mal.taMal("bo"), null);
    assert.equal(mal.taMal("alva"), null);
    t.mock.timers.enable({ apis: ["Date"], now: Date.now() });
    mal.minnsMal(LANK);
    t.mock.timers.tick(30 * 60_000);
    assert.equal(mal.taMal("alva"), null);
  });
});
