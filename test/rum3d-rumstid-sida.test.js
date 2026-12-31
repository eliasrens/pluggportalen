// Rumstid (#1022) i den riktiga rumssidan: klockan, rutan när tiden är slut och påfyllningen. Klockan är riggens.
// Kör: node --test test/rum3d-rumstid-sida.test.js
import { after, afterEach, before, test } from "node:test";
import assert from "node:assert/strict";
import { DAG, START, anvand, elev, klocka, kvar, nara, ruta, skapaTidsrigg } from "./helpers/rum3d-rumstid.js";

let t, rigg, ga, kvitto, oppna, svara, vakna;
before(async () => {
  t = await skapaTidsrigg();
  ({ rigg, ga, kvitto, oppna, svara, vakna } = t);
});
afterEach(() => t.efterVarje());
after(() => t.stada());

test("klockan börjar på 5 minuter, går ner, blir röd vid 30 sekunder och säger till vid en minut", async () => {
  const s = await oppna();
  nara(kvar(s), 299);
  await ga(s, 200);
  nara(kvar(s), 99);
  assert.doesNotMatch(s.rot.querySelector(".rum3d-besked").textContent, /rumstiden/);
  await ga(s, 41);
  assert.match(s.rot.querySelector(".rum3d-besked").textContent, /Snart är rumstiden slut/);
  assert.equal(klocka(s).classList.contains("rum3d-tid-rod"), false);
  await ga(s, 30);
  assert.equal(klocka(s).classList.contains("rum3d-tid-rod"), true);
  assert.equal(ruta(s), null);
});

test("mynten från dagens kvitto ger mer tid, gåvan gör det inte, och taket är 20 minuter", async () => {
  await kvitto({ ovning: 6, laxa: 6, gard: 40 });
  const s = await oppna();
  nara(kvar(s), 419);
  await s.stang();
  await kvitto({ ovning: 900 });
  nara(kvar(await oppna()), 1199);
});

test("klockan går när eleven möblerar och när hen går, och står still när fliken är dold, en ruta är öppen och eleven räknar", async () => {
  const s = await oppna(elev({ roomAnimals: [{ uid: "hund#1", id: "hund", name: "Bamse", pos: { x: 1, y: 1 } }], room: { placements: {}, tre: { v: 1, saker: {}, djur: { "hund#1": { x: 0, z: 0 } } } } }));
  let fore = kvar(s);
  const gick = async (sek, text) => {
    fore = kvar(s);
    await ga(s, 20);
    nara(fore - kvar(s), sek, text);
  };
  await gick(20, "möblerar");
  document.visibilityState = "hidden";
  await gick(0, "dold");
  document.visibilityState = "visible";
  await s.tangent("ArrowRight");
  await s.knapp("Sköt om");
  await gick(0, "djurets panel");
  await s.tangent("Escape", s.rot.querySelector(".rum3d-djur"));
  const dialog = document.createElement("dialog");
  dialog.setAttribute("open", "");
  document.body.append(dialog);
  await gick(0, "en dialog");
  dialog.remove();
  const panel = document.createElement("div");
  panel.className = "varld-panel";
  s.rot.append(panel);
  await gick(0, "husets panel");
  s.yta.dispatchEvent(new rigg.Handelse("pointerdown", { button: 1 }));
  await gick(20, "panelen är öppen men eleven möblerar");
  panel.remove();
  await s.gaIn();
  await gick(20, "går i rummet");
});

test("tiden tar slut: rummet pausas, allt annat går inte att nå, och tiden sparas", async () => {
  const s = await oppna(elev(anvand(290)));
  await ga(s, 12);
  assert.match(ruta(s).textContent, /Rumstiden är slut\. Ditt rum väntar på dig\./);
  assert.equal(klocka(s).hidden, true);
  assert.equal([...s.rot.children].filter((e) => e !== ruta(s) && e !== klocka(s)).every((e) => e.inert === true), true);
  assert.equal(s.titel.inert, true);
  await ga(s, 61);
  assert.deepEqual(s.sd().rumstid, { dag: DAG, anvant: 300, snabb: 0 }, "inom en minut, också när rutan är öppen");
  assert.ok(await s.knapp("Plugga"));
  assert.equal(globalThis.window.location.hash, "#/elev/plugga");
  await assert.rejects(s.knapp("Tillbaka in"), /ingen knapp/);
  await assert.rejects(s.knapp("Läxor"), /ingen knapp/, "det finns ingen läxa");
  assert.doesNotMatch(ruta(s).textContent, /2D/);
  await s.stang();
  assert.equal(s.titel.inert, false, "nästa rum har samma toppfält");
});

