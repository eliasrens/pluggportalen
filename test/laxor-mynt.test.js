// ============================================================================
// Läxor E3 (#944, spec docs/UTVECKLINGSUPPDRAG_LAXOR.md §4.4): Pluggmynt för
// läxträningen – rena tester (node --test test/laxor-mynt.test.js).
//   • mynt per rätt (kassan), utbetalning i delar ≤ PER_GANG.laxa, dagstaket
//   • bonusarna en gång (bocken är sanningen), en bonus per utbetalning
//   • inga mynt för arkiverad / ej synlig läxa eller när läraren stängt av mynt
//   • tjanaMyntMed med medDok: bonusen och mynten i samma transaktion
//   • ↔ firestore.rules (bonusarnas form) och kopplingen i lxe-bilagor.js
// Reglerna körs skarpt i test/firestore-rules-laxor-mynt-944.test.js.
// ============================================================================

import { before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PER_DAG, PER_GANG, myntDag, planTjana } from "../src/mynt-dag.js";
import {
  BONUS, BONUSAR_MAX, KALLA, MYNT_DAG_TAK_TEXT, attBetala, bonusBelopp, bonusFalt, bonusNyckel, delaUpp,
  efterBetalning, glosBonusar, laxaGerMynt, myntRadDelar, noteraTak, nyKassa, rattSvar, tabellBonusar, takIdag, visatSaldo,
} from "../src/laxor/laxor-mynt.js";
import { installeraFirebaseStubbe } from "./helpers/firebase-stub-loader.js";

const kalla = (p) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8");
const NU = Date.UTC(2026, 11, 14, 10);
const DAG = 24 * 3600 * 1000;
const laxa = (over = {}) => ({ id: "L1", classId: "4a", synligFran: NU - DAG, klarTill: NU + DAG, arkiverad: false, myntPa: true, ...over });

describe("talen (§4.4)", () => {
  it("källan laxa: 80 per gång, 300 per dag, bonusar 10/20/15", () => {
    assert.equal(KALLA, "laxa");
    assert.equal(PER_GANG.laxa, 80);
    assert.equal(PER_DAG.laxa, 300);
    assert.deepEqual({ ...BONUS }, { glosor80: 10, glosor100: 20, tabellmal: 15 });
    assert.equal(BONUSAR_MAX, 18);
  });
  it("taket skär aldrig en legitim utbetalning: största bonusen och varje del ≤ PER_GANG", () => {
    assert.ok(Math.max(...Object.values(BONUS)) <= PER_GANG.laxa);
    for (const n of [1, 40, 79, 80, 81, 299, 1000]) {
      const delar = delaUpp(n);
      assert.equal(delar.reduce((a, b) => a + b, 0), n, `summa ${n}`);
      assert.ok(delar.every((d) => d >= 1 && d <= PER_GANG.laxa), `delar ${n}`);
    }
    assert.deepEqual(delaUpp(0), []);
    assert.deepEqual(delaUpp(170), [80, 80, 10]);
  });
  it("planTjana klipper laxa mot 80 och 300", () => {
    assert.equal(planTjana({ kalla: "laxa", mynt: 120, sd: { coins: 0 } }).mynt, 80);
    const p = planTjana({ kalla: "laxa", mynt: 20, sd: { coins: 5 }, kvitto: { laxa: 290 } });
    assert.deepEqual([p.mynt, p.tak, p.kvitto.laxa, p.sd.coins, p.xp], [10, true, 300, 15, 0]);
  });
});

describe("vilka läxor ger mynt", () => {
  it("synlig, inte arkiverad, myntPa på – även efter slutdatum", () => {
    assert.equal(laxaGerMynt(laxa(), NU), true);
    assert.equal(laxaGerMynt(laxa({ klarTill: NU - 3 * DAG }), NU), true, "efter slutdatum");
    assert.equal(laxaGerMynt(laxa({ synligFran: { toMillis: () => NU - 1 } }), NU), true, "Timestamp");
  });
  it("arkiverad, schemalagd, myntPa av/saknas eller ingen läxa → inga mynt", () => {
    assert.equal(laxaGerMynt(laxa({ arkiverad: true }), NU), false);
    assert.equal(laxaGerMynt(laxa({ synligFran: NU + 1000 }), NU), false);
    assert.equal(laxaGerMynt(laxa({ myntPa: false }), NU), false);
    assert.equal(laxaGerMynt(laxa({ myntPa: undefined }), NU), false);
    assert.equal(laxaGerMynt(null, NU), false);
  });
});

