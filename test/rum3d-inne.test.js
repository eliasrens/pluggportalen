// Gå i 3D-rummet (#1012): krockar, dörrar, tangenter, minne och minskad rörelse. Mot den riktiga scenen.
import { after, afterEach, before, test } from "node:test";
import assert from "node:assert/strict";
import { installeraFirebaseStubbe } from "./helpers/firebase-stub-loader.js";
import { skapaInneRigg } from "./helpers/rum3d-inne.js";
import { rumsvaror, slump } from "./helpers/rum3d-elev.js";

installeraFirebaseStubbe();
let rigg, skapaMoblering, receptAv, vagFri, krockar, rumDorrar, dorrGolv, skapaGolv, platsIRum;
before(async () => {
  rigg = await skapaInneRigg();
  ({ skapaMoblering } = await import("../src/rum3d/rum-mobler.js"));
  ({ receptAv, vagFri, krockar } = await import("../src/rum3d/rum-ledigt.js"));
  ({ rumDorrar, dorrGolv } = await import("../src/rum3d/rum-dorrar.js"));
  ({ skapaGolv } = await import("../src/rum3d/rum-golv.js"));
  ({ platsIRum } = await import("../src/rum3d/rum-plats.js"));
});
afterEach(() => rigg.efterVarje());
after(() => rigg.stada());

const OSTER = 0, VASTER = Math.PI;
const nara = (a, b, tal = 0.05) => Math.abs(a - b) <= tal;

/** Möbeln figuren står i, räknat för sig: utan mattor, väggsaker, djur och småsaker på bord. */
function inutiMobel(rum, { x, z }) {
  return Object.entries(rum.saker).find(([n, p]) => {
    if ("vagg" in p || p.pa || receptAv(n).sort === "matta") return false;
    const { yta } = receptAv(n), [b, d] = p.r % 2 ? [yta[1], yta[0]] : yta, plats = platsIRum(rum.saker, n);
    return Math.abs(x - plats.x) < b / 2 - 1e-6 && Math.abs(z - plats.z) < d / 2 - 1e-6;
  })?.[0];
}

/** En elev med ett till fyra rum där varje rum har möblerats på måfå. */
function slumpadBostad(fro) {
  const s = slump(fro * 131 + 7), varor = rumsvaror().map((v) => v.id);
  const saker = Array.from({ length: s.hel(45) }, () => s.ur(varor)), ownedCounts = {};
  for (const id of saker) ownedCounts[id] = (ownedCounts[id] ?? 0) + 1;
  const extra = ["rum-2", "rum-litet-1", "rum-3"].filter(() => s.chans(0.5));
  const spar = {
    sd: { ownedItems: [...extra, ...Object.keys(ownedCounts)], ownedCounts, room: {} }, pokaler: null,
    andra(fn, vad) {
      const svar = fn(this.sd, vad, { pokaler: null });
      if (svar.ok) this.sd = svar.sd;
      return svar;
    },
  };
  const m = skapaMoblering({ spar });
  for (const id of saker) {
    m.bytRum(s.hel(m.antalRum));
    if (!m.taUr(id).ok) continue;
    if (!("vagg" in m.hall.punkt)) m.till({ x: (s.tal() - 0.5) * 8, z: (s.tal() - 0.5) * 6, r: s.hel(4) });
    m.slapp();
  }
  return { s, sd: spar.sd, rum: s.hel(m.antalRum) };
}

