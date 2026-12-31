// ============================================================================
// Mattematchens tabell (#996): ett klick på en elev öppnar elevens detaljer, även när
// sidan runt tabellen inte skickar med onOppna (Klassen → Hur går det?).
// Testet letar efter namnet och texterna läraren ser, inte efter hur raden är byggd.
// Ren Node: node --test test/mm-elevdetaljer-996.test.js
// ============================================================================

import { after, before, beforeEach, it } from "node:test";
import assert from "node:assert/strict";
import { Handelse } from "./helpers/prov-mini-dom.js";
import { skapaRigg } from "./helpers/aventyr-rig.js";

const H = 3600 * 1000;
// id "": mini-DOM:ens <select> väljer inget själv, så dess värde är "".
const tavling = { id: "", name: "Mattematchen", participatingClassIds: ["4a"], startAt: Date.now() - H, endAt: Date.now() + H, status: "active" };
const students = [{ id: "s1", namn: "Ada" }, { id: "s2", namn: "Bo" }];
const data = { competitionsForClass: async () => [tavling], loadStatsFor: async () => new Map() };

let rig, mm, host;
before(async () => {
  rig = await skapaRigg();
  rig.doc.head = rig.doc.createElement("head");
  mm = await import("../src/tavling/teacher-mm-stats.js");
});
beforeEach(() => { host = rig.doc.createElement("main"); rig.doc.body.replaceChildren(host); });
after(() => rig.stada());

/** Det innersta elementet med texten: där läraren klickar. */
const medText = (rot, text) => { const barn = rot.children.find((c) => c.textContent.includes(text)); return barn ? medText(barn, text) : rot; };
const oppna = () => rig.doc.body.textContent.includes("Per multiplikationstabell");

it("Hur går det?: klick och Enter på en elev öppnar detaljerna", async () => {
  for (const handelse of [() => new Handelse("click"), () => new Handelse("keydown", { key: "Enter" })]) {
    rig.doc.body.replaceChildren(host);
    await mm.renderClassMattematchen({}, host, { classId: "4a", students, data });
    assert.equal(oppna(), false, "stängt från början");
    medText(host, "Ada").dispatchEvent(handelse());
    assert.equal(oppna(), true);
  }
});

it("Mattematchens sida: onOppna får rutan och raden", () => {
  const fick = [];
  mm.renderMmTable({}, host, { students, statsById: new Map(), competition: tavling, loadTraining: async () => ({ total: 0 }), onOppna: (...a) => fick.push(a) });
  const namn = medText(host, "Bo");
  namn.dispatchEvent(new Handelse("click"));
  assert.equal(oppna(), true);
  assert.equal(fick.length, 1);
  assert.ok(fick[0][0].textContent.includes("Bo") && fick[0][1].contains(namn));
});