describe("kassan: mynt per rätt", () => {
  it("1 mynt per rätt, betalas i delar ≤ 80", () => {
    const k = nyKassa();
    for (let i = 0; i < 95; i++) assert.equal(rattSvar(k, laxa(), NU), 1);
    assert.equal(visatSaldo(k, NU), 95);
    const m = attBetala(k, NU);
    assert.equal(m, 80);
    assert.deepEqual([k.vantar, k.betalas], [15, 80]);
    efterBetalning(k, m, { mynt: 80, tak: false }, NU);
    assert.equal(attBetala(k, NU), 15);
    efterBetalning(k, 15, { mynt: 15, tak: false }, NU);
    assert.deepEqual([k.vantar, k.betalas, k.intjanat, attBetala(k, NU)], [0, 0, 95, 0]);
  });
  it("ingen mynt för arkiverad läxa eller när läraren stängt av mynten", () => {
    const k = nyKassa();
    assert.equal(rattSvar(k, laxa({ arkiverad: true }), NU), 0);
    assert.equal(rattSvar(k, laxa({ myntPa: false }), NU), 0);
    assert.equal(rattSvar(k, null, NU), 0);
    assert.equal(visatSaldo(k, NU), 0);
  });
  it("dagstaket: resten släpps, inga fler mynt i dag – i morgon igen", () => {
    const k = nyKassa();
    for (let i = 0; i < 30; i++) rattSvar(k, laxa(), NU);
    const m = attBetala(k, NU);
    rattSvar(k, laxa(), NU);
    efterBetalning(k, m, { mynt: 12, tak: true }, NU);
    assert.equal(takIdag(k, NU), true);
    assert.deepEqual([k.vantar, k.intjanat, visatSaldo(k, NU)], [0, 12, 12]);
    assert.equal(rattSvar(k, laxa(), NU), 0, "taket nått – övningen fortsätter utan mynt");
    assert.equal(attBetala(k, NU), 0);
    assert.equal(rattSvar(k, laxa(), NU + DAG), 1, "ny svensk dag");
    assert.equal(MYNT_DAG_TAK_TEXT, "Du har fått dagens alla mynt härifrån – resultatet sparas ändå.");
  });
  it("fel (offline) → mynten tillbaka; nekat → släpps", () => {
    const k = nyKassa();
    for (let i = 0; i < 5; i++) rattSvar(k, laxa(), NU);
    efterBetalning(k, attBetala(k, NU), null, NU);
    assert.deepEqual([k.vantar, k.betalas, k.intjanat], [5, 0, 0]);
    efterBetalning(k, attBetala(k, NU), { mynt: 0, nekad: true }, NU);
    assert.deepEqual([k.vantar, k.betalas, k.intjanat, takIdag(k, NU)], [0, 0, 0, false]);
  });
  it("noteraTak (en bonus nådde taket) tömmer kassan", () => {
    const k = nyKassa();
    rattSvar(k, laxa(), NU);
    noteraTak(k, NU);
    assert.deepEqual([k.vantar, k.takDag], [0, myntDag(NU)]);
  });
});

describe("bonusarna en gång", () => {
  it("glosor: 80 % → glosor80, 100 % → båda, i ordning; redan givna hoppas över", () => {
    assert.deepEqual(glosBonusar(79, "b1"), []);
    assert.deepEqual(glosBonusar(80, "b1"), ["glosor80:b1"]);
    assert.deepEqual(glosBonusar(100, "b1"), ["glosor80:b1", "glosor100:b1"]);
    assert.deepEqual(glosBonusar(100, "b1", ["glosor80:b1"]), ["glosor100:b1"]);
    assert.deepEqual(glosBonusar(100, "b1", ["glosor80:b1", "glosor100:b1"]), []);
    assert.deepEqual(glosBonusar(100, "b2", ["glosor80:b1", "glosor100:b1"]), ["glosor80:b2", "glosor100:b2"], "per bilaga");
  });
  it("tabell: tabellmal en gång per bilaga", () => {
    assert.deepEqual(tabellBonusar("b4"), ["tabellmal:b4"]);
    assert.deepEqual(tabellBonusar("b4", ["tabellmal:b4"]), []);
    assert.equal(bonusNyckel("tabellmal", "b4"), "tabellmal:b4");
    assert.deepEqual(["glosor80:x", "glosor100:x", "tabellmal:x", "tabell:x"].map(bonusBelopp), [10, 20, 15, 0]);
  });
  it("bockens fält: läggs sist i listan; redan given, taket eller fullt → null", () => {
    const opt = { classId: "4a", uppdaterad: "TS" };
    assert.deepEqual(bonusFalt(null, "glosor80:b1", { mynt: 10 }, opt),
      { classId: "4a", bonusar: ["glosor80:b1"], uppdaterad: "TS", klar: false }, "ny bock: klar false");
    assert.deepEqual(bonusFalt({ klar: true, bonusar: ["tabellmal:b2"] }, "glosor80:b1", { mynt: 10 }, opt),
      { classId: "4a", bonusar: ["tabellmal:b2", "glosor80:b1"], uppdaterad: "TS" }, "klar rörs inte");
    assert.equal(bonusFalt({ bonusar: ["glosor80:b1"] }, "glosor80:b1", { mynt: 10 }, opt), null, "redan given");
    assert.equal(bonusFalt({}, "glosor100:b1", { mynt: 7, tak: true }, opt), null, "taket klipper – sparas till nästa gång");
    assert.equal(bonusFalt({ bonusar: Array.from({ length: 18 }, (_, i) => `tabellmal:b${i}`) }, "glosor80:x", { mynt: 10 }, opt), null);
  });
});