test("200 slumpat möblerade rum: aldrig in i en möbel eller ut genom väggen, och alltid ut till möbleringen", () => {
  let gick = 0, byten = 0, mobler = 0;
  for (let fro = 1; fro <= 200; fro++) {
    const { s, sd, rum } = slumpadBostad(fro), vad = `frö ${fro}`;
    const g = rigg.gaIn({ sd, start: rum });
    mobler += Object.keys(g.m.rum.saker).length;
    const kolla = () => {
      const p = g.inne.plats, { matt } = g.m.rum;
      assert.equal(p.rum, g.m.rum.index, vad);
      assert.equal(inutiMobel(g.m.rum, p), undefined, `${vad}: ${JSON.stringify(p)}`);
      assert.ok(Math.abs(p.x) <= matt.b / 2 - 0.19 && Math.abs(p.z) <= matt.d / 2 - 0.19, `${vad}: ${JSON.stringify(p)}`);
      return p;
    };
    let forra = kolla();
    for (let i = 0; i < 12; i++) {
      const keys = [s.ur(["w", "ArrowUp", "s"]), ...(s.chans(0.6) ? [s.ur(["a", "d"])] : [])];
      if (s.chans(0.2)) g.tryck(s.ur(["e", " "]));
      keys.forEach((k) => g.ner(k));
      for (let j = 0; j < 8; j++) {
        g.steg(1, s.ur([0.016, 0.05, 0.1])); // också en långsam dator
        const p = kolla();
        gick += Math.hypot(p.x - forra.x, p.z - forra.z) > 0.001 ? 1 : 0;
        forra = p;
      }
      keys.forEach((k) => g.upp(k));
    }
    byten += g.logg.byten.length;
    g.ner("Escape");
    assert.equal(g.logg.ut, 1, vad);
    g.stang();
  }
  assert.ok(gick > 5000 && byten > 10 && mobler > 1000, `${gick} steg, ${byten} rumsbyten, ${mobler} möbler`); // testet provar något
});

test("är platsen innanför dörren upptagen börjar eleven på den närmaste lediga", () => {
  const { inne, m } = rigg.gaIn({ rum: [{ soffa: { x: -2.75, z: 2, r: 0 } }] });
  const { x, z } = inne.plats;
  assert.equal(inutiMobel(m.rum, inne.plats), undefined);
  assert.ok(Math.hypot(x + 3.3, z - 2) < 1.1, `${x}, ${z}`);
});

test("ett helt fullt rum går inte att gå in i, och en liten fläck ger ett tips om Möblera", () => {
  const soffor = {};
  for (let i = 0; i < 12; i++) soffor[i ? `soffa#${i + 1}` : "soffa"] = { x: i % 2 ? 0.75 : -0.75, z: -2.5 + Math.floor(i / 2), r: 0 };
  assert.equal(rigg.harPlats({ index: 1, matt: { b: 3, d: 6, h: 3 }, saker: soffor, djur: {}, fonster: { borta: true } }), false);
  const g = rigg.gaIn({ rum: [{ garderob: { x: -3.5, z: 2.75, r: 0 }, "garderob#2": { x: -3.5, z: 1.25, r: 0 }, "garderob#3": { x: -2.75, z: 2, r: 1 } }] });
  assert.match(g.logg.sagt.join(), /Möblera/);
  g.ner("Escape");
  assert.equal(g.logg.ut, 1);
});

test("tipset om Möblera kommer när en dörr eller det mesta av golvet inte går att nå", () => {
  const sagt = (rum) => {
    const g = rigg.gaIn({ rum }), text = g.logg.sagt.join();
    g.stang();
    return /Möblera/.test(text);
  };
  const ficka = { bokhylla: { x: -2.25, z: 1.25, r: 0 }, "bokhylla#2": { x: -3.25, z: 1.25, r: 0 }, "bokhylla#3": { x: -2.25, z: 2.25, r: 1 } };
  assert.equal(sagt([ficka]), true); // 1,5 × 1,5 meter vid dörren
  assert.equal(sagt([ficka, {}]), true);
  const mur = Object.fromEntries([-2.5, -1.5, -0.5, 0.5, 1.5, 2.5].map((z, i) => [i ? `garderob#${i + 1}` : "garderob", { x: 2.25, z, r: 1 }]));
  assert.equal(sagt([mur, {}]), true); // det mesta av golvet nås, men inte dörren till rum 2
  assert.equal(sagt([mur]), false); // ingen dörr där bakom
  assert.equal(sagt([{ soffa: { x: 0.25, z: -2.5, r: 0 }, matbord: { x: 0, z: 0.25, r: 0 } }, {}]), false);
});

