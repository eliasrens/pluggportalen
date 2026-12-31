// ============================================================================
// Sitta och sova i 3D-rummet (#1029): alla sängar och sittplatser i katalogen, figuren i 3D och den platta, hur den vaknar,
// vad det kostar att rita, och att inget läses eller skrivs. Kör: node --test test/rum3d-vila.test.js
// ============================================================================
import { after, afterEach, before, test } from "node:test";
import assert from "node:assert/strict";
import { installeraFirebaseStubbe } from "./helpers/firebase-stub-loader.js";
import { avtryck, horn } from "./helpers/figur3d-rigg.js";
import { skapaInneRigg } from "./helpers/rum3d-inne.js";
import { bilder } from "./helpers/tre-rig.js";

installeraFirebaseStubbe();
let rigg, T, laddaUtseende, receptAv, skapaGolv, REGISTER, sovplats, tackeYta, namnet, ALLA, SANGAR, SITTPLATSER;
before(async () => {
  rigg = await skapaInneRigg();
  ({ T } = rigg);
  ({ laddaUtseende } = await import("../src/rum3d/rum-figur.js"));
  ({ receptAv } = await import("../src/rum3d/rum-ledigt.js"));
  ({ skapaGolv } = await import("../src/rum3d/rum-golv.js"));
  ({ REGISTER } = await import("../src/figur3d/register.js"));
  ({ sovplats } = await import("../src/rum3d/rum-vila.js"));
  ({ tackeYta } = await import("../src/rum3d/rum-tacke.js"));
  const { GRUPPER } = await import("../src/rum3d/recept.js"), { getItem } = await import("../src/shop-items.js");
  namnet = (id) => getItem(id)?.name ?? "";
  ALLA = Object.values(GRUPPER).flatMap(Object.keys);
  SANGAR = ALLA.filter((id) => receptAv(id).sov);
  SITTPLATSER = ALLA.filter((id) => receptAv(id).sitt);
});
afterEach(() => rigg.efterVarje());
after(() => rigg.stada());

const i3d = (avatarId, avatarItems = [], lugnt = false) => laddaUtseende({ T, avatarId, avatarItems, lugnt, platt: async () => { throw new Error("finns inte i 3D"); } });
const platt = () => ({ ...bilder(), verktyg: null, handsak: null });
const MITT = { x: 0.25, z: 0.25 };

/** Ett rum med möbeln mitt på golvet, och figuren på fri golvyta precis framför den, vänd mot den. */
function vid(id, r, o) {
  const saker = { [id]: { ...MITT, r } }, { yta: [b, d] } = receptAv(id), v = (r * Math.PI) / 2, bort = d / 2 + 0.3;
  const g = rigg.gaIn({
    rum: [saker], plats: { rum: 0, x: MITT.x + Math.sin(v) * bort, z: MITT.z + Math.cos(v) * bort, riktning: Math.atan2(-Math.cos(v), -Math.sin(v)) }, ...o,
  });
  /** Från rummet till möbelns egna mått. */
  const inat = ({ x, z }) => { const [s, c] = [Math.sin(v), Math.cos(v)], dx = x - MITT.x, dz = z - MITT.z; return { x: dx * c - dz * s, z: dx * s + dz * c }; };
  return Object.assign(g, { inat, b, d });
}
const spann = (tal) => [Math.min(...tal), Math.max(...tal)];

