// ============================================================================
// Rummet i 3D (#1010): scenen. Ritanrop, reservbilder, kamera, skuggor, lampor och minne.
// Kör: node --test test/rum3d-scen.test.js
//
// Jämför bara tal och namn, aldrig three-objekt: assert äter flera GB på att beskriva dem (#970).
// ============================================================================
import { after, afterEach, before, test } from "node:test";
import assert from "node:assert/strict";
import { YTOR, ritanrop, skapaRumRigg } from "./helpers/rum3d-scen.js";
import { receptFor } from "../src/rum3d/recept.js";
import { ALLA_SAKER, exempelRum } from "../preview/rum-3d-exempel.js";

let rigg, T;
before(async () => { rigg = await skapaRumRigg(); T = rigg.T; });
afterEach(() => rigg.stangAlla());
after(() => rigg.stada());

const varv = Array.from({ length: 16 }, (_, i) => (i * Math.PI) / 8);

test("40 saker blir högst 120 ritanrop, från alla håll, med och utan recept", () => {
  // Det som hänger på en vägg som inte syns ritas inte. Minst 30 av 40 saker syns alltid.
  for (const o of [{}, { blandat: true }, { litet: true }, { litet: true, blandat: true }, { kvall: true }]) {
    const { scen } = rigg.starta({ antal: 40, lugnt: true, ...o });
    assert.equal(scen.tre.saker.alla().length, 40, JSON.stringify(o));
    for (const v of varv) {
      scen.ruta(0, 0);
      const antal = ritanrop(T, scen.tre.scen, scen.tre.kamera);
      assert.ok(antal > 30 && antal <= 120, `${antal} ritanrop vid ${v} ${JSON.stringify(o)}`);
      scen.snurra(Math.PI / 8);
    }
    rigg.stang(scen);
  }
});

test("varje sak ritas, också okända och de utan recept, med högst tre ritanrop", () => {
  const { scen } = rigg.starta({ antal: 0 });
  for (const id of [...ALLA_SAKER, "sak-fran-framtiden", "hrpokal-varlden", "hrpokal-schack-kung", "mystery-egg"]) {
    const vagg = receptFor(id).sort === "vagg";
    scen.visaSaker({ [id]: vagg ? { vagg: 0, u: 0, y: 1.5 } : { x: 0, z: 0, r: 0 } });
    const o = scen.tre.saker.objekt(id), matt = new T.Box3().setFromObject(o.grupp).getSize(new T.Vector3());
    const antal = ritanrop(T, o.grupp, scen.tre.kamera);
    assert.ok(antal >= 1 && antal <= 3, `${id}: ${antal}`);
    assert.ok(Math.max(matt.x, matt.y, matt.z) > 0.2, `${id} är för liten`);
    assert.ok(o.recept.delar || o.kropp.material.map, `${id} har en bild`);
  }
});

test("likadana saker delar form och bild", () => {
  const { scen } = rigg.starta({ antal: 0 });
  scen.visaSaker({ stol: { x: 0, z: 0, r: 0 }, "stol#2": { x: 1, z: 0, r: 1 }, pahittad: { x: 2, z: 0, r: 0 }, "pahittad#2": { x: 3, z: 0, r: 0 } }); // utan recept
  const o = (nyckel) => scen.tre.saker.objekt(nyckel);
  assert.ok(o("stol").kropp.geometry === o("stol#2").kropp.geometry);
  assert.ok(o("pahittad").kropp.material === o("pahittad#2").kropp.material);
  assert.equal(JSON.stringify(scen.tre.saker.antal()), '{"former":1,"bilder":1}');
});

/** Var hamnar hörnen i bilden, i px från uppe till vänster? */
function horn({ tre: { kamera, skal } }, matt, yta) {
  kamera.updateMatrixWorld();
  const punkter = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    punkter.push([sx * (matt.b / 2 + 0.24), -0.35, sz * (matt.d / 2 + 0.24)], [sx * (matt.b / 2 + 0.24), 0, sz * (matt.d / 2 + 0.24)]);
    const syns = [0, 1, 2, 3].filter((v) => skal.vaggar[v].visible);
    if (syns.includes(sx < 0 ? 1 : 3) || syns.includes(sz < 0 ? 0 : 2)) punkter.push([sx * matt.b / 2, matt.h, sz * matt.d / 2]);
  }
  return punkter.map((p) => {
    const v = new T.Vector3(...p).project(kamera);
    return { x: ((v.x + 1) / 2) * yta.bredd, y: ((1 - v.y) / 2) * yta.hojd };
  });
}

