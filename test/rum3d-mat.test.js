// ============================================================================
// Rummet i 3D (#1019): äta maten med E, maträttens form per tuggsteg, beskeden om pokaler och raderna när något är tomt.
// Reglerna för sparningen prövas i rum3d-andra.test.js, rum3d-spara-*.test.js och firestore-rules-rum3d.test.js.
// Kör: node --test test/rum3d-mat.test.js
// ============================================================================
import { after, afterEach, before, test } from "node:test";
import assert from "node:assert/strict";
import { installeraFirebaseStubbe } from "./helpers/firebase-stub-loader.js";
import { raknare } from "./helpers/rum3d-form.js";
import { elevMed, skapaInneRigg } from "./helpers/rum3d-inne.js";
import { ritanrop } from "./helpers/rum3d-scen.js";
import { MAT_VAROR } from "../src/mat-katalog.js";

installeraFirebaseStubbe();
let rigg, skapaMat, matSteg, sakSvg, pokalBesked, tomtRum, tomLada, skapaMoblering, sluta = null;
before(async () => {
  rigg = await skapaInneRigg();
  ({ skapaMat } = await import("../src/rum3d/rum-mat.js"));
  ({ matSteg } = await import("../src/data-room.js"));
  ({ sakSvg } = await import("../src/rum3d/rum-bild.js"));
  ({ pokalBesked } = await import("../src/rum3d/rum-pokaler.js"));
  ({ tomtRum, tomLada } = await import("../src/rum3d/rum-tips.js"));
  ({ skapaMoblering } = await import("../src/rum3d/rum-mobler.js"));
});
afterEach(() => {
  sluta?.();
  sluta = null;
  rigg.efterVarje();
});
after(() => rigg.stada());

const NORR = -Math.PI / 2;
const RATTER = MAT_VAROR.map((v) => v.id);
/** En sparning som bara räknar ut svaret, som rum-spara.js gör innan servern har svarat. */
const andra = function (fn, vad) {
  const svar = fn(this.sd, vad, { pokaler: this.pokaler });
  if (svar.ok) {
    this.sd = svar.sd;
    this.patchar.push(Object.keys(svar.patch).sort().join());
  }
  return svar;
};
function vidRatten(saker, falt = {}, plats = { rum: 0, x: 0.25, z: 1, riktning: NORR }) {
  const sd = { ...elevMed({ rum: [saker] }), ...falt };
  sd.room.placements = { "mat-pizza": { x: 40, y: 60 }, soffa: { x: 20, y: 70, rot: 1 } };
  const spar = { andra, patchar: [] };
  const g = rigg.gaIn({ sd, plats, spar });
  sluta = skapaMat({ yta: g.yta, rummet: () => ({ scen: g.scen }) });
  g.steg();
  return Object.assign(g, { patchar: spar.patchar, bubblor: () => [...g.yta.children].filter((e) => e.className === "mat-nom-bubbla").map((e) => e.textContent) });
}
const form = (g, nyckel) => g.scen.tre.saker.objekt(nyckel)?.kropp.geometry;

test("alla tio rätter: fyra tryck på E ger fyra utseenden, rätt matTugg, och 2D-rummet är orört", () => {
  for (const id of RATTER) {
    const g = vidRatten({ [id]: { x: 0.25, z: 0.25, r: 0 } }), fore = JSON.stringify(g.spar.sd.room.placements), former = [form(g, id).id];
    assert.equal(g.logg.tips, "ta en tugga", id);
    for (const steg of [1, 2, 3]) {
      g.tryck("e");
      assert.equal(matSteg(g.spar.sd, id), steg, id);
      former.push(form(g, id).id);
      assert.equal(g.scen.tre.saker.antal().former, 1, `${id}: den gamla formen är släppt`);
      assert.equal(g.bubblor().at(-1), "Nom!");
    }
    assert.equal(new Set(former).size, 4, `${id}: fyra former`);
    g.tryck("e");
    assert.deepEqual([form(g, id), g.m.rum.saker[id], matSteg(g.spar.sd, id), g.bubblor().at(-1), g.logg.tips], [undefined, undefined, 0, "Mums!", null], id);
    assert.match(g.logg.sagt.at(-1), /är uppäten\. Den ligger hel i lådan igen\./);
    assert.deepEqual(g.patchar, [`matTugg.${id}`, `matTugg.${id}`, `matTugg.${id}`, `matTugg.${id},room.tre.saker.${id}`]);
    assert.equal(JSON.stringify(g.spar.sd.room.placements), fore, `${id}: placements`);
    g.tryck("e");
    assert.equal(g.patchar.length, 4, "inget kvar att äta");
    sluta();
    g.stang();
  }
});

