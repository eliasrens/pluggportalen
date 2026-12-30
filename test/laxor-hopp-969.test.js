// ============================================================================
// Läxans gångertabell med "Hoppa på isflak" och "Skriv svaren" (#969): vyn,
// sparningen i bocken och mynten på riktigt mot minnes-Firestore. Spelet är en
// attrapp med samma gränssnitt (test/helpers/laxa-tabell-rig.js).
// Kör: node --test test/laxor-hopp-969.test.js
// ============================================================================

import { after, before, beforeEach, afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { Handelse } from "./helpers/prov-mini-dom.js";
import { skapaLaxRigg } from "./helpers/laxa-tabell-rig.js";
import { attSpara, angraSpara, ateruppta, nyOmgang, nySpelraknare, registrera } from "../src/laxor/elev/lxe-tabell-logik.js";
import { oversikt } from "../src/laxor/larare/laxl-klara-logik.js";
import { lasRekord } from "../src/hopp/hopp-logik.js";

let rig, fs, bilagaVy, watch, laxa, vy, nr = 0;
const DAG = 24 * 3600 * 1000;
const MAL = 5;
const bilaga = { id: "b1", typ: "tabell", tabeller: [3], division: false, mal: MAL };

before(async () => {
  rig = await skapaLaxRigg();
  fs = rig.fs;
  ({ bilagaVy } = await import("../src/laxor/elev/lxe-bilagor.js"));
  watch = await import("../src/laxor/elev/laxor-watch.js");
  // Det vyn laddar med import() finns redan, så att väntan inte beror på disken.
  await Promise.all(["hopp/hopp-kallor", "hopp/hopp-spel", "data-mynt", "laxor/elev/lxe-tabell", "laxor/elev/lxe-mynt"].map((f) => import(`../src/${f}.js`)));
});
after(() => { watch.stopLaxorWatch(); rig.dom.stada(); });

beforeEach(async () => {
  const id = `L${++nr}`;
  rig.setDoc = rig.starta = rig.spel = null;
  for (const uid of ["alva", "bo"]) await fs.setDoc(fs.doc(fs.db, "studentData", uid), { coins: 100, avatarId: "fox", avatarItems: ["keps"] });
  await fs.setDoc(fs.doc(fs.db, "classes", "4a"), { name: "4A", studentIds: ["alva", "bo"] });
  await fs.setDoc(fs.doc(fs.db, "laxor", id), {
    classId: "4a", titel: "3:ans tabell", arkiverad: false, myntPa: true, bilagor: [bilaga],
    synligFran: fs.Timestamp.fromMillis(Date.now() - DAG), klarTill: fs.Timestamp.fromMillis(Date.now() + DAG),
  });
  watch.stopLaxorWatch();
  await rig.loggaIn("alva");
  laxa = { id, ...fs.las(`laxor/${id}`) };
  vy = await oppna("alva");
});
afterEach(async () => {
  vy.destroy();
  rig.setDoc = null;
  await window.__ppLaxorLamna();
});

async function oppna(meId, b = bilaga) {
  await watch.laxorForMe(meId);
  const v = await bilagaVy(b, { laxa, meId });
  rig.dom.doc.body.append(v.el);
  await rig.vanta();
  return v;
}
const $ = (sel, v = vy) => v.el.querySelector(sel);
const steg = (v = vy) => v.el.querySelectorAll("[data-steg]").filter((x) => !x.hidden).map((x) => x.dataset.steg).join();
const tryck = async (act, v = vy) => { $(`[data-act="${act}"]`, v).click(); await rig.vanta(); };
const bock = (uid = "alva") => fs.las(`laxor/${laxa.id}/elev/${uid}`);
const resultat = (uid, bid = "b1") => {
  const { senast, ...tal } = bock(uid)?.tabell?.[bid] || {};
  return tal;
};
const mynt = (uid = "alva") => fs.las(`studentData/${uid}`).coins - 100;
const betala = async () => { await rig.vanta(); await window.__ppLaxorLamna(); }; // logga ut-knappen i ui.js väntar på den
const hoppa = (n, ratt = true) => { for (let i = 0; i < n; i++) rig.spel.svara(ratt); };
async function skriv(n) {
  for (let i = 0; i < n; i++) {
    const [a, b] = $(".fa-question").textContent.match(/\d+/g).map(Number);
    $(".fa-input").value = String(a * b);
    $(".fa-form").dispatchEvent(new Handelse("submit"));
  }
  await rig.vanta();
}
const lararen = () => oversikt({ laxa: { bilagor: [bilaga] }, studentIds: ["alva"], bockar: new Map([["alva", bock()]]) }).rader[0].resultat[0];

test("två knappar, och läxans tabeller, division och elevens figur går till spelet", async () => {
  assert.equal($('[data-act="hoppa"]').textContent.startsWith("Hoppa på isflak"), true);
  assert.equal($('[data-act="borja"]').textContent.startsWith("Skriv svaren"), true);
  vy.destroy();
  vy = await oppna("alva", { ...bilaga, tabeller: [4], division: true });
  await tryck("hoppa");
  assert.equal(steg(), "spel");
  const { o } = rig.spel;
  assert.deepEqual([o.uid, o.avatarId, o.avatarItems], ["alva", "fox", ["keps"]]);
  const fragor = Array.from({ length: 60 }, () => o.kalla.next().text);
  assert.ok(fragor.every((t) => /(^4 × |× 4$|÷ 4$)/.test(t)), fragor.join());
  assert.ok(fragor.some((t) => t.includes("÷")));
});

test("30 rätt i rad i spelet: ratt, forsok och mynt ökar, men aldrig basta, bonusen eller målet", async () => {
  const skrivet = [];
  rig.setDoc = (ref, data) => { skrivet.push(data.tabell.b1); };
  await tryck("hoppa");
  hoppa(30);
  rig.spel.sluta();
  await rig.vanta();
  await betala();
  assert.deepEqual(resultat(), { ratt: 30, forsok: 1 });
  assert.ok(skrivet.length && skrivet.every((f) => !("basta" in f)));
  assert.equal(mynt(), 30);
  assert.equal(bock().bonusar, undefined);
  assert.equal(bock().klar ?? false, false);
  assert.deepEqual([lararen().natt, lararen().text], [false, "Bäst 0 i rad · 30 rätt"]);
});

test("bästa hittills från Skriv svaren står kvar efter spelet", async () => {
  await tryck("borja");
  await skriv(3);
  await tryck("sluta");
  assert.deepEqual(resultat(), { basta: 3, ratt: 3, forsok: 1 });
  await tryck("hoppa");
  hoppa(12);
  rig.spel.sluta();
  await rig.vanta();
  assert.deepEqual(resultat(), { basta: 3, ratt: 15, forsok: 2 });
});

test("forsok är en per spelstart med minst ett svar, inte per plask", async () => {
  await tryck("hoppa");
  hoppa(2); hoppa(1, false); hoppa(2); hoppa(1, false);
  rig.spel.sluta();
  await rig.vanta();
  assert.deepEqual(resultat(), { ratt: 4, forsok: 1 });
  $("[data-hoppa]").click(); // Hoppa igen, utan att svara
  await rig.vanta();
  rig.spel.sluta();
  $("[data-hoppa]").click();
  await rig.vanta();
  hoppa(1, false);
  rig.spel.sluta();
  await rig.vanta();
  assert.deepEqual(resultat(), { ratt: 4, forsok: 2 });
});

test("Sluta visar rekordet, och knappen öppnar Skriv svaren till nått mål med bonus", async () => {
  await tryck("hoppa");
  hoppa(9);
  rig.spel.sluta();
  await rig.vanta();
  assert.match($(".lxe-tabell-hoppat").textContent, /Nytt rekord: 9.*9 rätta svar/s);
  assert.equal($("[data-skriv]").textContent, "Nu kan du testa att skriva svaren");
  $("[data-skriv]").click();
  await rig.vanta();
  assert.equal(steg(), "ovning");
  await skriv(MAL);
  await new Promise((klar) => setTimeout(klar, 700)); // "RÄTT!" syns en stund före beskedet
  assert.equal(steg(), "klart");
  await betala();
  assert.deepEqual(resultat(), { basta: MAL, ratt: 9 + MAL, forsok: 2 });
  assert.deepEqual(bock().bonusar, ["tabellmal:b1"]);
  assert.equal(mynt(), 9 + MAL + 15);
  assert.equal(lararen().natt, true);
});

test("snabbt av och på och lämnad sida: varje rätt svar räknas exakt en gång", async () => {
  for (let i = 0; i < 5; i++) {
    await tryck("hoppa");
    hoppa(3);
    vy.destroy(); // sidan lämnas mitt i, utan Sluta
    assert.equal(rig.spel.stadat, true);
    hoppa(1); // spelet är stängt: inget mer räknas
    vy = await oppna("alva");
  }
  await betala();
  assert.deepEqual(resultat(), { ratt: 15, forsok: 5 });
  assert.equal(mynt(), 15);
});

test("fliken döljs mitt i spelet: det som är gjort sparas direkt", async () => {
  await tryck("hoppa");
  hoppa(2);
  await rig.vanta();
  document.visibilityState = "hidden";
  document.dispatchEvent(new Handelse("visibilitychange"));
  document.visibilityState = "visible";
  await rig.vanta();
  assert.deepEqual([resultat(), mynt()], [{ ratt: 2, forsok: 1 }, 2]);
  assert.equal(rig.spel.stadat, false);
});

test("stängs vyn medan spelet laddas startar det inte efteråt", async () => {
  let slapp;
  rig.starta = () => new Promise((klar) => { slapp = klar; });
  await tryck("hoppa");
  assert.equal($('[data-act="avbryt"]').hidden, false);
  await tryck("avbryt");
  assert.equal(steg(), "start");
  slapp();
  await rig.vanta();
  assert.equal(rig.spel.stadat, true);
  assert.equal(steg(), "start");
});

test("går spelet inte att öppna finns Skriv svaren kvar", async () => {
  rig.starta = () => { throw new Error("ingen WebGL"); };
  await tryck("hoppa");
  assert.equal(steg(), "start");
  assert.equal($("[data-spelfel]").hidden, false);
  await tryck("borja");
  assert.equal($("[data-spelfel]").hidden, true);
  await skriv(1);
  await tryck("sluta");
  assert.deepEqual(resultat(), { basta: 1, ratt: 1, forsok: 1 });
});

test("två tryck i samma ögonblick startar ett enda spel, på första knappen och på Hoppa igen", async () => {
  let starter = 0;
  rig.starta = async () => { starter++; await rig.vanta(3); };
  const dubbeltryck = async (sel) => {
    const knapp = $(sel);
    knapp.click();
    knapp.click();
    await rig.vanta(40);
    assert.deepEqual([steg(), $("[data-spelfel]").hidden, rig.spel?.stadat], ["spel", true, false], sel);
  };
  await dubbeltryck('[data-act="hoppa"]');
  assert.equal(starter, 1);
  hoppa(2);
  rig.spel.sluta();
  await dubbeltryck("[data-hoppa]");
  assert.equal(starter, 2);
  hoppa(3);
  rig.spel.sluta();
  await rig.vanta();
  assert.deepEqual(resultat(), { ratt: 5, forsok: 2 });
});

test("två tabeller i samma läxa: bara en övning är igång, och båda sparas", async () => {
  const annan = await oppna("alva", { ...bilaga, id: "b2", tabeller: [4] });
  await tryck("hoppa");
  const forsta = rig.spel;
  hoppa(2);
  await tryck("hoppa", annan);
  assert.equal(forsta.stadat, true);
  assert.equal(steg(), "start");
  hoppa(3);
  annan.destroy();
  await rig.vanta();
  assert.deepEqual([resultat("alva", "b1"), resultat("alva", "b2")], [{ ratt: 2, forsok: 1 }, { ratt: 3, forsok: 1 }]);
});

test("en misslyckad skrivning följer med nästa gång, utan att räknas dubbelt", async () => {
  rig.setDoc = () => { throw Object.assign(new Error("nej"), { code: "unavailable" }); };
  await tryck("hoppa");
  hoppa(4);
  vy.destroy();
  await rig.vanta();
  assert.deepEqual(resultat(), {});
  rig.setDoc = null;
  vy = await oppna("alva");
  assert.deepEqual(resultat(), { ratt: 4, forsok: 1 });
});

test("utloggning mitt i spelet: allt sparas och betalas före bytet, och nästa elev börjar på noll", async () => {
  await tryck("hoppa");
  hoppa(6);
  await betala();
  assert.deepEqual([resultat("alva"), mynt("alva")], [{ ratt: 6, forsok: 1 }, 6]);
  assert.equal(rig.spel.stadat, true, "spelet stängs, så att inget svar kommer efteråt");
  await rig.loggaIn(null);
  vy.destroy();
  await rig.loggaIn("bo");
  vy = await oppna("bo");
  await tryck("hoppa");
  assert.equal(rig.spel.o.uid, "bo");
  hoppa(2);
  await betala();
  assert.deepEqual([resultat("alva"), mynt("alva")], [{ ratt: 6, forsok: 1 }, 6]);
  assert.deepEqual([resultat("bo"), mynt("bo")], [{ ratt: 2, forsok: 1 }, 2]);
});

test("en sparning som väntar när eleven byts skrivs aldrig som nästa elev, och den nya bevakningen står kvar", async () => {
  await tryck("hoppa");
  hoppa(5);
  await rig.loggaIn(null); // sessionen försvann: ingen hann spara
  vy.destroy();
  await rig.loggaIn("bo");
  await rig.vanta();
  const skrivet = [];
  rig.setDoc = (ref) => { skrivet.push(ref.path); };
  vy = await oppna("bo");
  const foreBo = await watch.laxorForMe("bo");
  await betala();
  assert.deepEqual([bock("alva"), bock("bo"), mynt("alva"), mynt("bo"), skrivet], [undefined, undefined, 0, 0, []]);
  assert.equal((await watch.laxorForMe("bo")).laxor.length, foreBo.laxor.length);
  // Alva är tillbaka: det som väntade är hennes.
  vy.destroy();
  await rig.loggaIn("alva");
  vy = await oppna("alva");
  await betala();
  assert.deepEqual([resultat("alva"), mynt("alva"), resultat("bo"), mynt("bo")], [{ ratt: 5, forsok: 1 }, 5, {}, 0]);
});

test("en skrivning som nekas efter elevbytet startar inte om förra elevens bevakning", async () => {
  let neka;
  rig.setDoc = () => new Promise((_, nej) => { neka = () => nej(Object.assign(new Error("nej"), { code: "permission-denied" })); });
  await tryck("hoppa");
  hoppa(3);
  vy.destroy();
  await rig.vanta();
  await rig.loggaIn("bo");
  await watch.laxorForMe("bo");
  await watch.hamtaBockar([laxa.id]);
  fs.nollstall();
  neka();
  await rig.vanta();
  assert.deepEqual(fs.rakna.logg, [], "inget läses eller skrivs");
  rig.setDoc = null;
  await rig.loggaIn("alva");
  vy = await oppna("alva");
  assert.deepEqual(resultat("alva"), { ratt: 3, forsok: 1 });
});

test("spelräknaren: inget mål stoppar den, och attSpara ger aldrig basta", () => {
  const r = nySpelraknare();
  nyOmgang(r);
  for (let i = 0; i < 250; i++) assert.equal(registrera(r, true).malNatt, false);
  const ut = attSpara(r);
  assert.deepEqual([ut.ratt, ut.forsok, "basta" in ut, attSpara(r)], [250, 1, false, null]);
  angraSpara(r, ut);
  ateruppta(r, r.mal);
  assert.deepEqual([attSpara(r).ratt, r.iRad], [250, 0]);
});

test("rekordet är per elev, och logga ut väntar på läxans sista sparning", () => {
  const lager = { getItem: (k) => (k.includes("alva") ? "12" : null) };
  assert.deepEqual([lasRekord(lager, "alva"), lasRekord(lager, "bo")], [12, 0]);
  const ui = readFileSync(new URL("../src/ui.js", import.meta.url), "utf8");
  const start = ui.indexOf('"#logout-btn"');
  assert.match(ui.slice(start, ui.indexOf("data.logout()", start)), /await window\.__ppLaxorLamna\?\.\(\);/);
});

test("spelet går aldrig förbi krokarna: ingen malNatt och ingen egen skrivning i lxe-tabell-spel.js", () => {
  const kod = readFileSync(new URL("../src/laxor/elev/lxe-tabell-spel.js", import.meta.url), "utf8");
  assert.doesNotMatch(kod, /malNatt|skrivBock|tjanaMynt|firebase-firestore|from "\.\.\/\.\.\/hopp\//);
});
