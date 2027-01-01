// ============================================================================
// Rummet i 3D (#1014): recepten för vardagsrummet, sovrummet och dekoren. Måtten räknas på den färdiga formen.
// Kör: node --test test/rum3d-hem.test.js   (mått och trianglar för varje sak skrivs ut)
// ============================================================================
import { test } from "node:test";
import assert from "node:assert/strict";
import { GRUPPER, receptFor } from "../src/rum3d/recept.js";
import { RUMMET } from "../src/rum3d/recept/rummet.js";
import { byggForm } from "../src/rum3d/rum-bygg.js";
import { fonsterPlats } from "../src/rum3d/rum-plats.js";
import { RUM_MATT } from "../src/rum3d/rum-tal.js";
import { laddaThree } from "../src/tre/tre-ladda.js";

const T = await laddaThree();
const IDN = ["vardagsrum", "sovrum", "dekor"].flatMap((g) => Object.keys(GRUPPER[g]));
const LYSER = ["lampa", "varmelampa", "stjarnor", "lavalampa", "discokula"];
const SITTA = ["sittpuff", "fatolj", "soffa", "gungstol"];
const SOVA = ["sang", "enkelsang", "vaningsang", "hangmatta", "golvmadrass"];
const BORD = ["bokhylla", "nattduksbord", "byra", "skrivbord"];
const SMA = ["dator", "varmelampa", "akvarium", "kaktus", "nallebjorn", "lavalampa", "pokal"];
const VAGG = ["poster-varld", "tavla", "stjarnor", "regnbage", "girlang", "vaggklocka", "discokula"];
const UT = 0.06; // en knopp eller en lampskärm får sticka ut lite

const former = new Map(IDN.map((id) => {
  const { kropp, kant } = byggForm(T, receptFor(id).delar ?? []);
  kropp.computeBoundingBox();
  return [id, { kropp, trianglar: (kropp.attributes.position.count + kant.attributes.position.count) / 3, lada: kropp.boundingBox }];
}));
/** Det minsta och största av `axel` bland hörnen som `med` släpper igenom. */
function spann(geo, axel, med) {
  const p = geo.attributes.position, v = new T.Vector3();
  let [fran, till] = [Infinity, -Infinity];
  for (let i = 0; i < p.count; i++) if (med(v.fromBufferAttribute(p, i))) [fran, till] = [Math.min(fran, v[axel]), Math.max(till, v[axel])];
  return [fran, till];
}

test("alla saker i grupperna har recept, med rätt sort, och går att sitta på, sova i eller tända när de ska", () => {
  const med = (villkor) => IDN.filter((id) => villkor(receptFor(id))).sort().join();
  assert.equal(med((r) => !r.delar), "");
  assert.equal(med((r) => r.lyser), [...LYSER].sort().join());
  assert.equal(med((r) => r.sitt), [...SITTA].sort().join());
  assert.equal(med((r) => r.sov), [...SOVA].sort().join());
  assert.equal(med((r) => r.bord), [...BORD].sort().join());
  assert.equal(med((r) => r.sort === "smasak"), [...SMA].sort().join());
  assert.equal(med((r) => r.sort === "vagg"), [...VAGG].sort().join());
  assert.equal(med((r) => r.sort === "matta"), "matta");
  for (const id of LYSER) assert.ok(receptFor(id).delar.some((d) => d.glod), `${id} har en del som lyser`);
});

test("formen ryms i sakens yta och höjd, står på golvet eller hänger mot väggen, och är inte för tung", (t) => {
  const fel = [];
  for (const [id, { lada: { min, max }, trianglar }] of former) {
    const { yta: [b, d], hojd, sort } = receptFor(id), vagg = sort === "vagg";
    t.diagnostic(`${id}: x ${min.x.toFixed(2)}…${max.x.toFixed(2)}  y ${min.y.toFixed(2)}…${max.y.toFixed(2)}  z ${min.z.toFixed(2)}…${max.z.toFixed(2)}  ${trianglar} trianglar`);
    const krav = {
      bredd: Math.max(-min.x, max.x) <= b / 2 + UT,
      djup: vagg ? min.z >= -0.015 && max.z <= 0.45 : Math.max(-min.z, max.z) <= d / 2 + UT,
      hojd: vagg ? Math.max(-min.y, max.y) <= hojd / 2 + 0.03 // konturen kan vara en egen platta
        : Math.abs(max.y - hojd) <= 0.1,
      golv: vagg || Math.abs(min.y) <= 0.03,
      trianglar: trianglar <= 7392,
    };
    for (const [namn, ok] of Object.entries(krav)) if (!ok) fel.push(`${id}: ${namn}`);
  }
  assert.equal(fel.join(", "), "");
});