test("mattor går man på, och djuren stänger inte in någon", () => {
  const g = rigg.gaIn({ rum: [{ matta: { x: -1.75, z: 2, r: 0 } }], djur: [{ "hund#1": { x: 0, z: 2 } }] });
  g.ner("w");
  g.steg(60);
  assert.ok(g.inne.plats.x > 2, `${g.inne.plats.x}`);
  assert.ok(g.scen.tre.saker.objekt("djur:hund~1"));
});

test("figuren glider längs en möbel i stället för att fastna", () => {
  const g = rigg.gaIn({ rum: [{ garderob: { x: -1, z: 2.75, r: 0 } }] });
  g.vand(0.35);
  g.ner("w");
  g.steg(60);
  assert.ok(g.inne.plats.x < -1.55 && g.inne.plats.z > 2.5, JSON.stringify(g.inne.plats));
});

test("dörrarna: bara köpta rum, i köpordning, och aldrig en dörr för den som har ett rum", () => {
  const dorrar = (antal, i) => rumDorrar({ index: i, antalRum: antal, matt: { b: 8, d: 6, h: 3 }, saker: {}, fonster: null, fonster2d: null }).map((d) => d.till);
  assert.deepEqual(dorrar(1, 0), [null]);
  assert.deepEqual([0, 1].map((i) => dorrar(2, i)), [[null, 1], [0]]);
  assert.deepEqual([0, 3, 6].map((i) => dorrar(7, i)), [[null, 1], [2, 4], [5]]);
  const g = rigg.gaIn({ rum: [{}] });
  assert.equal(g.scen.tre.fast["dorr-nasta"].grupp.visible, false);
  g.vand(VASTER);
  g.ner("w");
  g.steg(40);
  assert.deepEqual([g.logg.byten.length, g.logg.tips], [0, null]);
});

test("genom dörrarna i stora och små rum: in genom rätt dörr, vänd in i rummet", () => {
  const g = rigg.gaIn({ rum: [{}, {}, {}, {}], litet: [1, 3] });
  const gaMot = (hall) => {
    g.vand(hall);
    g.ner("w");
    for (let i = 0, antal = g.logg.byten.length; i < 200 && g.logg.byten.length === antal; i++) g.steg();
    g.upp("w");
    g.steg();
    const { rum, x, z, riktning } = g.inne.plats;
    return { rum, x, z, riktning, halv: g.m.rum.matt.b / 2 };
  };
  for (const till of [1, 2, 3]) {
    const p = gaMot(OSTER);
    assert.ok(p.rum === till && nara(p.x, -p.halv + 0.7, 0.2) && nara(p.z, 2) && nara(Math.cos(p.riktning), 1), JSON.stringify(p));
  }
  for (const till of [2, 1, 0]) {
    const p = gaMot(VASTER);
    assert.ok(p.rum === till && nara(p.x, p.halv - 0.7, 0.2) && nara(p.z, 2) && nara(Math.cos(p.riktning), -1), JSON.stringify(p));
  }
  g.vand(OSTER);
  g.ner("w");
  g.steg(2);
  g.upp("w");
  g.steg();
  assert.equal(g.logg.tips, "gå till rum 2");
  g.tryck("e");
  assert.equal(g.inne.plats.rum, 1);
});

test("hänger det något där nästa dörr ska sitta flyttar dörren sig, inte saken", () => {
  const rum = { index: 0, antalRum: 2, matt: { b: 8, d: 6, h: 3 }, fonster: { borta: true }, fonster2d: null, djur: {}, saker: { tavla: { vagg: 3, u: 1.75, y: 1.5 } } };
  const [, dorr] = rumDorrar(rum);
  assert.ok(Math.abs(dorr.plats.u - 1.75) >= 1 && Math.abs(dorr.plats.u) <= 2.5, JSON.stringify(dorr.plats));
  assert.equal(krockar(rum).length, 0);
  assert.deepEqual(rumDorrar({ ...rum, saker: { tavla: { vagg: 3, u: 1.75, y: 2.5 } } })[1].plats.u, 2); // ovanför dörren
});