test("en halväten rätt ser likadan ut när rummet öppnas igen, och inget blir kvar på grafikkortet", () => {
  const g = vidRatten({ "mat-pizza": { x: 0.25, z: 0.25, r: 0 } }, { matTugg: { "mat-pizza": 2 } }), kvar = new Set();
  const antal = form(g, "mat-pizza").attributes.position.count;
  raknare(g.scen, kvar);
  const fore = kvar.size;
  g.tryck("e");
  assert.notEqual(form(g, "mat-pizza").attributes.position.count, antal);
  raknare(g.scen, kvar);
  assert.equal(kvar.size, fore, "en form in, en form ut");
  const { sd } = g.spar;
  g.stang();
  assert.equal(kvar.size, 0);
  const igen = rigg.gaIn({ sd }), hel = rigg.gaIn({ rum: [{ "mat-pizza": { x: 0.25, z: 0.25, r: 0 } }] });
  assert.equal(matSteg(igen.spar.sd, "mat-pizza"), 3);
  assert.notEqual(form(igen, "mat-pizza").attributes.position.count, form(hel, "mat-pizza").attributes.position.count);
});

test("nekas tuggan ritas det förra steget igen", () => {
  const g = vidRatten({ "mat-tarta": { x: 0.25, z: 0.25, r: 0 } }), { sd } = g.spar, hel = form(g, "mat-tarta").attributes.position.count;
  g.tryck("e");
  assert.notEqual(form(g, "mat-tarta").attributes.position.count, hel);
  g.spar.sd = sd; // s.farsk(…) i rum-spara.js
  g.inne.satRum(g.m.rum);
  g.scen.visaSaker(g.m.syns().saker);
  assert.equal(form(g, "mat-tarta").attributes.position.count, hel);
});

test("maten på ett bord går att äta, och utan delen finns inget att trycka på", () => {
  const saker = { matbord: { x: 0, z: 0, r: 0 }, "mat-soppa": { pa: "matbord", x: 0, z: 0, r: 0 } };
  const g = vidRatten(saker, {}, { rum: 0, x: 0, z: 1.2, riktning: NORR });
  assert.equal(g.logg.tips, "ta en tugga");
  g.tryck("e");
  assert.equal(matSteg(g.spar.sd, "mat-soppa"), 1);
  sluta();
  g.steg();
  assert.equal(g.logg.tips, null);
});

test("40 saker med alla rätter halvätna: högst 120 ritanrop", () => {
  const platser = Object.fromEntries(RATTER.map((id, i) => [id, { x: -3 + i * 0.5, z: 2.25, r: 0 }]));
  for (let i = 0; i < 30; i++) platser[i ? `lampa#${i + 1}` : "lampa"] = { x: -3.5 + (i % 10) * 0.75, z: -2.5 + Math.floor(i / 10), r: 0 };
  const stegFor = (id) => (RATTER.includes(id) ? 1 + (RATTER.indexOf(id) % 3) : 0);
  const { scen } = rigg.starta({ antal: 0, stegFor, kvall: true });
  scen.visaSaker(platser);
  const { T, scen: tre, kamera, saker } = scen.tre;
  assert.equal(saker.alla().length, 40);
  let skuggor = 0;
  tre.traverseVisible((o) => { if (o.isMesh && o.castShadow) skuggor++; });
  const antal = ritanrop(T, tre, kamera) + skuggor;
  assert.ok(antal <= 120, `${antal} ritanrop`);
});

test("lådan visar en halväten rätt som den ser ut, som i 2D", () => {
  for (const id of RATTER) assert.equal(new Set([0, 1, 2, 3].map((steg) => sakSvg(id, steg))).size, 4, id);
  assert.equal(sakSvg("soffa", 0), sakSvg("soffa"));
});

test("en ny pokal nämns en gång per elev, och inte när den redan står framme", () => {
  const karta = { nyckel: "hrpokal-sverige-lan", namn: "Kartmästare – Skolrekord Sveriges län", typ: "area" };
  const schack = { nyckel: "hrpokal-schack-damen", namn: "Damens besegrare", typ: "schack" };
  const sd = { ownedItems: [], room: {} };
  assert.equal(pokalBesked({ sd, pokaler: [] }, "a"), null);
  assert.match(pokalBesked({ sd, pokaler: [karta, schack] }, "a"), /^🏆 Du leder topplistan!/);
  assert.equal(pokalBesked({ sd, pokaler: [karta, schack] }, "a"), null);
  assert.match(pokalBesked({ sd, pokaler: [schack] }, "b"), /Din pokal Damens besegrare ligger i lådan/);
  const framme = { ownedItems: [], room: { tre: { v: 1, saker: { [karta.nyckel]: { x: 0, z: 0, r: 0 } }, djur: {} } } };
  assert.equal(pokalBesked({ sd: framme, pokaler: [karta] }, "c"), null);
});