describe("tjanaMyntMed: bonusen och mynten i samma transaktion", () => {
  let tjanaMyntMed;
  before(async () => {
    installeraFirebaseStubbe();
    ({ tjanaMyntMed } = await import("../src/data-mynt.js"));
  });
  function fejk(start) {
    const lager = new Map(Object.entries(structuredClone(start)));
    let transaktioner = 0;
    const sdk = {
      db: {}, nu: () => NU, serverTimestamp: () => "TS",
      doc: (_db, ...seg) => seg.join("/"),
      runTransaction: async (_db, fn) => {
        transaktioner++;
        const ut = [];
        const tx = {
          get: async (p) => ({ exists: () => lager.has(p), data: () => structuredClone(lager.get(p)) }),
          set: (p, d, o) => ut.push([p, d, o]),
          update: (p, d) => ut.push([p, d, { merge: true }]),
        };
        const r = await fn(tx);
        for (const [p, d, o] of ut) lager.set(p, o?.merge ? { ...(lager.get(p) || {}), ...d } : d);
        return r;
      },
    };
    return { lager, sdk, antal: () => transaktioner };
  }
  const BOCK = "laxor/L1/elev/a";
  const KV = `studentData/a/myntDag/${myntDag(NU)}`;
  const bonus = (f, k) => tjanaMyntMed(f.sdk, "laxa", bonusBelopp(k), {
    studentId: "a",
    medDok: { vag: ["laxor", "L1", "elev", "a"], falt: (fore, plan) => bonusFalt(fore, k, plan, { classId: "4a", uppdaterad: "TS" }) },
  });

  it("första gången: saldo, kvitto och bocken; andra gången: ingenting skrivs", async () => {
    const f = fejk({ "studentData/a": { coins: 10 }, [BOCK]: { classId: "4a", klar: true, bonusar: [] } });
    const r = await bonus(f, "glosor80:b1");
    assert.deepEqual([r.mynt, r.saldo], [10, 20]);
    assert.deepEqual(f.lager.get(BOCK).bonusar, ["glosor80:b1"]);
    assert.equal(f.lager.get(BOCK).klar, true);
    assert.deepEqual([f.lager.get(KV).kalla, f.lager.get(KV).laxa, f.lager.get(KV).senastMynt], ["laxa", 10, 10]);
    const igen = await bonus(f, "glosor80:b1");
    assert.deepEqual([igen.mynt, igen.avbrutet, igen.tak], [0, true, false]);
    assert.equal(f.lager.get("studentData/a").coins, 20);
    assert.equal(f.lager.get(KV).laxa, 10);
  });
  it("ingen bock än: skapas med klar false", async () => {
    const f = fejk({ "studentData/a": { coins: 0 } });
    const r = await bonus(f, "tabellmal:b4");
    assert.equal(r.mynt, 15);
    assert.deepEqual(f.lager.get(BOCK), { classId: "4a", bonusar: ["tabellmal:b4"], uppdaterad: "TS", klar: false });
  });
  it("dagstaket klipper bonusen: ingenting skrivs, bonusen finns kvar till nästa gång", async () => {
    const f = fejk({ "studentData/a": { coins: 0 }, [KV]: { laxa: PER_DAG.laxa - 5 } });
    const r = await bonus(f, "glosor100:b1");
    assert.deepEqual([r.mynt, r.avbrutet, r.tak], [0, true, true]);
    assert.equal(f.lager.get("studentData/a").coins, 0);
    assert.equal(f.lager.has(BOCK), false);
  });
  it("mynten per rätt: vanlig utbetalning utan bocken", async () => {
    const f = fejk({ "studentData/a": { coins: 3 } });
    const r = await tjanaMyntMed(f.sdk, "laxa", 25, { studentId: "a" });
    assert.deepEqual([r.mynt, r.saldo, f.lager.has(BOCK), f.antal()], [25, 28, false, 1]);
  });
});