test("katalogen: varje säng går att sova i och har inget sitt, och varje sittmöbel går att sitta på", () => {
  const med = (ord) => ALLA.filter((id) => ord.test(namnet(id)) && !/bord/i.test(namnet(id)) && !id.startsWith("kok-")).sort().join();
  assert.equal([...SANGAR].sort().join(), med(/säng|madrass|hängmatta/i));
  assert.equal([...SITTPLATSER].sort().join(), med(/soffa|fåtölj|stol|pall|puff|bänk|toalett/i));
  assert.equal(SANGAR.filter((id) => receptAv(id).sitt).join(), "");
  for (const id of SANGAR) {
    const { sov: { hojd, huvud, fran, till, bredd, tacke, langs }, yta, hojd: hel } = receptAv(id), lang = langs === "x" ? yta[0] : yta[1], bred = langs === "x" ? yta[1] : yta[0];
    assert.ok(hojd > 0 && hojd < hel && fran < huvud && huvud < 0 && till > 0 && -fran <= lang / 2 + 0.1 && till <= lang / 2 && bredd <= bred, id);
    assert.ok(tacke.length === 2 && tacke.every((f) => /^#[0-9a-f]{6}$/.test(f)), id);
  }
});

test("alla sängar, åt alla håll: tipset, huvudet på kudden, och hela kroppen med svansen under täcket", async () => {
  const fel = [];
  for (const avatarId of Object.keys(REGISTER.figurer)) for (const id of SANGAR) {
    const r = SANGAR.indexOf(id) % 4, g = vid(id, r, { utseende: await i3d(avatarId, avatarId === "fox" ? ["keps"] : []) }), vad = `${avatarId} ${id} ${r}`;
    if (g.logg.tips !== "för att sova") fel.push(`${vad}: ${g.logg.tips}`);
    g.tryck("e");
    g.steg(25);
    assert.deepEqual([g.inne.vila, g.inne.sitter, g.logg.tips, g.inne.figur.rorelse], ["sova", id, "vakna", "sova"], vad);
    const { sov } = receptAv(id), { grupp } = g.inne.figur, f = { grupp };
    const till = (v) => { const p = g.inat(v), [langs, sida] = sov.langs === "x" ? [p.x, p.z] : [p.z, p.x]; return { langs, sida, y: v.y }; };
    const huvud = horn(T, f, ["huvud"]).map(till), kropp = horn(T, f, ["bal", "benV", "benH", "armV", "armH", "svans"]).map(till);
    const [h0, h1] = spann(huvud.map((h) => h.langs)), mitt = (h0 + h1) / 2;
    if (Math.abs(mitt - sov.huvud) > 0.35 || mitt > -0.1) fel.push(`${vad}: huvudet är på ${mitt.toFixed(2)}, kudden på ${sov.huvud}`);
    // Täcket: allt nedanför bröstet som är ovanför madrassen ska vara under det.
    const tacke = g.scen.varld.children.at(-1).children[0], lada = new T.Box3().setFromObject(tacke), form = [];
    const { position } = tacke.geometry.attributes;
    for (let i = 0; i < position.count; i++) form.push(till(new T.Vector3().fromBufferAttribute(position, i).applyMatrix4(tacke.matrixWorld)));
    const [t0, t1] = spann(form.map((p) => p.langs)), [s0, s1] = spann(form.map((p) => p.sida));
    const ute = kropp.filter((p) => p.langs > t0 + 0.12 && p.y > sov.hojd - 0.1 && (p.langs > t1 || p.sida < s0 || p.sida > s1 || p.y > lada.max.y));
    if (ute.length) fel.push(`${vad}: ${ute.length} hörn utanför täcket, till ${Math.max(...ute.map((p) => p.sida)).toFixed(2)} (${s1.toFixed(2)}), langs ${Math.max(...ute.map((p) => p.langs)).toFixed(2)} (${t1.toFixed(2)}), y ${Math.max(...ute.map((p) => p.y)).toFixed(2)} (${lada.max.y.toFixed(2)})`);
    // Tyget ligger ovanpå varje del av kroppen, också mellan sängens kanter.
    const matt = g.inne.figur.matt(), yta = tackeYta(sovplats({ nyckel: id, recept: receptAv(id), plats: { ...MITT, r } }, matt), matt), at = sov.langs === "x" ? -1 : 1;
    const over = ({ sida, langs }) => sov.hojd + yta(sida * at, langs), genom = kropp.filter((p) => p.langs > t0 + 0.1 && p.y > over(p) + 0.005);
    if (genom.length) fel.push(`${vad}: ${genom.length} hörn genom täcket, som mest ${Math.max(...genom.map((p) => p.y - over(p))).toFixed(3)}`);
    // Från elevens kamera skymmer täcket inte ansiktet.
    g.steg(40);
    const oga = till(g.scen.tre.kamera.position), nasa = { langs: mitt, sida: (spann(huvud.map((h) => h.sida))[0] + spann(huvud.map((h) => h.sida))[1]) / 2, y: spann(huvud.map((h) => h.y))[1] - 0.1 };
    for (let k = 0.02; k < 1; k += 0.02) {
      const p = { langs: nasa.langs + (oga.langs - nasa.langs) * k, sida: nasa.sida + (oga.sida - nasa.sida) * k, y: nasa.y + (oga.y - nasa.y) * k };
      if (p.langs > t0 && p.langs < t1 && p.sida > s0 && p.sida < s1 && p.y < over(p)) { fel.push(`${vad}: täcket skymmer ansiktet`); break; }
    }
    g.stang();
  }
  assert.equal(fel.join("\n"), "");
});

test("alla sittplatser: rumpan i sitsen, fötterna framför kanten, och ingen står i möbeln", async () => {
  const fel = [];
  for (const avatarId of ["fox", "penguin", "elephant"].filter((id) => REGISTER.figurer[id])) for (const id of SITTPLATSER) for (const r of [0, 1]) {
    const g = vid(id, r, { utseende: await i3d(avatarId) }), vad = `${avatarId} ${id} ${r}`, [hojd] = receptAv(id).sitt;
    assert.equal(g.logg.tips, "sätt dig", vad);
    g.tryck("e");
    g.steg(25);
    assert.deepEqual([g.inne.vila, g.logg.tips, g.inne.figur.rorelse], ["sitta", "res dig", "sitta"], vad);
    const { grupp } = g.inne.figur, y = spann(horn(T, { grupp }, ["bal"]).map((p) => p.y))[0];
    if (Math.abs(y - (hojd - 0.03)) > 0.02) fel.push(`${vad}: rumpan på ${y.toFixed(2)}`);
    const [bak, fram] = spann(horn(T, { grupp }, ["benV", "benH"]).map((p) => g.inat(p).z));
    // Sitsens kant: det längst fram på möbeln strax under sitshöjden, mitt för figuren.
    const { position } = g.scen.tre.saker.objekt(id).kropp.geometry.attributes, sits = [];
    for (let i = 0; i < position.count; i++) if (position.getY(i) > hojd - 0.12 && position.getY(i) < hojd) sits.push(position.getZ(i));
    const kant = spann(sits)[1];
    if (fram - bak < 0.1 || fram < kant) fel.push(`${vad}: fötterna når ${fram.toFixed(2)}, sitsen ${kant.toFixed(2)}`);
    g.stang();
  }
  assert.equal(fel.join("\n"), "");
});

test("E, hopp och varje pil väcker, på samma fria golv som innan. En pil som redan hålls nere väcker inte", async () => {
  for (const id of ["sang", "hangmatta"]) for (const utseende of [() => i3d("fox"), platt]) {
    const g = vid(id, 1, { utseende: await utseende() }), stod = g.inne.plats, golv = skapaGolv(g.m.rum);
    assert.ok(golv.fri(stod.x, stod.z));
    for (const key of ["e", " ", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "w"]) {
      g.tryck("e");
      g.steg(20);
      assert.equal(g.inne.vila, "sova", key);
      g.ner(key);
      g.steg(1, 0.001);
      g.upp(key);
      assert.equal(g.inne.vila, null, key);
      const p = g.inne.plats;
      assert.ok(Math.hypot(p.x - stod.x, p.z - stod.z) < 0.02 && golv.fri(p.x, p.z), `${key}: ${JSON.stringify(p)}`);
      g.steg(20);
      const { x, z } = g.inne.figur.rorelse ? g.inne.figur.grupp.position : g.inne.figur.kropp.position;
      assert.ok(Math.hypot(x - p.x, z - p.z) < 0.02, `${key}: figuren är tillbaka på golvet`);
      assert.equal(g.scen.varld.children.length, 1, "täcket är borta");
      g.vand(stod.riktning);
    }
    g.ner("w");
    g.tryck("e");
    g.steg(20);
    assert.equal(g.inne.vila, "sova");
    g.stang();
  }
});

test("försvinner eller flyttas möbeln står figuren på golvet", async () => {
  for (const id of ["sang", "soffa"]) for (const andra of [(s) => { delete s[id]; }, (s) => { s[id] = { ...s[id], x: s[id].x + 1 }; }]) {
    const g = vid(id, 0, { utseende: await i3d("cat") });
    g.tryck("e");
    g.steg(20);
    const saker = structuredClone(g.m.rum.saker);
    andra(saker);
    const rum = { ...g.m.rum, saker };
    g.inne.satRum(rum);
    g.scen.visaRum(rum);
    g.steg(20);
    const { x, z } = g.inne.plats;
    assert.deepEqual([g.inne.vila, g.inne.figur.rorelse, g.scen.varld.children.length], [null, "sta", 1]);
    assert.ok(skapaGolv(rum).fri(x, z) && Math.hypot(g.inne.figur.grupp.position.x - x, g.inne.figur.grupp.position.z - z) < 1e-6);
    g.stang();
  }
});

test("den som hoppar vid soffan landar först och sätter sig sedan", async () => {
  const g = vid("soffa", 0, { utseende: await i3d("fox") });
  g.ner(" ");
  g.steg(3);
  g.tryck("e");
  const { grupp } = g.inne.figur, z = g.inne.plats.z;
  assert.deepEqual([g.inne.vila, g.inne.figur.rorelse, grupp.position.z], ["sitta", "hoppa", z]);
  g.steg(40);
  assert.equal(g.inne.figur.rorelse, "sitta");
  assert.ok(grupp.position.z < z - 0.3);
});

test("en mjuk rörelse ner och upp. Med minskad rörelse är figuren på plats direkt, och sedan står allt stilla", async () => {
  for (const lugnt of [false, true]) for (const id of ["sang", "soffa"]) {
    const g = vid(id, 0, { utseende: await i3d("fox", [], lugnt), lugnt }), { grupp } = g.inne.figur, fore = grupp.position.clone();
    g.ner("e");
    g.steg(1, 0.05);
    const forsta = grupp.position.clone();
    g.steg(25);
    const framme = grupp.position.clone();
    assert.ok(framme.distanceTo(fore) > 0.3);
    assert.equal(forsta.distanceTo(framme) < 1e-6, lugnt, `${id} ${lugnt}`);
    const bild = () => {
      const z = g.scen.varld.children.at(-1).children[1];
      return avtryck(T, { grupp }) + (id === "sang" ? [...z.instanceMatrix.array].map((v) => v.toFixed(4)).join() : "");
    };
    const a = bild();
    g.steg(20);
    assert.equal(bild() === a, lugnt || id === "soffa", `${id} ${lugnt}: ${id === "sang" ? "andas" : "sitter stilla"}`);
    g.stang();
  }
});

test("rummet vilar: sittande ritas två bilder i sekunden, och sovande högst tretton. Med minskad rörelse två", async () => {
  for (const [id, lugnt, minst, mest] of [["soffa", false, 1, 3], ["sang", false, 10, 13.5], ["sang", true, 1, 3], ["soffa", true, 1, 3]]) for (const utseende of [() => i3d("fox", [], lugnt), platt]) {
    const g = vid(id, 0, { utseende: await utseende(), lugnt });
    g.tryck("e");
    g.steg(1200, 1 / 60); // de första sekunderna ritas alla
    const fore = g.ritat.bilder;
    g.steg(600, 1 / 60);
    const perSek = (g.ritat.bilder - fore) / 10;
    assert.ok(perSek >= minst && perSek <= mest, `${id} lugnt=${lugnt}: ${perSek} bilder/s`);
    g.stang();
  }
});

test("byter eleven kläder i sängen eller soffan ligger och sitter figuren kvar, också när den blir platt", async () => {
  for (const id of ["sang", "soffa"]) {
    const g = vid(id, 0, { utseende: await i3d("fox") });
    g.tryck("e");
    g.steg(25);
    const { sitter, vila } = g.inne, antal = g.scen.varld.children.length;
    for (const nytt of [await i3d("penguin"), platt(), await i3d("fox")]) {
      g.inne.byt(nytt);
      g.steg(1);
      assert.deepEqual([g.inne.sitter, g.inne.vila, g.scen.varld.children.length], [sitter, vila, antal]);
      if (nytt.figur3d) assert.equal(g.inne.figur.rorelse, vila);
    }
    g.stang();
  }
});

test("den platta figuren ligger på rygg med huvudet på kudden, och framsidan syns", () => {
  for (const id of SANGAR) for (const r of [0, 1, 2, 3]) {
    const g = vid(id, r, { utseende: platt() });
    g.tryck("e");
    g.steg(25);
    const { grupp, kropp } = g.inne.figur, { sov } = receptAv(id);
    grupp.updateMatrixWorld(true);
    const huvud = g.inat(new T.Vector3(0, 0.95, 0).applyMatrix4(kropp.matrixWorld)), upp = new T.Vector3(0, 0, 1).transformDirection(kropp.matrixWorld);
    assert.ok(Math.abs((sov.langs === "x" ? huvud.x : huvud.z) - sov.huvud) < 0.4 && upp.y > 0.9, `${id} ${r}`);
    assert.deepEqual(kropp.children.filter((c) => c.isMesh).map((c) => c.visible), [true, false]);
    g.stang();
  }
});

test("den som sover eller sitter kostar högst ett ritanrop mer än den som står, och högst fem", async () => {
  const kostar = (rot) => {
    let antal = 0;
    rot.traverseVisible((o) => { if (o.isMesh && o.geometry.attributes.position.count) antal += (o.material.side === T.DoubleSide ? 2 : 1) + (o.castShadow ? 1 : 0); });
    return antal;
  };
  for (const id of ["sang", "soffa"]) for (const utseende of [await i3d("fox", ["keps"]), platt()]) {
    const g = vid(id, 0, { utseende }), star = kostar(g.scen.varld);
    g.tryck("e");
    g.steg(25);
    const vilar = kostar(g.scen.varld);
    assert.ok(vilar <= star + 1 && vilar <= 5, `${id}: ${star} → ${vilar}`);
    g.stang();
  }
});

test("kameran glider upp över sängen när figuren sover och ner igen. Med minskad rörelse är den där direkt", async () => {
  for (const lugnt of [false, true]) {
    const g = vid("sang", 0, { utseende: await i3d("fox", [], lugnt), lugnt }), oga = () => g.scen.tre.kamera.position.clone(), fore = oga();
    g.ner("e");
    g.steg(1, 0.05);
    const forsta = oga();
    g.steg(60);
    const framme = oga();
    assert.ok(framme.y > fore.y + 0.4, `${framme.y}`);
    assert.equal(forsta.distanceTo(framme) < 0.01, lugnt);
    g.upp("e");
    g.tryck("e");
    g.steg(60);
    assert.ok(Math.abs(oga().y - fore.y) < 0.01);
    g.stang();
  }
});

test("byter eleven rum från sängen, från soffan och under gång är figuren och kameran på plats i första bilden", async () => {
  for (const id of ["sang", "soffa", null]) for (const utseende of [() => i3d("fox"), platt]) {
    const start = { rum: 0, x: MITT.x, z: MITT.z + (id ? receptAv(id).yta[1] / 2 : 1) + 0.3, riktning: -Math.PI / 2 };
    const g = rigg.gaIn({ rum: [id ? { [id]: { ...MITT, r: 0 } } : {}, {}], plats: start, utseende: await utseende() }), vad = `${id} ${g.inne.figur.rorelse ? "3D" : "platt"}`;
    if (id) g.tryck("e");
    else g.ner("w");
    g.steg(id ? 40 : 10);
    assert.equal(g.inne.vila, { sang: "sova", soffa: "sitta" }[id] ?? null, vad);
    g.m.bytRum(1);
    g.inne.satRum(g.m.rum); // rumsknapparna: utan dörr
    g.scen.visaRum(g.ritas());
    g.steg(1);
    const { x, z, riktning } = g.inne.plats, { grupp, kropp, rorelse } = g.inne.figur, f = rorelse ? grupp.position : kropp.position, oga = g.scen.tre.kamera.position;
    assert.ok(Math.hypot(f.x - x, f.z - z) < 0.01 && Math.abs(grupp.position.y) < 0.1, `${vad}: figuren ${f.x.toFixed(2)}, ${f.z.toFixed(2)}, ska vara ${x.toFixed(2)}, ${z.toFixed(2)}`);
    // Kameran hinner släpa ett steg efter den som går.
    const bakom = { x: x - 2.9 * Math.cos(riktning), y: 1.95, z: z - 2.9 * Math.sin(riktning) }, bort = Math.hypot(oga.x - bakom.x, oga.y - bakom.y, oga.z - bakom.z);
    assert.ok(bort < 0.15, `${vad}: kameran är ${bort.toFixed(2)} m från sin plats`);
    if (rorelse) assert.equal(rorelse, id ? "sta" : "ga", vad);
    g.stang();
  }
});