test("pokaler: ställ ut, vrid, flytta och lägg i lådan. Platsen i 2D är orörd", () => {
  const karta = { nyckel: "hrpokal-sverige-lan", namn: "Kartmästare – Skolrekord Sveriges län", typ: "area" };
  const placements = { [karta.nyckel]: { x: 60, y: 62 } }, sd = { ownedItems: [], room: { placements } }, fore = JSON.stringify(placements);
  const spar = { sd, pokaler: [karta], patchar: [], andra }, m = skapaMoblering({ spar });
  const plats = () => m.rum.saker[karta.nyckel];
  assert.equal(m.laggUt(karta.nyckel).ok, true);
  const forst = { ...plats() };
  assert.equal(m.vrid().ok, true);
  assert.equal(plats().r, 1);
  m.lyft(karta.nyckel);
  m.till({ x: forst.x + 1, z: forst.z + 1 });
  assert.equal(m.slapp().ok, true);
  assert.deepEqual([plats().x, plats().z], [forst.x + 1, forst.z + 1]);
  assert.equal(m.iLadan().ok, true);
  assert.equal(plats(), undefined);
  assert.equal(spar.patchar.length, 4);
  assert.ok(spar.patchar.join().split(",").every((vag) => /^room\.tre\./.test(vag)), spar.patchar.join());
  assert.equal(JSON.stringify(spar.sd.room.placements), fore);
});

test("raderna när något är tomt", () => {
  const G = { x: 0, z: 0, r: 0 };
  const rad = (sd, i = 0) => {
    const spar = { sd, pokaler: null }, m = skapaMoblering({ spar });
    m.bytRum(i);
    return tomtRum(m, spar);
  };
  assert.match(rad({ ownedItems: [], room: {} }), /Du har inga saker än\. Köp möbler i shoppen\.$/);
  assert.match(rad({ ownedItems: ["soffa"], room: {} }), /Alla dina saker ligger i lådan/);
  const tva = elevMed({ rum: [{ soffa: G }, {}] });
  assert.equal(rad(tva), "");
  assert.equal(rad(tva, 1), "Rum 2 är tomt. Alla dina saker står i andra rum.");
  assert.equal(rad({ ...tva, ownedItems: [...tva.ownedItems, "tavla"] }, 1), "Rum 2 är tomt. Dra ut saker ur lådan och möblera det.");
  assert.equal(tomLada({ sd: { ownedItems: [] }, pokaler: null }), "Du har inga saker än. Köp möbler i shoppen.");
  assert.equal(tomLada({ sd: tva, pokaler: null }), "Alla dina saker står framme. 🎉");
});

test("raden om att lådan är tom står på fliken som öppnas först, också när det är djuren", async () => {
  const { skapaLadaVy } = await import("../src/rum3d/rum-lada-vy.js");
  const forst = (sd) => {
    const spar = { sd, pokaler: null };
    const vy = skapaLadaVy({ m: skapaMoblering({ spar }), spar, bilder: { iScenen: () => null, namn: () => "", iLadan: () => "" }, vid: {} });
    vy.rita();
    const [flikar, tips] = vy.el.children;
    return `${/data-flik="(\w+)" aria-pressed="true"/.exec(flikar.innerHTML)[1]}: ${tips.textContent}`;
  };
  const soffa = elevMed({ rum: [{ soffa: { x: 0, z: 0, r: 0 } }] }), djur = { roomAnimals: [{ uid: "katt#1", id: "katt", name: null }] };
  assert.equal(forst({ ownedItems: [], room: {} }), "farg: Du har inga saker än. Köp möbler i shoppen.");
  assert.equal(forst(soffa), "farg: Alla dina saker står framme. 🎉");
  assert.match(forst({ ownedItems: [], room: {}, ...djur }), /^djur: Du har inga saker än\. Köp möbler i shoppen\. Dina djur väntar i lådan/);
  assert.match(forst({ ...soffa, ...djur }), /^djur: Alla dina saker står framme\. 🎉 Dina djur väntar i lådan/);
  assert.doesNotMatch(forst({ ownedItems: ["soffa"], room: {}, ...djur }), /inga saker|står framme/);
});