test("mitt i en flytt: saken ställs ner där den är, eller där den stod, och allt sparas", async () => {
  for (const [steg, flyttad] of [[["ArrowRight", "ArrowRight"], true], [Array(20).fill("ArrowRight"), false]]) {
    const s = await oppna(elev(anvand(298)));
    await s.tangent("ArrowRight");
    await s.tangent("Enter");
    for (const p of steg) await s.tangent(p);
    await ga(s, 3);
    assert.ok(ruta(s));
    await s.stang();
    const { soffa } = s.sd().room.tre.saker;
    assert.deepEqual([soffa.x !== 0 || soffa.z !== 0, Object.keys(s.sd().room.tre.saker).length], [flyttad, 1]);
  }
});

test("något nytt ur lådan i handen när tiden tar slut: det finns kvar, i rummet eller i lådan", async () => {
  const s = await oppna(elev(anvand(299)));
  await s.knapp("lampa", s.rot.querySelector(".rum3d-lada")).catch(() => s.knapp("Golvlampa", s.rot.querySelector(".rum3d-lada")));
  await ga(s, 3);
  assert.ok(ruta(s));
  await s.stang();
  assert.deepEqual(s.sd().ownedItems, ["soffa", "lampa"]);
  assert.ok(s.sd().room.tre.saker.soffa);
});

test("räkna: varje rätt svar ger 10 sekunder och inga mynt, ett fel ger inget, och sedan går eleven in igen", async () => {
  const s = await oppna(elev({ ...anvand(300), coins: 5 }));
  await ga(s, 1);
  await s.knapp("Räkna");
  await svara(s);
  await svara(s, false);
  await svara(s);
  assert.match(ruta(s).textContent, /Du har 0:20/);
  await ga(s, 60);
  assert.match(ruta(s).textContent, /Du har 0:20/, "klockan står still när eleven räknar");
  await s.knapp("Tillbaka in");
  assert.deepEqual([ruta(s), s.yta.inert, s.titel.inert], [null, false, false]);
  await ga(s, 5);
  nara(kvar(s), 15);
  await ga(s, 20);
  assert.ok(ruta(s), "och tar slut igen");
  await s.stang();
  assert.deepEqual([s.sd().rumstid, s.sd().coins], [{ dag: DAG, anvant: 320, snabb: 20 }, 5]);
});

test("rutan öppnas och stängs om och om igen: ändå högst en skrivning i minuten, och det sista skrivs när eleven lämnar", async () => {
  let skrivna = 0;
  t.rigg.data.sparrTx = async () => { skrivna++; };
  const s = await oppna(elev(anvand(295)));
  for (let i = 0; i < 4; i++) {
    await ga(s, 11);
    assert.ok(ruta(s), `varv ${i}`);
    await s.knapp("Räkna");
    await svara(s);
    if (i < 3) await s.knapp("Tillbaka in");
  }
  assert.ok(skrivna <= 1, `${skrivna} skrivningar på 45 sekunder`);
  await ga(s, 61);
  assert.equal(s.sd().rumstid.snabb, 40, "skrivs inom en minut medan rutan är öppen");
  const fore = skrivna;
  await svara(s);
  await s.stang();
  assert.deepEqual([s.sd().rumstid.snabb, skrivna], [50, fore + 1]);
});

