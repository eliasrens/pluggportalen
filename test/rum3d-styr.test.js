// Musen, fingret och tangenterna i 3D-rummet (#1011), mot den riktiga scenen och möbleringen.
import { after, afterEach, before, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { YTOR, skapaRumRigg } from "./helpers/rum3d-scen.js";
import { Handelse } from "./helpers/prov-mini-dom.js";
import { installeraFirebaseStubbe } from "./helpers/firebase-stub-loader.js";

installeraFirebaseStubbe();
let rigg, skapaStyr, skapaMoblering, skapaLadaVy;
before(async () => {
  rigg = await skapaRumRigg();
  ({ skapaStyr } = await import("../src/rum3d/rum-styr.js"));
  ({ skapaLadaVy } = await import("../src/rum3d/rum-lada-vy.js"));
  ({ skapaMoblering } = await import("../src/rum3d/rum-mobler.js"));
});
afterEach(() => rigg.stangAlla());
after(() => rigg.stada());

const { bredd, hojd, lada } = YTOR.dator;
const LADRUTA = { left: 0, right: bredd, top: hojd - lada, bottom: hojd - 20 }; // med sidans marginal under
const ILADAN = [600, hojd - lada / 2];

function starta(saker, tre = {}, over = (y) => y > hojd - lada) {
  const spar = {
    sd: { ownedItems: Object.keys(saker), ownedCounts: saker, room: { tre: { v: 1, saker: tre } } }, pokaler: null,
    andra(fn, vad) {
      const svar = fn(this.sd, vad, { pokaler: null });
      if (svar.ok) this.sd = svar.sd;
      return svar;
    },
  };
  const m = skapaMoblering({ spar });
  const { scen } = rigg.starta({ rum: m.rum, lugnt: true });
  const lyssnar = {}, svar = [];
  const yta = {
    getBoundingClientRect: () => ({ left: 0, top: 0, width: bredd, height: hojd }),
    addEventListener: (typ, fn) => { lyssnar[typ] = fn; }, removeEventListener() {}, setPointerCapture() {},
  };
  const visa = () => { scen.visaSaker(m.syns().saker); scen.ruta(0, 0); scen.tre.kamera.updateMatrixWorld(); scen.tre.scen.updateMatrixWorld(); };
  const styr = skapaStyr({ yta, scen, m, vid: { andrat: visa, svar: (s) => svar.push(s), overLadan: (y) => over(y), klar: visa } });
  visa();
  const pekare = (type, [x, y], id = 1) => lyssnar[type]({ type, pointerId: id, clientX: x, clientY: y, button: 0 });
  const px = (x, y, z) => {
    const p = new rigg.T.Vector3(x, y, z).project(scen.tre.kamera);
    return [((p.x + 1) / 2) * bredd, ((1 - p.y) / 2) * hojd];
  };
  const dra = (fran, ...till) => {
    pekare("pointerdown", fran);
    for (const t of till) pekare("pointermove", t);
    pekare("pointerup", till.at(-1));
  };
  const tryck = (...keys) => keys.map((key) => styr.tangent({ key }));
  const hjul = (deltaY) => lyssnar.wheel({ deltaY, preventDefault() {} });
  return { m, spar, scen, styr, svar, pekare, px, dra, tryck, visa, hjul };
}

test("musen flyttar en möbel, och det som står på den följer med", () => {
  const { m, dra, px } = starta({ matbord: 1, lavalampa: 1 }, { matbord: { x: 0, z: 0, r: 0 }, lavalampa: { pa: "matbord", x: 0, z: 0, r: 0 } });
  dra(px(0.3, 0.75, 0.3), px(1, 0.75, 1), px(1.8, 0.75, 1.3));
  const { matbord, lavalampa } = m.rum.saker;
  assert.ok(Math.abs(matbord.x - 1.5) <= 0.5 && Math.abs(matbord.z - 1) <= 0.5, JSON.stringify(matbord));
  assert.equal(lavalampa.pa, "matbord");
});

test("släppt på rött går saken tillbaka, släppt över lådan ligger den där", () => {
  const { m, dra, px, svar } = starta({ soffa: 1, byra: 1 }, { soffa: { x: 0, z: 2, r: 0 }, byra: { x: 0, z: -2.5, r: 0 } });
  dra(px(0, 0.4, 2), px(0, 0.4, 0), px(0, 0.4, -2.5));
  assert.deepEqual([m.rum.saker.soffa.z, svar.at(-1).ok], [2, false]);
  dra(px(0, 0.4, 2), px(0, 0.4, 2.5), ILADAN);
  assert.deepEqual(Object.keys(m.rum.saker), ["byra"]);
});

test("ett drag ur lådan ställer lampan på bordet som pekaren är över", () => {
  const { m, styr, pekare, px } = starta({ matbord: 1, lavalampa: 1 }, { matbord: { x: 1, z: 1, r: 0 } });
  assert.ok(styr.draUr("lavalampa", { pointerId: 4, clientX: ILADAN[0], clientY: ILADAN[1] }));
  pekare("pointermove", px(1, 0.75, 1), 4);
  pekare("pointerup", px(1, 0.75, 1), 4);
  assert.equal(m.rum.saker.lavalampa?.pa, "matbord");
});

test("en tavla dras längs väggarna, aldrig ut på golvet", () => {
  const { m, styr, pekare, px } = starta({ tavla: 1 });
  styr.draUr("tavla", { pointerId: 1, clientX: ILADAN[0], clientY: ILADAN[1] });
  const { matt } = m.rum;
  pekare("pointermove", px(1.5, 1.8, -matt.d / 2));
  assert.equal(m.hall.punkt.vagg, 0);
  pekare("pointermove", px(-matt.b / 2, 1.8, -1));
  assert.equal(m.hall.punkt.vagg, 1);
  pekare("pointerup", px(-matt.b / 2, 1.8, -1));
  assert.equal(m.rum.saker.tavla?.vagg, 1);
});

test("ett andra finger avbryter draget och saken står kvar", () => {
  const { m, pekare, px } = starta({ soffa: 1 }, { soffa: { x: 0, z: 0, r: 0 } });
  pekare("pointerdown", px(0, 0.4, 0));
  pekare("pointermove", px(1, 0.4, 1));
  assert.ok(m.hall);
  pekare("pointerdown", [200, 200], 2);
  assert.equal(m.hall, null);
  assert.deepEqual({ ...m.rum.saker.soffa }, { x: 0, z: 0, r: 0 });
});

test("en möbel följer pekaren i alla lutningar och zoomlägen, och drag bredvid zoomar inte", () => {
  for (const luta of [-9, 0, 9]) for (const zooma of [0.01, 1, 100]) {
    const o = starta({ soffa: 1 }, { soffa: { x: 0, z: 0, r: 0 } }), { mal } = o.scen.tre.rumKamera, lage = `luta ${luta} zoom ${zooma}`;
    o.scen.luta(luta);
    o.scen.zooma(zooma);
    o.visa();
    const { avstand, zoom } = mal;
    o.dra(o.px(0, 0.4, 0), o.px(0.5, 0.4, -0.5), o.px(1, 0.4, -1)); // åt höger på skärmen, så att den inte hamnar över lådan
    const { x, z } = o.m.rum.saker.soffa;
    assert.ok(Math.abs(x - 1) <= 0.5 && Math.abs(z + 1) <= 0.5, `${lage}: ${x}, ${z}`);
    o.dra([20, 80], [60, 300], [200, 90]);
    assert.equal([mal.avstand, mal.zoom].join(), [avstand, zoom].join(), lage);
    rigg.stang(o.scen);
  }
});

test("hjulet: skissens fart, fram och tillbaka är noll, och ett enda steg hoppar aldrig", () => {
  const { hjul, scen: { tre: { rumKamera: { mal } } } } = starta({});
  hjul(100);
  assert.ok(Math.abs(mal.zoom - 1.1) < 0.01, `${mal.zoom}`);
  hjul(-100);
  assert.ok(Math.abs(mal.zoom - 1) < 1e-9);
  hjul(-5000);
  assert.ok(mal.zoom > 0.88, `${mal.zoom}`);
});

/**
 * Lådan med Vardagsrum framme. finger(typ, x, y) på soffan, som ett finger eller med musen.
 * bredd = så brett innehållet är i en 800 px bred låda, rullad = så långt den är rullad.
 */
function medLada(o, { bredd = 2000, rullad = 600 } = {}) {
  const vy = skapaLadaVy({ m: o.m, spar: o.spar, bilder: { iScenen: () => null, namn: () => "", iLadan: () => "" },
    vid: { draUr: (id, e) => o.styr.draUr(id, e) } });
  rigg.rig.doc.body.replaceChildren(vy.el);
  const hylla = vy.el.querySelector(".rum3d-hylla");
  Object.assign(hylla, { scrollWidth: bredd, scrollLeft: rullad });
  vy.rita();
  hylla.scrollLeft = rullad;
  hylla.dispatchEvent(new Handelse("scroll", { bubbles: false }));
  const knapp = vy.el.querySelector("[data-sak]"), { doc } = rigg.rig;
  vy.el.getBoundingClientRect = () => LADRUTA;
  return {
    hylla, over: vy.over,
    finger(typ, x, y, pointerType = "touch") {
      for (const mal of [knapp, doc]) mal.dispatchEvent(new Handelse(typ, { pointerId: 9, pointerType, button: 0, clientX: x, clientY: y })); // bubblar
    },
  };
}

test("ett finger i sidled bläddrar i lådan, uppåt tar det ut saken, och musen drar åt alla håll", () => {
  const o = starta({ soffa: 1 }), { finger } = medLada(o);
  finger("pointerdown", 300, 700);
  finger("pointermove", 240, 698);
  assert.equal(o.m.hall, null, "ett snabbt svep");
  finger("pointercancel", 0, 0);
  finger("pointerdown", 300, 700);
  finger("pointermove", 305, 660);
  assert.equal(o.m.hall?.id, "soffa");
  o.m.avbryt();
  finger("pointerdown", 300, 700, "mouse");
  finger("pointermove", 240, 698, "mouse");
  assert.equal(o.m.hall?.id, "soffa");
});

test("ett finger i sidled bläddrar bara åt ett håll där det finns mer i lådan, annars tar det ut saken", () => {
  const VANSTER = -60, HOGER = 60; // fingrets väg i px, flackt som från första saken till rummets mitt
  for (const [vad, lada, vag, bladdrar] of [
    ["allt syns, åt höger", { bredd: 800, rullad: 0 }, HOGER, false],
    ["allt syns, åt vänster", { bredd: 800, rullad: 0 }, VANSTER, false],
    ["längst till vänster, åt höger", { rullad: 0 }, HOGER, false],
    ["längst till vänster, åt vänster", { rullad: 0 }, VANSTER, true],
    ["längst till höger, åt vänster", { rullad: 1199.5 }, VANSTER, false],
    ["längst till höger, åt höger", { rullad: 1199.5 }, HOGER, true],
    ["mitt i, åt höger", {}, HOGER, true],
  ]) {
    const o = starta({ soffa: 1 }), { finger, hylla } = medLada(o, lada);
    finger("pointerdown", 300, 700);
    finger("pointermove", 300 + vag, 660);
    assert.equal(!o.m.hall, bladdrar, vad);
    // CSS:en (65-rum-3d.css) låter webbläsaren rulla åt samma håll som vi låter bli att dra.
    assert.equal(hylla.classList.contains(vag < 0 ? "rum3d-framat" : "rum3d-bakat"), bladdrar, vad);
    finger("pointercancel", 0, 0);
  }
});

test("släppt bredvid eller under lådan ligger saken i lådan, släppt ovanför den står den i rummet", () => {
  let over;
  const { left, right, top, bottom } = LADRUTA, mitt = (top + bottom) / 2;
  for (const [vad, till, iLadan] of [
    ["till vänster", [left - 15, mitt], true], ["till höger", [right + 15, mitt], true], ["under", [300, bottom + 10], true],
    ["i lådan", [300, mitt], true], ["strax ovanför", [700, top - 1], false],
  ]) {
    const o = starta({ soffa: 1 }, {}, (y) => over(y));
    const l = medLada(o, { bredd: 800, rullad: 0 });
    ({ over } = l);
    l.finger("pointerdown", 300, mitt);
    l.finger("pointermove", 260, mitt);
    assert.equal(o.m.hall?.id, "soffa", vad);
    o.pekare("pointermove", till, 9);
    o.pekare("pointerup", till, 9);
    assert.equal(!o.m.rum.saker.soffa, iLadan, vad);
  }
  // En sak som redan står framme läggs också i lådan där, och går att ångra tillbaka.
  const o = starta({ soffa: 1 }, { soffa: { x: 0, z: 0, r: 0 } }, (y) => over(y));
  o.dra(o.px(0, 0.4, 0), [left - 15, top - 30], [left - 15, mitt]);
  assert.equal(o.m.rum.saker.soffa, undefined);
  o.m.angra();
  assert.deepEqual({ ...o.m.rum.saker.soffa }, { x: 0, z: 0, r: 0 });
});

test("webbläsaren tar över fingret mitt i ett drag ur lådan: saken släpps, och nästa finger väljer som vanligt", () => {
  const lyssnar = () => ["pointermove", "pointerup", "pointercancel"].map((typ) => rigg.rig.doc._ls[typ]?.length ?? 0).join();
  const fore = lyssnar();
  const o = starta({ soffa: 1, tv: 1 }, { tv: { x: 0, z: 0, r: 0 } }), { finger } = medLada(o);
  finger("pointerdown", 300, 700);
  finger("pointermove", 302, 640);
  assert.ok(o.m.hall);
  finger("pointercancel", 0, 0); // kommer till knappen i lådan, aldrig till rummet
  assert.equal(o.m.hall, null);
  assert.equal(o.styr.drar, false);
  o.pekare("pointerdown", o.px(0, 0.3, 0), 10);
  o.pekare("pointerup", o.px(0, 0.3, 0), 10);
  assert.equal(o.m.vald, "tv");
  o.styr.stada();
  assert.equal(lyssnar(), fore, "inget lyssnar kvar på dokumentet");
});

test("pilarna följer skärmen hur rummet än är snurrat", () => {
  const { m, scen, tryck, px, visa } = starta({ stol: 1 }, { stol: { x: 0, z: 0, r: 0 } });
  for (let i = 0; i < 8; i++) {
    for (const [pil, axel, tecken] of [["ArrowRight", 0, 1], ["ArrowLeft", 0, -1], ["ArrowDown", 1, 1], ["ArrowUp", 1, -1]]) {
      m.lyft("stol");
      const fore = m.hall.punkt, a = px(fore.x, 0, fore.z);
      tryck(pil);
      const b = px(m.hall.punkt.x, 0, m.hall.punkt.z);
      assert.ok((b[axel] - a[axel]) * tecken > 3, `${pil} varv ${i}`);
      tryck("Escape");
    }
    scen.snurra(Math.PI / 4);
    visa();
  }
});

test("bara tangenter: välj, lyft, flytta, vrid, ställ ner, avbryt och lägg i lådan", () => {
  const { m, tryck, styr, svar } = starta({ skrivbord: 1, soffa: 1 }, { soffa: { x: 0, z: 0, r: 0 } });
  assert.deepEqual(tryck("Enter", "Escape"), [false, false], "inget valt: tangenten är inte vår");
  tryck("ArrowRight", "Enter", "ArrowDown", "ArrowDown", "Enter");
  assert.ok(!m.hall && (m.rum.saker.soffa.x || m.rum.saker.soffa.z));
  const plats = { ...m.rum.saker.soffa };
  tryck("Enter", "ArrowDown", "Escape");
  assert.deepEqual({ ...m.rum.saker.soffa }, plats);
  assert.ok(styr.tagUr("skrivbord"));
  m.till({ x: plats.x, z: plats.z });
  tryck("Enter");
  assert.ok(m.hall && svar.at(-1).text, "på rött står den kvar i handen, och eleven får veta varför");
  tryck("Escape");
  assert.ok(!m.hall && !m.rum.saker.skrivbord);
  m.valj("soffa");
  const { r } = m.rum.saker.soffa;
  tryck("r");
  assert.equal(m.rum.saker.soffa.r, (r + 1) % 4);
  tryck("Delete");
  assert.equal(Object.keys(m.rum.saker).length, 0);
});

test("inget i rummet säger Ta bort", () => {
  for (const fil of readdirSync("src/rum3d").filter((f) => f.endsWith(".js"))) {
    const kod = readFileSync(`src/rum3d/${fil}`, "utf8").replace(/^\s*(\/\/|\*|\/\*).*$/gm, "");
    assert.ok(!/ta bort/i.test(kod), fil);
  }
});
