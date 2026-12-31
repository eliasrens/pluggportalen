// Rumstid (#1022) i den riktiga rumssidan: lärarens val, klasserna, flikarna, elevbytet, felen, besöket och fokusläget. Klockan är riggens.
// Kör: node --test test/rum3d-rumstid-lage.test.js
import { after, afterEach, before, test } from "node:test";
import assert from "node:assert/strict";
import { anvand, elev, klass, klocka, kvar, nara, ruta, skapaTidsrigg } from "./helpers/rum3d-rumstid.js";

let tidSparning, t, rigg, ga, kvitto, logg, oppna, vakna, watch;
before(async () => {
  t = await skapaTidsrigg();
  ({ tidSparning } = await import("../src/rum3d/rumstid-spara.js"));
  ({ rigg, ga, kvitto, logg, oppna, vakna, watch } = t);
});
afterEach(() => t.efterVarje());
after(() => t.stada());

test("läget av, saknat eller trasigt: ingen klocka, ingen ruta, inget kvitto läses och ingen rumstid skrivs", async () => {
  for (const v of [undefined, false, "ja", 1]) {
    const s = await oppna(elev(anvand(300)), { klass4a: klass(v) });
    await ga(s, 400);
    assert.deepEqual([klocka(s), ruta(s), logg("myntDag").length], [null, null, 0], String(v));
    await s.stang();
    assert.deepEqual(s.sd().rumstid, anvand(300).rumstid);
    assert.equal(logg("skriv").length, 1, "bara riggen, som lade in eleven");
    assert.equal(localStorage.getItem("pp:rum3d:tid:elev1"), null);
  }
});

test("två klasser: klockan gäller bara när båda har läget på", async () => {
  for (const [andra, pa] of [[klass(true), true], [klass(false), false], [klass(undefined), false]]) {
    const s = await oppna(elev(), { slojd: { ...andra, name: "Slöjd" } });
    assert.equal(!!klocka(s), pa);
    await s.stang();
  }
});

test("omladdning: tiden fortsätter där den var, också när inget hann sparas", async () => {
  const s = await oppna();
  await ga(s, 50);
  const fore = kvar(s);
  assert.equal(s.sd().rumstid, undefined, "inte sparat än");
  await rigg.data.loggaIn("elev1");
  rigg.data.sparrTx = async () => { throw new Error("sidan stängdes"); };
  console.warn = () => {};
  await s.stang();
  rigg.data.sparrTx = null;
  nara(kvar(await oppna(elev())), fore - 1);
});

test("två flikar samtidigt: tiden räknas en gång", async () => {
  const a = await oppna();
  const b = await rigg.oppna(a.sd());
  await ga(a, 60); // båda rummen får varje bild
  nara(kvar(a), 239, "första fliken");
  assert.equal(kvar(a), kvar(b));
  await b.stang();
  await a.stang();
  nara(a.sd().rumstid.anvant, 62);
});

test("en flik som var dold över midnatt: dagens räkning från en annan flik finns kvar", async () => {
  const a = await oppna(elev(), { nar: Date.parse("2026-10-05T21:50:00Z") }); // 23.50 i Sverige
  document.visibilityState = "hidden";
  document.dispatchEvent(new t.rigg.Handelse("visibilitychange"));
  await ga(a, 1);
  t.hoppa(10 * 3600);
  tidSparning("elev1").satt("2026-10-06", { anvant: 280, mynt: 0, skrivet: Date.now(), senast: Date.now() }); // flik B
  document.visibilityState = "visible";
  document.dispatchEvent(new t.rigg.Handelse("visibilitychange"));
  await new Promise((r) => setTimeout(r, 20)); // kvittot svarar före nästa bild
  await vakna(a);
  nara(kvar(a), 17);
});

test("byte av elev på samma dator: var och en har sin egen tid", async () => {
  const a = await oppna(elev(), { uid: "elev1" });
  await ga(a, 100);
  await a.stang();
  const b = await oppna(elev(), { uid: "elev2" });
  nara(kvar(b), 299);
  await b.stang();
  nara(rigg.data.las("elev1").rumstid.anvant, 101);
  nara(rigg.data.las("elev2").rumstid.anvant, 1);
});