function synsHelt(scen, litet, yta, plats) {
  scen.ruta(0, 0);
  for (const { x, y } of horn(scen, exempelRum({ litet }).matt, yta))
    assert.ok(x >= 0 && x <= yta.bredd && y >= yta.topp && y <= yta.hojd - yta.lada, `${plats}: ${x | 0}, ${y | 0}`);
}

test("hela rummet syns ovanför lådan på dator, platta och mobil vid start, hur man än snurrar", () => {
  for (const [namn, yta] of Object.entries(YTOR)) for (const litet of [false, true]) {
    const { scen } = rigg.starta({ yta, litet, antal: 0, lugnt: true });
    for (const v of varv) {
      synsHelt(scen, litet, yta, `${namn} litet=${litet} varv ${v}`);
      scen.snurra(Math.PI / 8);
    }
    rigg.stang(scen);
  }
});

/** Avståndet från kameran till golvets mitt, och var mitten hamnar i höjdled. */
function avstand(scen) {
  scen.ruta(0, 0);
  const { kamera } = scen.tre;
  kamera.updateMatrixWorld();
  return { bort: kamera.position.length(), y: new T.Vector3(0, 0, 0).project(kamera).y };
}

test("att snurra och luta ändrar aldrig avståndet, inte ens i ändlägena", () => {
  for (const [namn, yta] of Object.entries(YTOR)) for (const litet of [false, true]) for (const zoom of [1, 0.5]) {
    const { scen } = rigg.starta({ yta, litet, antal: 0, lugnt: true });
    scen.zooma(zoom);
    const { mal } = scen.tre.rumKamera, fran = avstand(scen), malFran = mal.avstand;
    for (const rad of [-9, 9]) {
      scen.luta(rad);
      for (const v of varv) {
        scen.snurra(Math.PI / 8);
        const nu = avstand(scen), plats = `${namn} litet=${litet} zoom ${zoom} luta ${rad} varv ${v}`;
        assert.equal(mal.avstand, malFran, plats);
        assert.ok(Math.abs(nu.bort - fran.bort) < 1e-9 && Math.abs(nu.y - fran.y) < 1e-9, `${plats}: ${nu.bort} mot ${fran.bort}`);
      }
    }
    rigg.stang(scen);
  }
});

const elevens = ({ tre: { rumKamera: { mal } } }) => [mal.vinkel, mal.lutning, mal.zoom].map((t) => +t.toFixed(9)).join();

test("en ändrad yta, färg eller nytt golv behåller elevens zoom, lutning och vridning. Visa hela rummet återställer allt", () => {
  const { scen } = rigg.starta({ antal: 0, lugnt: true }), start = elevens(scen), { mal, nu } = scen.tre.rumKamera;
  const rum = exempelRum({ antal: 0 });
  scen.snurra(1 + 6 * Math.PI);
  scen.luta(-0.4);
  scen.zooma(0.6);
  const egen = elevens(scen);
  for (const yta of [{ ...YTOR.dator, lada: 0 }, YTOR.mobil, YTOR.dator]) {
    scen.storlek(yta);
    assert.equal(elevens(scen), egen, JSON.stringify(yta));
  }
  scen.visaRum({ ...rum, golv: "rutigt" });
  assert.equal(elevens(scen), egen);
  scen.ruta(0, 0);
  scen.hem();
  assert.equal(elevens(scen), start);
  assert.ok(Math.abs(nu.vinkel - mal.vinkel) <= Math.PI, "kortaste vägen hem");
  synsHelt(scen, false, YTOR.dator, "efter Visa hela rummet");
});