test("alla småsaker står på varje bord, hylla och byrå utan att sväva, sjunka in eller stå utanför skivan", () => {
  const fel = [];
  for (const bord of BORD) {
    const { bord: hojd, yta } = receptFor(bord), { kropp } = former.get(bord);
    const topp = spann(kropp, "y", () => true)[1];
    if (Math.abs(topp - hojd) > 0.005) fel.push(`${bord}: skivan är på ${topp.toFixed(3)}, bord ${hojd}`);
    const skiva = ["x", "z"].map((a) => spann(kropp, a, (v) => v.y > topp - 0.06));
    for (const sak of SMA) {
      if (receptFor(sak).yta[0] > yta[0]) continue; // större än möbeln: möbleringen säger nej
      const { kropp: form, lada } = former.get(sak), matt = receptFor(sak).yta;
      if (lada.min.y < -0.02 || lada.min.y > 0.02) fel.push(`${sak}: står på ${lada.min.y.toFixed(3)}`);
      ["x", "z"].forEach((axel, i) => {
        const [fran, till] = spann(form, axel, (v) => v.y < 0.03);
        for (const m of [matt[i] / 2 - yta[i] / 2, yta[i] / 2 - matt[i] / 2]) // längst ut åt båda hållen
          if (m + fran < skiva[i][0] - 0.03 || m + till > skiva[i][1] + 0.03) fel.push(`${sak} på ${bord}: utanför i ${axel}`);
      });
    }
  }
  assert.equal(fel.join(", "), "");
});

test("sängens gavel går fri under fönsterbrädan, och hjärtat sitter på gaveln ovanför kudden", (t) => {
  const { delar, sov } = receptFor("sang");
  const gavel = delar.filter((d) => d.form === "lada").reduce((a, b) => (b.pos[2] < a.pos[2] ? b : a));
  const kudde = delar.find((d) => d.form === "lada" && d.pos[2] === sov.huvud);
  const hjarta = delar.filter((d) => d.form === "cyl" && d.farg === kudde.farg);
  assert.equal(hjarta.length, 3);
  const alla = () => true, hel = (del) => byggForm(T, [del]).kant; // konturen är det yttersta

  const topp = spann(hel(gavel), "y", alla)[1];
  for (const [storlek, matt] of Object.entries(RUM_MATT)) for (const id of ["fonster", "fonster-kvall"]) {
    const brada = RUMMET[id].delar.reduce((a, b) => (b.matt[0] > a.matt[0] ? b : a));
    const under = fonsterPlats({ matt }).y + spann(hel(brada), "y", alla)[0];
    t.diagnostic(`${storlek}, ${id}: gaveln ${topp.toFixed(3)}, brädan ${under.toFixed(3)}`);
    assert.ok(topp < under, `${storlek}, ${id}: gaveln når ${topp.toFixed(3)}, brädan börjar på ${under.toFixed(3)}`);
  }

  // Gavelns plana framsida, innanför de rundade kanterna.
  const tra = byggForm(T, [gavel]).kropp, fram = spann(tra, "z", alla)[1], plan = (v) => v.z > fram - 1e-4;
  const form = byggForm(T, hjarta.map((d) => ({ ...d, kant: 0.001 }))).kropp;
  for (const axel of ["x", "y"]) {
    const [fran, till] = spann(form, axel, alla), [min, max] = spann(tra, axel, plan);
    assert.ok(fran >= min && till <= max, `hjärtat ${axel} ${fran.toFixed(3)}…${till.toFixed(3)}, gaveln ${min.toFixed(3)}…${max.toFixed(3)}`);
  }
  const [bak, framst] = spann(form, "z", alla);
  assert.ok(bak <= fram && framst > fram, "hjärtat sitter mot gaveln och syns");
  const kuddtopp = spann(hel(kudde), "y", alla)[1], nederst = spann(form, "y", alla)[0];
  assert.ok(nederst > kuddtopp, `hjärtat börjar på ${nederst.toFixed(3)}, kudden når ${kuddtopp.toFixed(3)}`);
});