test("läraren slår av och på läget medan eleven är inne: det märks direkt, och av skriver inget mer", async () => {
  const s = await oppna(elev(anvand(298)));
  await ga(s, 3);
  assert.ok(ruta(s));
  const fore = JSON.stringify(s.sd().rumstid);
  await rigg.data.sattKlass("4a", klass(false));
  await ga(s, 1);
  assert.deepEqual([ruta(s), klocka(s), s.yta.inert], [null, null, false]);
  await s.tangent("ArrowRight");
  assert.match(s.rot.querySelector(".rum3d-vald").textContent, /soffa/i, "rummet fungerar igen");
  await ga(s, 120);
  assert.equal(JSON.stringify(s.sd().rumstid), fore);
  await rigg.data.sattKlass("4a", klass(true));
  await vakna(s);
  assert.ok(ruta(s));
  assert.equal(logg("classes").filter((rad) => !rad.startsWith("skriv")).length, 0, "inga nya läsningar av klassen");
});

test("eleven tas bort ur klassen med läget på: då gäller den andra klassen", async () => {
  const s = await oppna(elev(), { slojd: klass(false) });
  assert.equal(klocka(s), null);
  await rigg.data.sattKlass("slojd", null);
  await vakna(s);
  assert.ok(klocka(s));
});

test("kvittot går inte att läsa: ingen stängs ute, och det provas igen", async () => {
  console.warn = () => {};
  const trasigt = async (ref) => { if (ref.path?.includes("myntDag")) throw new Error("inget svar"); };
  await kvitto({ ovning: 60 });
  rigg.data.sparrLas = trasigt;
  const s = await oppna(elev(anvand(300)));
  nara(kvar(s), 299, "starttiden");
  await ga(s, 10);
  assert.equal(ruta(s), null);
  rigg.data.sparrLas = null;
  await ga(s, 20);
  await ga(s, 1);
  const sist = kvar(s);
  assert.ok(sist > 595 && sist <= 600, `mynten räknas när kvittot går att läsa, och reserven har inte sparats som använd: ${sist}`);
  rigg.data.sparrLas = trasigt;
  await s.stang();
  nara(kvar(await oppna(s.sd())), sist - 1, "det senast lästa gäller");
});

test("eleven har pluggat i en annan flik: tiden finns när hen kommer tillbaka", async () => {
  const s = await oppna(elev(anvand(300)));
  await ga(s, 1);
  assert.ok(ruta(s));
  await kvitto({ ekv: 6 });
  for (const lage of ["hidden", "visible"]) {
    document.visibilityState = lage;
    document.dispatchEvent(new rigg.Handelse("visibilitychange"));
    await ga(s, 1);
  }
  await ga(s, 1);
  assert.match(ruta(s).textContent, /Du har 1:00/);
});

test("rutan utan 3D: ingen klocka och inget räknas", async () => {
  await oppna().then((s) => s.stang());
  const fore = JSON.parse(localStorage.getItem("pp:rum3d:tid:elev1")).anvant;
  const s = await rigg.oppna(elev(), { laddaScen: async () => null });
  for (let i = 0; i < 100 && !s.rot.querySelector(".rum3d-reserv"); i++) await new Promise((r) => setTimeout(r, 2));
  await ga(s, 30);
  assert.deepEqual([klocka(s), JSON.parse(localStorage.getItem("pp:rum3d:tid:elev1")).anvant], [null, fore]);
});

test("besöket hos en klasskamrat kostar ingen tid", async () => {
  await oppna().then((s) => s.stang());
  const fore = localStorage.getItem("pp:rum3d:tid:elev1");
  const { fs } = rigg.data;
  await fs.setDoc(fs.doc(fs.db, "students/elev2"), { namn: "Bilal", username: "elev2", classId: "4a", classIds: ["4a"] });
  await fs.setDoc(fs.doc(fs.db, "students/elev1"), { namn: "Alva", username: "elev1", classId: "4a", classIds: ["4a"] });
  rigg.data.satt("elev2", elev());
  const b = await rigg.besok("elev1", "?id=elev2");
  assert.ok(b.rot);
  await b.steg(30, 5);
  assert.equal(b.rot.querySelector(".rum3d-tid"), null);
  assert.equal(localStorage.getItem("pp:rum3d:tid:elev1"), fore);
});

test("fokusläge på provet: låset gäller, och rummet stängs utan fel mitt i rutan", async () => {
  const s = await oppna(elev(anvand(300)));
  await ga(s, 1);
  assert.ok(ruta(s));
  await rigg.data.sattKlass("4a", { ...klass(true), lock: { mal: { typ: "lasresan" }, till: Date.now() + 600000, doljOvrigt: true } });
  const grind = watch.aktuellGrind();
  assert.equal(grind.allows("/elev/rum", new URLSearchParams()), false);
  s.lager.remove(); // routern byter sida
  await ga(s, 1);
  assert.equal(ruta(s)?.parentNode ?? null, null);
  assert.equal(s.titel.inert, false);
});