describe("myntraden (#945)", () => {
  it("summan = mynten för rätt svar – bonusarna står bara på sina egna rader", () => {
    const k = nyKassa();
    for (let i = 0; i < 4; i++) rattSvar(k, laxa(), NU);
    const m = attBetala(k, NU);
    efterBetalning(k, m, { mynt: m, tak: false }, NU);
    const d = myntRadDelar(k, ["Bonus för 80 % rätt: +10!", "Bonus för alla rätt: +20!"], NU);
    assert.deepEqual(d, { mynt: 4, bonusar: ["Bonus för 80 % rätt: +10!", "Bonus för alla rätt: +20!"], tak: false });
  });
  it("lxe-mynt.js tömmer bonusraderna vid nästa rätt svar (ny omgång) och räknar inte in dem i summan", () => {
    const mynt = kalla("laxor/elev/lxe-mynt.js");
    const vidRatt = /async function vidRatt\(info\) \{([\s\S]*?)\n\}/.exec(mynt)[1];
    assert.match(vidRatt, /p\.bonusRader = \[\];/);
    assert.doesNotMatch(mynt, /bonusMynt/);
    assert.match(mynt, /myntRadDelar\(p\.kassa, p\.bonusRader, serverNow\(\)\)/);
  });
  it("sidomenyns saldo uppdateras efter en utbetalning (data-sido-mynt i ui.js)", () => {
    assert.match(kalla("ui.js"), /title="Dina pluggcoins" data-sido-mynt>/);
    const mynt = kalla("laxor/elev/lxe-mynt.js");
    assert.match(mynt, /querySelector\("\[data-sido-mynt\]"\)/);
    assert.equal((mynt.match(/visaSaldo\(res\);/g) || []).length, 2, "kassan och bonusen");
  });
});

describe("kopplingen", () => {
  const rules = readFileSync(new URL("../firestore.rules", import.meta.url), "utf8");
  it("reglernas bonusform = BONUS-nycklarna, bilaga-id som lxBilagaOk", () => {
    const m = /function lxBonusarOk\(ny, gammal, l\) \{([\s\S]*?)\n    \}/.exec(rules);
    assert.ok(m, "lxBonusarOk saknas");
    const typer = Object.keys(BONUS).join("|");
    assert.ok(m[1].includes(`'^(${typer}):[A-Za-z0-9_-]{1,40}(,(${typer}):[A-Za-z0-9_-]{1,40})*$'`));
    assert.ok(m[1].includes(`ny.size() <= ${BONUSAR_MAX}`));
    assert.ok(m[1].includes("ny.hasAll(gammal)") && m[1].includes("l.myntPa == true"));
    assert.ok(rules.includes("b.id.matches('^[A-Za-z0-9_-]{1,40}$')"));
  });
  it("övningarna laddar mynten lat och fyller krokarna; mynten via tjanaMynt (lat)", () => {
    const bilagor = kalla("laxor/elev/lxe-bilagor.js");
    assert.match(bilagor, /import\("\.\/lxe-mynt\.js"\)\]\)\s*\.then\(\(\[m, mynt\]\) => \(mynt\.kopplaGlosor\(m\.glosorMynt\), m\.glosVy\)\)/);
    assert.match(bilagor, /mynt\.kopplaTabell\(m\.tabellMynt\)/);
    const mynt = kalla("laxor/elev/lxe-mynt.js");
    assert.match(mynt, /import\("\.\.\/\.\.\/data-mynt\.js"\)/);
    assert.doesNotMatch(mynt, /from "\.\.\/\.\.\/data-mynt\.js"|from "\.\.\/\.\.\/data\.js"|addCoins/);
    assert.match(kalla("laxor/elev/lxe-tabell.js"), /kalla\(tabellMynt\.ratt, \{ laxa, bilaga: b, meId,/);
    assert.match(kalla("laxor/elev/lxe-glosor.js"), /kalla\(glosorMynt\.omgangKlar, \{ laxa, bilaga: b, meId,/);
  });
  it("filerna håller 400-radersgränsen", () => {
    for (const f of ["laxor/laxor-mynt.js", "laxor/elev/lxe-mynt.js"]) assert.ok(kalla(f).split("\n").length <= 401, f);
  });
});