test("efter ett rumsbyte syns hela rummet, också när eleven hade zoomat och lutat", () => {
  for (const [namn, yta] of Object.entries(YTOR)) for (const litet of [false, true]) {
    const { scen } = rigg.starta({ yta, antal: 0, rum: { ...exempelRum({ antal: 0 }), index: 0 } });
    scen.snurra(2);
    scen.luta(-0.5);
    scen.zooma(0.4);
    scen.ruta(0.1, 16);
    scen.visaRum({ ...exempelRum({ litet, antal: 0 }), index: 1 });
    synsHelt(scen, litet, yta, `${namn} litet=${litet}`);
    rigg.stang(scen);
  }
});

test("rummet fyller ytan: minst två tredjedelar av bredden eller höjden", () => {
  for (const [namn, yta] of Object.entries(YTOR)) {
    const { scen } = rigg.starta({ yta, antal: 0 });
    const h = horn(scen, exempelRum().matt, yta), vidd = (k) => Math.max(...h.map((p) => p[k])) - Math.min(...h.map((p) => p[k]));
    const del = Math.max(vidd("x") / yta.bredd, vidd("y") / (yta.hojd - yta.topp - yta.lada));
    assert.ok(del > 0.66, `${namn}: ${del}`);
    rigg.stang(scen);
  }
});

test("väggarna närmast kameran är borta, och sakerna på dem", () => {
  const { scen } = rigg.starta({ antal: 0, lugnt: true });
  scen.visaSaker(Object.fromEntries([0, 1, 2, 3].map((vagg) => [vagg ? `tavla#${vagg + 1}` : "tavla", { vagg, u: 0, y: 1.5 }])));
  for (const v of varv) {
    scen.ruta(0, 0);
    const { skal, saker, kamera } = scen.tre;
    const syns = skal.vaggar.map((w) => w.visible);
    assert.equal(syns.join(), [kamera.position.z > -3, kamera.position.x > -4, kamera.position.z < 3, kamera.position.x < 4].join(), `varv ${v}`);
    assert.ok(syns.filter(Boolean).length >= 2);
    assert.equal(saker.alla().map((o) => o.grupp.visible).join(), syns.join());
    scen.snurra(Math.PI / 8);
  }
});

test("Låg: inga skuggor och inga konturer på småsaker. Mellan och Hög har båda", () => {
  const { scen } = rigg.starta({ antal: 23, niva: 0 });
  const konturer = () => {
    const alla = scen.tre.saker.alla().filter((o) => o.recept.delar);
    return ["golv", "smasak"].map((sort) => alla.filter((o) => o.recept.sort === sort).every((o) => o.kropp.geometry.drawRange.count === Infinity)).join();
  };
  assert.equal(`${scen.tre.ljus.sol.castShadow} ${konturer()}`, "false true,false");
  scen.satNiva(1);
  assert.equal(`${scen.tre.ljus.sol.castShadow} ${konturer()}`, "true true,true");
});

test("Låg ritas i lägre upplösning än Hög", () => {
  const faktor = [0, 2].map((niva) => {
    const { scen, ritat } = rigg.starta({ niva });
    rigg.stang(scen);
    return ritat.faktor;
  });
  assert.ok(faktor[0] < faktor[1], faktor.join());
});

test("högst tre lampor lyser, bara på kvällen, och en släckt lampa lämnar plats åt nästa", () => {
  const { scen } = rigg.starta({ antal: 0 });
  const lyser = () => scen.tre.ljus.lampor.filter((l) => l.visible && l.intensity > 0).length;
  scen.visaSaker(Object.fromEntries([1, 2, 3, 4, 5].map((n) => [n > 1 ? `lampa#${n}` : "lampa", { x: n - 3, z: 0, r: 0 }])));
  assert.equal(lyser(), 0);
  scen.satKvall(true);
  assert.equal(lyser(), 3);
  assert.equal(scen.tre.ljus.lampor[0].position.x, -2);
  scen.tand("lampa", false);
  assert.equal(lyser(), 3);
  assert.equal(scen.tre.ljus.lampor[0].position.x, -1);
  for (const n of [2, 3, 4]) scen.tand(`lampa#${n}`, false);
  assert.equal(lyser(), 1);
});