test("påfyllningen stannar vid 5 minuter, och går inte att börja om samma dag", async () => {
  const s = await oppna(elev(anvand(300)));
  await ga(s, 1);
  await s.knapp("Räkna");
  for (let i = 0; i < 40 && s.rot.querySelector(".fa-form"); i++) await svara(s);
  assert.equal(s.rot.querySelector(".fa-form"), null);
  assert.match(ruta(s).textContent, /Du har 5:00/);
  assert.match(ruta(s).textContent, /all extra tid för i dag/);
  await assert.rejects(s.knapp("Räkna"), /ingen knapp/);
  await s.stang();
  assert.equal(s.sd().rumstid.snabb, 300);
});

test("eleven gick i rummet när tiden tog slut, och går igen efteråt. Möbleringen fungerar också", async () => {
  const s = await oppna(elev(anvand(280)));
  await s.gaIn();
  await ga(s, 22);
  assert.ok(ruta(s));
  assert.equal(s.rot.classList.contains("rum3d-inne"), false);
  await s.knapp("Räkna");
  await svara(s);
  await s.knapp("Tillbaka in");
  for (let i = 0; i < 400 && !s.rot.classList.contains("rum3d-inne"); i++) await new Promise((r) => setTimeout(r, 2));
  assert.equal(s.rot.classList.contains("rum3d-inne"), true);
  await s.knapp("Möblera");
  await s.tangent("ArrowRight");
  assert.match(s.rot.querySelector(".rum3d-vald").textContent, /soffa/i);
});

test("högst en skrivning i minuten, och en när eleven lämnar", async () => {
  const s = await oppna();
  await ga(s, 58);
  assert.equal(s.sd().rumstid, undefined);
  let forra = null, skrivna = 0;
  for (let i = 0; i < 180; i++) {
    await ga(s, 1);
    const nu = JSON.stringify(s.sd().rumstid);
    if (nu !== forra && nu) skrivna++;
    forra = nu;
  }
  assert.ok(skrivna >= 3 && skrivna <= 4, `${skrivna} skrivningar på 3 minuter`);
  await ga(s, 10);
  await s.stang();
  nara(s.sd().rumstid.anvant, 249);
});

test("midnatt i svensk sommartid: ny starttid, nytt kvitto, och en öppen ruta går att lämna", async () => {
  await kvitto({ ovning: 3 }, "2026-10-06");
  const s = await oppna(elev(anvand(300)), { nar: Date.parse("2026-10-05T21:59:30Z") });
  await ga(s, 1);
  assert.ok(ruta(s));
  let slapp;
  rigg.data.sparrLas = (ref) => (ref.path?.endsWith("myntDag/2026-10-06") ? new Promise((r) => { slapp = r; }) : undefined);
  await ga(s, 35);
  assert.match(ruta(s).textContent, /Du har 5:00/, "starttiden gäller medan det nya kvittot läses");
  slapp();
  await vakna(s);
  assert.match(ruta(s).textContent, /Du har 5:30/);
  await s.knapp("Tillbaka in");
  await ga(s, 10);
  await s.stang();
  assert.equal(s.sd().rumstid.dag, "2026-10-06");
  nara(s.sd().rumstid.anvant, 10);
});

test("djuren: hästen får mat och ger sin gåva fast tiden är slut", async () => {
  const hast = { uid: "animal_horse#1", id: "animal_horse", name: "Blixten", trivsel: 50, lastFedAt: START - 2 * 86400000, lastGiftAt: null };
  const s = await oppna(elev({ ...anvand(300), coins: 5, farm: { animals: [{ ...hast, trivsel: 80 }] } }));
  await ga(s, 1);
  window.location.hash = "";
  document.body.classList.toggle("med-sidomeny", true); // testets sida har ingen meny, så renderTopbar tar bort klassen
  await s.knapp("Mata djuren");
  for (let i = 0; i < 200 && !/mätta/.test(ruta(s).textContent); i++) await new Promise((r) => setTimeout(r, 2));
  assert.match(ruta(s).textContent, /Djuren är mätta, och du fick 8 mynt!/);
  assert.deepEqual([s.sd().coins, s.sd().farm.animals[0].trivsel], [13, 85]);
  await vakna(s);
  assert.equal(document.body.classList.contains("med-sidomeny"), false, "sidomenyn ritas om, så att mynten syns direkt");
  await assert.rejects(s.knapp("Mata djuren"), /ingen knapp/);
});