test("vägen räknas som fri bara när det går att gå också till nästa dörr, precis som figuren går", () => {
  const mur = Object.fromEntries([-2.5, -1.5, -0.5, 0.5, 1.5, 2.5].map((z, i) => [i ? `garderob#${i + 1}` : "garderob", { x: 2.25, z, r: 1 }]));
  const g = rigg.gaIn({ rum: [mur, {}] });
  assert.equal(vagFri(g.m.rum), false);
  assert.equal(vagFri({ ...g.m.rum, antalRum: 1 }), true);
  // En ruta bred öppning räcker.
  const oppen = { ...g.m.rum, saker: { ...mur, "garderob#6": { x: 2.25, z: -0.5, r: 1 }, "garderob#3": { x: 0, z: -2.75, r: 0 } } };
  delete oppen.saker["garderob#6"];
  assert.equal(vagFri(oppen), true);
});

test("en tangent som hålls nere gäller vidare i nästa rum", () => {
  const g = rigg.gaIn({ rum: [{}, {}] });
  g.ner("ArrowUp");
  for (let i = 0; i < 200 && !g.logg.byten.length; i++) g.steg();
  assert.equal(g.inne.plats.rum, 1);
  const { x } = g.inne.plats;
  g.steg(20);
  assert.ok(g.inne.plats.x > x + 1.5, `${x} → ${g.inne.plats.x}`);
  g.upp("ArrowUp");
  const stannade = g.inne.plats.x;
  g.steg(20);
  assert.equal(g.inne.plats.x, stannade);
});

test("baklänges genom en dörr studsar man inte mellan rummen, och fingret mot kameran gör det inte heller", () => {
  const g = rigg.gaIn({ rum: [{}, {}], start: 1 });
  g.ner("s");
  g.steg(80);
  assert.equal(g.logg.byten.length, 0);
  g.upp("s");
  g.steg();
  g.vand(VASTER);
  g.steg(30);
  const pek = (typ, x, y) => rigg.rig.pek(typ === "pointerup" ? rigg.fonster : g.yta, typ, x, y);
  g.scen.tre.kamera.updateMatrixWorld();
  pek("pointerdown", 400, 300);
  pek("pointermove", 400, 20);
  g.steg(60);
  assert.deepEqual(g.logg.byten, [0]);
  pek("pointermove", 400, 595); // rakt mot kameran, alltså tillbaka mot dörren
  g.steg(5);
  assert.deepEqual(g.logg.byten, [0]);
  pek("pointerup", 400, 595);
});

test("ingen tangent fastnar när fönstret tappar fokus, fliken döljs eller Cmd släpps", () => {
  for (const tappa of [
    () => rigg.fonster.dispatchEvent({ type: "blur" }),
    () => { globalThis.document.hidden = true; globalThis.document.dispatchEvent({ type: "visibilitychange" }); globalThis.document.hidden = false; },
    (g) => g.upp("Meta"),
  ]) {
    const g = rigg.gaIn({ rum: [{}] });
    g.ner("w");
    g.ner("d");
    g.inne.styr.knapp({ x: 0, y: -1 });
    g.steg(5);
    assert.ok(g.inne.plats.x > -3.2);
    tappa(g);
    const fore = JSON.stringify(g.inne.plats);
    g.steg(30);
    assert.equal(JSON.stringify(g.inne.plats), fore);
    g.stang();
  }
});

test("tangenterna i ett textfält, med Ctrl och på en knapp rör inte figuren", () => {
  const g = rigg.gaIn({ rum: [{}] }), i = (tagg) => ({ target: { closest: (v) => (v.includes(tagg) ? {} : null) } });
  const fore = JSON.stringify(g.inne.plats);
  g.ner("w", i("input"));
  g.ner("d", { ctrlKey: true });
  assert.equal(g.ner(" ", i("button")).defaultPrevented, false);
  g.steg(10);
  assert.equal(JSON.stringify(g.inne.plats), fore);
});

