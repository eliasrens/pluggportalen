// ============================================================================
// Havshoppet (#984): klassvyn visar elevens bästa i just det området, medan rekordet i
// spelet är gemensamt. Reglerna (hopp-logik.js), belöningen, sparningen och lärarens
// elevkort är de riktiga mot minnes-Firestore. Bara scenen är en attrapp.
// Kör: node --test test/havshoppet-klassvy-984.test.js
// ============================================================================

import { after, before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { installeraMinnesFirestore } from "./helpers/minnes-firestore-loader.js";
import { skapaLaxRigg } from "./helpers/laxa-tabell-rig.js";
import { lasRekord, nyttSpel, sparaRekord, svara } from "../src/hopp/hopp-logik.js";

const omrade = (id) => ({ id, name: id, quiz: [{ question: "Vad?", options: ["Ja", "Nej"], answerIndex: 0 }] });
const VIKINGAR = omrade("vikingatiden"), MEDELTID = omrade("medeltiden");

let rig, fs, spelet, larare, sida;

before(async () => {
  await installeraMinnesFirestore();
  // ui-grund.js läser #app när den laddas: skicka allt till riggens <body>.
  const stubbe = globalThis.document;
  const appen = new Proxy({}, { get: (_, k) => (sida ? (typeof sida[k] === "function" ? sida[k].bind(sida) : sida[k]) : undefined) });
  globalThis.document = new Proxy({}, { get: (_, k) => (k === "getElementById" ? (id) => (id === "app" ? appen : stubbe) : stubbe[k]) });
  rig = await skapaLaxRigg();
  fs = rig.fs;
  rig.dom.fonster.localStorage = globalThis.localStorage;
  sida = rig.dom.doc.createElement("main");
  rig.dom.doc.body.append(sida);
  spelet = await import("../src/games-havshoppet.js");
  larare = await import("../src/teacher-class-detail.js");
  await Promise.all(["hopp/hopp-kallor", "hopp/hopp-spel", "data-mynt", "data-farm", "plugga-framsteg", "klasscenter/kc-koppling", "klasscenter/kc-exp-data"].map((f) => import(`../src/${f}.js`)));
});
after(() => rig.dom.stada());

beforeEach(async () => {
  localStorage.clear();
  globalThis.location = rig.dom.fonster.location;
  await fs.setDoc(fs.doc(fs.db, "studentData", "alva"), { coins: 0, xp: 0, progress: {}, avatarId: "fox", avatarItems: [] });
  await rig.loggaIn("alva");
  (await import("../src/data.js")).invalidateStudentData("alva");
});

const RATT = (n) => Array(n).fill(true);
const PLASK = false;
const sparat = (area) => fs.las("studentData/alva").progress[area.id]?.havshoppet;

/** En omgång från Starta till Sluta. Svaren räknas av hopp-logik.js, som i hopp-spel.js. */
async function omgang(area, svaren) {
  spelet.startHavshoppet({ subj: "so", area: area.id, areaData: area });
  sida.querySelector("[data-starta]").click();
  await rig.vanta();
  const { uid } = rig.spel.o;
  const s = nyttSpel({ rekord: lasRekord(localStorage, uid) });
  for (const ratt of svaren) if (svara(s, ratt).nyttRekord) sparaRekord(localStorage, uid, s.rekord);
  Object.assign(rig.spel.spel, s);
  rig.spel.sluta();
  await rig.vanta();
  return sida.querySelector(".result-score").textContent;
}

/** Texten på Havshoppets bricka i lärarens elevkort. */
async function iKlassvyn(area) {
  await larare.openStudentDetail({ id: "alva", namn: "Alva" }, fs.las("studentData/alva").progress, [{ id: "so", name: "SO" }], async () => [area]);
  const kort = rig.dom.doc.body.querySelector(".cx-modal-overlay");
  const titel = kort.querySelectorAll(".cx-mode").map((b) => b.getAttribute("title")).find((t) => t.startsWith("Havshoppet"));
  kort.remove();
  return titel;
}

test("30 i läxan, sedan 5 i Vikingatiden: 5 i klassvyn, 30 som rekord i spelet", async () => {
  sparaRekord(localStorage, "alva", 30);
  const resultat = await omgang(VIKINGAR, RATT(5));
  assert.equal(resultat, "5 rätt svar · Längsta sträckan: 5 · Ditt rekord: 30");
  assert.equal(sparat(VIKINGAR).bestScore, 5);
  assert.match(await iKlassvyn(VIKINGAR), /· bästa 5 p/);
  assert.equal(lasRekord(localStorage, "alva"), 30);
  const { stars } = sparat(VIKINGAR);
  assert.deepEqual([stars, fs.las("studentData/alva").coins], [1, 5], "stjärnor och mynt som förut");
});

test("samma område: en sämre omgång sänker aldrig värdet, en bättre höjer det", async () => {
  const varden = [];
  for (const n of [12, 4, 15]) {
    await omgang(VIKINGAR, RATT(n));
    varden.push(sparat(VIKINGAR).bestScore);
  }
  assert.deepEqual(varden, [12, 12, 15]);
});

test("två områden har var sitt värde, rekordet är gemensamt", async () => {
  await omgang(VIKINGAR, RATT(14));
  assert.match(await omgang(MEDELTID, RATT(6)), /Ditt rekord: 14/);
  assert.deepEqual([VIKINGAR, MEDELTID].map((o) => sparat(o).bestScore), [14, 6]);
});

test("plask: det längsta i omgången sparas, inte där eleven står när hen slutar", async () => {
  sparaRekord(localStorage, "alva", 30);
  await omgang(VIKINGAR, [...RATT(7), PLASK, ...RATT(3)]); // 7 → 5 → 8
  assert.equal(sparat(VIKINGAR).bestScore, 8);
  await omgang(MEDELTID, [...RATT(27), PLASK]); // 27 → 25
  assert.equal(sparat(MEDELTID).bestScore, 27);
});