test("på kvällen är det natt i fönstret", () => {
  const { scen } = rigg.starta({ antal: 0 });
  let fonster;
  scen.tre.scen.traverse((o) => { if (o.userData.nyckel === "fonster") fonster = o.children[0]; });
  const dag = fonster.geometry.id;
  scen.satKvall(true);
  assert.notEqual(fonster.geometry.id, dag);
  scen.satKvall(false);
  assert.equal(fonster.geometry.id, dag);
});

test("skuggan räknas om när något flyttas, inte när kameran rör sig", () => {
  const { scen, ritat } = rigg.starta();
  const fore = ritat.skuggor;
  scen.snurra(1);
  for (let i = 1; i < 30; i++) scen.ruta(0.016, i * 16);
  assert.equal(ritat.skuggor, fore);
  scen.visaSaker({ stol: { x: 0, z: 0, r: 0 } });
  for (let i = 30; i < 60; i++) scen.ruta(0.016, i * 16);
  assert.equal(ritat.skuggor, fore + 1);
});

test("i vila ritas två bilder i sekunden, och en rörelse väcker scenen", () => {
  const { scen } = rigg.starta();
  const under = (fran, sek) => {
    let antal = 0;
    for (let i = 0; i < sek * 60; i++) if (scen.ruta(1 / 60, fran + (i * 1000) / 60)) antal++;
    return antal;
  };
  under(0, 20); // de första 16 sekunderna ritas allt
  const vila = under(20000, 10);
  assert.ok(vila >= 18 && vila <= 21, `${vila} bilder på 10 sekunder`);
  scen.snurra(1);
  assert.ok(under(30000, 1) > 40);
});

test("lugnt: kameran hoppar direkt. Annars glider den", () => {
  for (const lugnt of [true, false]) {
    const { scen } = rigg.starta({ lugnt });
    const { nu } = scen.tre.rumKamera, fran = nu.vinkel;
    scen.snurra(1);
    scen.ruta(0.016, 16);
    const gjort = nu.vinkel - fran;
    assert.ok(lugnt ? Math.abs(gjort - 1) < 1e-9 : gjort > 0 && gjort < 0.5, `${lugnt}: ${gjort}`);
    rigg.stang(scen);
  }
});

/** Räknar allt på grafikkortet som skapas och som släpps: former, material och bilder. */
function raknare(scen, kvar) {
  scen.tre.scen.traverse((o) => {
    if (!o.isMesh) return;
    for (const r of [o.geometry, o.material, o.material.map]) {
      if (!r || kvar.has(r)) continue;
      kvar.add(r);
      r.addEventListener("dispose", () => kvar.delete(r));
    }
  });
}

test("tio öppningar och tio rumsbyten lämnar inget kvar", () => {
  const kvar = new Set();
  for (let i = 0; i < 10; i++) {
    const { scen, ritat } = rigg.starta({ antal: 40, blandat: i % 2 === 0, kvall: i % 3 === 0 });
    raknare(scen, kvar);
    rigg.stang(scen);
    assert.equal(kvar.size, 0, `öppning ${i}: ${[...kvar].map((r) => r.type ?? r.constructor.name)}`);
    assert.equal(ritat.slappt, 1);
  }
  const { scen } = rigg.starta({ antal: 0 });
  let tomt = 0; // efter första varvet: då finns också det som alla platta bilder delar
  for (let i = 0; i < 10; i++) {
    scen.visaRum(exempelRum({ antal: 40, litet: i % 2 === 0, blandat: true, golv: ["tragolv", "rutigt"][i % 2] }));
    raknare(scen, kvar);
    assert.ok(kvar.size > tomt + 20);
    scen.visaRum(exempelRum({ antal: 0 }));
    raknare(scen, kvar);
    tomt ||= kvar.size;
    assert.equal(kvar.size, tomt, `byte ${i}`);
  }
  rigg.stang(scen);
  assert.equal([...kvar].map((r) => r.type ?? r.constructor.name).join(), "");
  assert.equal(rigg.rig.lyssnare(rigg.rig.fonster) + rigg.rig.lyssnare(rigg.rig.doc), 0);
});