test("20 rumsbyten: varken former, material eller bilder blir fler", () => {
  const rum = [
    { soffa: { x: 0, z: -2.5, r: 0 }, lampa: { x: 3.75, z: -2.75, r: 0 }, garderob: { x: 0, z: 0, r: 0 } },
    { matbord: { x: 0, z: -2, r: 0 }, girlang: { vagg: 0, u: 0, y: 2.5 }, barstol: { x: 0.25, z: 0.25, r: 0 } },
  ];
  const g = rigg.gaIn({ rum, djur: [{ "hund#1": { x: 2, z: -1 } }] }), kvar = new Set();
  const rakna = () => {
    g.scen.tre.scen.traverse((o) => {
      if (!o.isMesh) return;
      for (const r of [o.geometry, o.material, o.material.map]) {
        if (!r || kvar.has(r)) continue;
        kvar.add(r);
        r.addEventListener("dispose", () => kvar.delete(r));
      }
    });
    return kvar.size;
  };
  rakna();
  const antal = [];
  for (let i = 0; i < 20; i++) {
    g.vand(i % 2 ? VASTER : OSTER);
    g.ner("w");
    for (let j = 0; j < 200 && g.logg.byten.length === i; j++) g.steg();
    g.upp("w");
    g.steg();
    antal.push(rakna());
  }
  assert.equal(g.logg.byten.length, 20);
  assert.deepEqual([new Set(antal.filter((_, i) => i > 1 && i % 2 === 0)).size, new Set(antal.filter((_, i) => i > 1 && i % 2)).size], [1, 1], antal.join());
  const saker = g.scen.tre.saker.alla().map((o) => o.nyckel).sort().join();
  assert.equal(saker, "djur:hund~1,garderob,lampa,soffa"); // bara rummet man är i
  g.stang();
  assert.equal([...kvar].map((r) => r.type ?? r.constructor.name).join(), "");
  assert.equal(rigg.rig.lyssnare(rigg.fonster) + rigg.rig.lyssnare(rigg.rig.doc), 0);
});

test("minskad rörelse: figuren gungar inte och kameran hoppar. Annars gungar den och kameran glider", () => {
  for (const lugnt of [true, false]) {
    const g = rigg.gaIn({ rum: [{}], lugnt }), hojder = new Set();
    g.ner("w");
    for (let i = 0; i < 20; i++) {
      g.steg();
      hojder.add(g.inne.figur.kropp.position.y);
    }
    g.upp("w");
    const { kamera } = g.scen.tre, efter = () => Math.hypot(kamera.position.x - g.inne.plats.x, kamera.position.z - g.inne.plats.z);
    assert.equal(hojder.size === 1, lugnt);
    assert.equal(nara(efter(), 2.9, 0.001), lugnt, `${efter()}`);
    g.stang();
  }
});

test("mellanslag hoppar, en gång per tryck, och stilla ritas det sällan", () => {
  const g = rigg.gaIn({ rum: [{}], lugnt: true });
  g.steg(500);
  const vila = g.ritat.bilder;
  g.steg(100, 0.016);
  assert.ok(g.ritat.bilder - vila <= 5, `${g.ritat.bilder - vila}`);
  assert.equal(g.ner(" ").defaultPrevented, true);
  g.steg(5);
  assert.ok(g.inne.figur.kropp.position.y > 0.15);
  g.steg(30);
  g.ner(" ", { repeat: true });
  g.steg(5);
  assert.ok(nara(g.inne.figur.kropp.position.y, 0.1, 0.001));
});

test("golvet: varje springa på en ruta går att gå igenom", () => {
  const rum = { index: 0, matt: { b: 8, d: 6, h: 3 }, saker: { garderob: { x: -0.25, z: 0, r: 1 }, "garderob#2": { x: 0.75, z: 0, r: 1 } }, djur: {}, fonster: { borta: true } };
  const golv = skapaGolv(rum);
  let p = { x: 0.25, z: 2 };
  for (let i = 0; i < 80; i++) p = golv.ga(p, 0, -0.1);
  assert.ok(p.z < -2.5, `${p.z}`);
  assert.ok(golv.ga({ x: -0.25, z: 2 }, 0, -40).z > 0.5); // ett jättesteg hoppar inte över något
  assert.equal(dorrGolv(rum.matt, { vagg: 3, u: 2, y: 1 }).riktning, Math.PI);
});
