// ============================================================================
// Testarens tillägg (#969): spärren i lxe-tabell-spel.js mot dubbla starter får
// aldrig fastna. "Hoppa igen" och "Hoppa på isflak" ska fungera efter en start
// som misslyckades, efter Avbryt under laddningen, efter flera omgångar och när
// övningen har stängts och öppnats igen.
// Kör: node --test test/laxor-hopp-969-tester.test.js
// ============================================================================

import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { skapaLaxRigg } from "./helpers/laxa-tabell-rig.js";

const DAG = 24 * 3600 * 1000;
const bilaga = { id: "b1", typ: "tabell", tabeller: [3], division: false, mal: 5 };
let rig, fs, watch, bilagaVy, laxa, vy;

before(async () => {
  rig = await skapaLaxRigg();
  fs = rig.fs;
  ({ bilagaVy } = await import("../src/laxor/elev/lxe-bilagor.js"));
  watch = await import("../src/laxor/elev/laxor-watch.js");
  await Promise.all(["hopp/hopp-kallor", "hopp/hopp-spel", "data-mynt", "laxor/elev/lxe-tabell", "laxor/elev/lxe-mynt"].map((f) => import(`../src/${f}.js`)));
  await fs.setDoc(fs.doc(fs.db, "studentData", "alva"), { coins: 0, avatarId: "fox", avatarItems: [] });
  await fs.setDoc(fs.doc(fs.db, "classes", "4a"), { name: "4A", studentIds: ["alva"] });
  await fs.setDoc(fs.doc(fs.db, "laxor", "L1"), {
    classId: "4a", titel: "3:ans tabell", arkiverad: false, myntPa: true, bilagor: [bilaga],
    synligFran: fs.Timestamp.fromMillis(Date.now() - DAG), klarTill: fs.Timestamp.fromMillis(Date.now() + DAG),
  });
  await rig.loggaIn("alva");
  laxa = { id: "L1", ...fs.las("laxor/L1") };
  await oppna();
});
after(async () => {
  vy.destroy();
  await window.__ppLaxorLamna();
  watch.stopLaxorWatch();
  rig.dom.stada();
});

async function oppna() {
  await watch.laxorForMe("alva");
  vy = await bilagaVy(bilaga, { laxa, meId: "alva" });
  rig.dom.doc.body.append(vy.el);
  await rig.vanta();
}
const $ = (sel) => vy.el.querySelector(sel);
const steg = () => vy.el.querySelectorAll("[data-steg]").filter((x) => !x.hidden).map((x) => x.dataset.steg).join();
const tryck = async (sel) => { $(sel).click(); await rig.vanta(); };
const igang = (text) => assert.deepEqual([steg(), rig.spel.stadat], ["spel", false], text);
const omgang = async () => { rig.spel.svara(true); rig.spel.sluta(); await rig.vanta(); };

test("spärren mot dubbla starter fastnar aldrig", async () => {
  await tryck('[data-act="hoppa"]');
  for (let i = 1; i <= 3; i++) {
    igang(`omgång ${i}`);
    await omgang();
    await tryck("[data-hoppa]");
  }
  igang("fjärde omgången");
  await omgang();

  rig.starta = () => { throw new Error("nätet försvann"); };
  await tryck("[data-hoppa]");
  assert.deepEqual([steg(), $("[data-spelfel]").hidden], ["start", false]);
  rig.starta = null;
  await tryck('[data-act="hoppa"]');
  igang("efter en misslyckad start");
  await omgang();

  let slapp;
  rig.starta = () => new Promise((klar) => { slapp = klar; });
  await tryck("[data-hoppa]");
  await tryck('[data-act="avbryt"]');
  assert.equal(steg(), "start");
  rig.starta = null;
  await tryck('[data-act="hoppa"]'); // medan den avbrutna laddningen fortfarande pågår
  const nytt = rig.spel;
  igang("efter Avbryt");
  slapp();
  await rig.vanta();
  assert.equal(nytt.stadat, false, "den gamla laddningen stänger inte det nya spelet");
  assert.equal(steg(), "spel");
  nytt.svara(true);

  vy.destroy();
  await oppna();
  await tryck('[data-act="hoppa"]');
  igang("stängd och öppnad igen");
  await omgang();
  const { ratt, forsok, basta } = fs.las("laxor/L1/elev/alva").tabell.b1;
  assert.deepEqual([ratt, forsok, basta], [7, 7, undefined]);
});
