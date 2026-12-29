// ============================================================================
// Testarens prov av #958: en autopilot spelar HELA 3D-Gruvan genom motorn, en gång
// med tangenter och en gång med fingret, och vänder tvärt då och då. I varje bildruta
// skickas strålar från kameran till figuren. Till skillnad från skymningstestet mäts
// det alltså medan kameran släpar efter. FRON=1,2,3 väljer andra slumpfrön.
// ============================================================================

import { test, before, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { skapaRigg } from "./helpers/aventyr-rig.js";
import { bilder, duk, renderare } from "./helpers/tre-rig.js";
import { gruvanTheme } from "../src/adventure/themes/gruvan.js";
import { SPAWN_CANDIDATES, grottDjup } from "../src/adventure/themes/gruvan-map.js";
import { rng } from "../src/adventure/themes/gruvan-scen-svg.js";
import { laddaThree } from "../src/tre/tre-ladda.js";
import { JATTE_RADIE, KRISTALL_RADIE } from "../src/adventure/tre/hinder.js";
import { BREDD, HOJD } from "../src/adventure/tre/figur.js";
import { vinkelDiff } from "../src/adventure/tre/kamera.js";
import { tillVarld } from "../src/adventure/tre/skala.js";
import { SVANG_FART } from "../src/adventure/tre/styrning.js";
import { skapaTreScen } from "../src/adventure/tre/scen-tre.js";

const PUNKTER = [[0, 0.97], [0, 0.7], [-0.8, 0.5], [0.8, 0.5], [0, 0.35], [-0.5, 0.05], [0.5, 0.05]];
const FRON = (process.env.FRON || "1,2").split(",").map(Number);
const RUTA = 10; // px i vägsökningen

let T, rig;
before(async () => { T = await laddaThree(); });
beforeEach(async () => { rig = await skapaRigg(); duk(rig.doc); });
afterEach(() => { rig.spel?.destroy(); rig.stada(); });

function starta(slump) {
  let scen, varld;
  const blandat = [...SPAWN_CANDIDATES].map((p) => [slump(), p]).sort((a, b) => a[0] - b[0]).map(([, p]) => p);
  const theme = Object.create(gruvanTheme, { stationsAt: { value: blandat.slice(0, 10) } });
  rig.starta({
    theme,
    createScene: (o) => { varld = o.world; return (scen = skapaTreScen({ T, bilder: bilder(), skapaRenderare: () => renderare({}), ...o })); },
  });
  rig.tryckStarta();
  rig.ruta(2);
  const { kamera, figur, styrning } = scen.tre;
  return Object.assign(scen, {
    varld,
    plats: () => tillVarld(figur.kropp.position),
    hall: () => { const v = kamera.getWorldDirection(new T.Vector3()); return Math.atan2(v.z, v.x); },
    riktning: () => styrning.riktning,
  });
}

/** Det som skymmer figuren just nu, med namn. Räknar alla synliga meshar som skriver djup. */
function skymmer(scen) {
  const { scen: rot, kamera, figur, gruva, kristaller } = scen.tre;
  rot.updateMatrixWorld(true);
  const meshar = [];
  const ga = (o) => {
    if (!o.visible || o === figur.grupp) return;
    if (o.isMesh && o.material.depthWrite && o.count !== 0) meshar.push(o);
    o.children.forEach(ga);
  };
  ga(rot);
  const namn = (m) => {
    if (m === gruva.berg) return "berg";
    if (gruva.lyktor.meshar.includes(m)) return "lykta";
    if (gruva.stottor.some((s) => s.mesh === m)) return "stötta";
    if (kristaller.kristaller.some((k) => k.mesh === m)) return "kristall";
    return m === kristaller.jatteKropp ? "jätten" : `annat (${m.geometry.type})`;
  };
  const ut = [];
  const stral = new T.Raycaster();
  for (const m of meshar) if (m.isInstancedMesh) m.computeBoundingSphere();
  for (const [bx, hy] of PUNKTER) {
    const mal = figur.kropp.localToWorld(new T.Vector3((bx * BREDD) / 2, hy * HOJD, 0));
    const vag = mal.sub(kamera.position);
    stral.set(kamera.position, vag.clone().normalize());
    stral.far = vag.length() - 0.01;
    for (const t of stral.intersectObjects(meshar, false)) ut.push(`${namn(t.object)}@${bx},${hy}`);
  }
  return [...new Set(ut)];
}

/** Bredden först på ett rutnät: punkterna från `fran` till första punkt inom räckvidd av `mal`. */
function vag(varld, klara, fran, mal, malFramme) {
  const hinder = [
    ...varld.stations.filter((_, i) => !klara.has(i)).map((s) => ({ ...s, r: KRISTALL_RADIE + 3 })),
    ...(malFramme ? [{ ...varld.goal, r: JATTE_RADIE + 3 }] : []),
  ];
  const fri = (x, y) => !varld.blockedAt(x, y) && grottDjup(x, y) >= 19 && hinder.every((h) => Math.hypot(x - h.x, y - h.y) > h.r);
  const cell = (v) => Math.round(v / RUTA);
  const start = [cell(fran.x), cell(fran.y)];
  const forra = new Map([[start.join(), null]]);
  const ko = [start];
  while (ko.length) {
    const c = ko.shift();
    if (varld.reach({ x: c[0] * RUTA, y: c[1] * RUTA }, mal) <= varld.interactRadius - 4) {
      const ut = [];
      for (let n = c; n; n = forra.get(n.join())) ut.unshift({ x: n[0] * RUTA, y: n[1] * RUTA });
      return ut;
    }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n = [c[0] + dx, c[1] + dy];
      if (forra.has(n.join()) || !fri(n[0] * RUTA, n[1] * RUTA)) continue;
      forra.set(n.join(), c);
      ko.push(n);
    }
  }
  return null;
}

/** Spelar klart banan. styr(mal, scen) håller ner rätt tangenter eller flyttar fingret. */
async function spela(slump, { styr, slapp, bryt, vand }) {
  const scen = starta(slump);
  const { figur } = scen.tre;
  const klara = new Set();
  const m = { rutor: 0, skymd: [], vyByten: 0, tataByten: 0, mot: 0 };
  let vy = figur.vy, senasteByte = -99, forra = scen.plats();
  const ruta = (framat) => {
    const yaw = scen.hall();
    rig.ruta();
    m.rutor++;
    const s = skymmer(scen);
    if (s.length) m.skymd.push(`ruta ${m.rutor} ${scen.plats().x | 0},${scen.plats().y | 0}: ${s.join("+")}`);
    if (figur.vy !== vy) {
      m.vyByten++;
      if (m.rutor - senasteByte < 4) m.tataByten++;
      senasteByte = m.rutor;
      vy = figur.vy;
    }
    const nu = scen.plats();
    // Väggen kan knuffa figuren i sidled (den glider), men riktningen är aldrig mot kameran.
    if (framat && Math.hypot(nu.x - forra.x, nu.y - forra.y) > 0.5 && Math.cos(scen.riktning() - yaw) <= 0) m.mot++;
    forra = nu;
  };
  while (klara.size < 11) {
    const slut = klara.size === 10;
    const nasta = slut
      ? { i: 10, w: vag(scen.varld, klara, scen.plats(), scen.varld.goal, true) }
      : scen.varld.stations.map((s, i) => ({ i, w: klara.has(i) ? null : vag(scen.varld, klara, scen.plats(), s, false) }))
        .filter((n) => n.w).sort((a, b) => a.w.length - b.w.length)[0];
    assert.ok(nasta && nasta.w, `ingen väg till nästa kristall (${klara.size} klara)`);
    const w = nasta.w;
    let k = 0, n = 0;
    const mal = slut ? scen.varld.goal : scen.varld.stations[nasta.i];
    while (scen.varld.reach(scen.plats(), mal) > scen.varld.interactRadius - 2) {
      const p = scen.plats();
      while (k < w.length - 1 && Math.hypot(w[k].x - p.x, w[k].y - p.y) < 24) k++;
      ruta(styr(w[k], p, scen));
      if (slump() < 0.01) await vand(ruta);
      assert.ok(++n < 3000, `fastnade på väg till ${mal.x | 0},${mal.y | 0} vid ${p.x | 0},${p.y | 0}`);
    }
    slapp();
    ruta(false);
    if (slut) return m; // målet nått: sista trycket avslutar spelet
    bryt(scen);
    assert.ok(rig.los, "frågan öppnades");
    for (let i = 0; i < 3; i++) ruta(false);
    await rig.svara({ correct: true });
    // Närmaste kristallen kan vara en annan än den tänkta: läs av scenen.
    scen.tre.kristaller.kristaller.forEach((x, i) => x.klar && klara.add(i));
    for (let i = 0; i < 6; i++) ruta(false);
  }
  return m;
}

const nere = new Set();
const hall = (key, pa) => {
  if (pa === nere.has(key)) return;
  rig.tangent(key, pa ? "keydown" : "keyup");
  pa ? nere.add(key) : nere.delete(key);
};
const TANGENTER = {
  styr(mal, p, scen) {
    const d = vinkelDiff(Math.atan2(mal.y - p.y, mal.x - p.x), scen.riktning());
    hall("ArrowRight", d > 0.08);
    hall("ArrowLeft", d < -0.08);
    hall("ArrowUp", Math.abs(d) < 0.6);
    return Math.abs(d) < 0.6;
  },
  slapp: () => [...nere].forEach((k) => hall(k, false)),
  bryt: () => rig.tangent("e"),
  async vand(ruta) {
    TANGENTER.slapp();
    hall("ArrowDown", true);
    for (let i = 0; i < 12; i++) ruta(false);
    hall("ArrowDown", false);
  },
};

function finger() {
  let nerat = false;
  const f = {
    styr(mal, p, scen) {
      const o = scen.getAimOrigin();
      if (!nerat) rig.pek(scen.stage, "pointerdown", o.x, o.y);
      nerat = true;
      f.scen = scen;
      const v = Math.atan2(mal.y - p.y, mal.x - p.x) - scen.hall() - Math.PI / 2;
      rig.pek(scen.stage, "pointermove", o.x + Math.cos(v) * 150, o.y + Math.sin(v) * 150);
      return false;
    },
    slapp() {
      if (nerat) rig.pek(rig.fonster, "pointerup", 0, 0);
      nerat = false;
    },
    bryt(scen) {
      rig.pek(scen.stage, "pointerdown", 400, 300);
      rig.pek(rig.fonster, "pointerup", 400, 300);
    },
    async vand(ruta) {
      if (!nerat) return;
      const o = f.scen.getAimOrigin();
      rig.pek(f.scen.stage, "pointermove", o.x, o.y + 150);
      for (let i = 0; i < 12; i++) ruta(false);
    },
  };
  return f;
}

const FASTA = /berg|lykta|kristall/;

for (const fro of FRON) {
  for (const [namn, satt] of [["tangenter", () => TANGENTER], ["fingret", finger]]) {
    test(`hela banan med ${namn}, frö ${fro}: aldrig skymd av berg, lykta eller kristall, och framåt är bort`, async () => {
      nere.clear();
      const m = await spela(rng(fro), satt());
      assert.ok(m.rutor > 200, `${m.rutor} rutor`);
      assert.deepEqual(m.skymd.filter((s) => FASTA.test(s)), []);
      assert.equal(m.mot, 0, "pil upp går aldrig mot kameran");
      if (namn === "tangenter") assert.equal(m.tataByten, 0, "vyn byter inte fram och tillbaka");
    });
  }
}

test("ett finger som hålls stilla: högst ett vybyte, åt vilket håll det än pekar", () => {
  for (let grad = 0; grad < 360; grad += 5) {
    const scen = starta(rng(1));
    const o = scen.getAimOrigin(), v = (grad * Math.PI) / 180;
    rig.pek(scen.stage, "pointerdown", o.x, o.y);
    let vy = null, byten = 0;
    for (let i = 0; i < 75; i++) {
      // Handen darrar ett par pixlar.
      rig.pek(scen.stage, "pointermove", o.x + Math.cos(v) * 140 + (i % 3) - 1, o.y + Math.sin(v) * 140 + (i % 2));
      rig.ruta();
      if (vy && scen.tre.figur.vy !== vy) byten++;
      vy = scen.tre.figur.vy;
    }
    rig.spel.destroy();
    assert.ok(byten <= 1, `${grad}°: ${byten} byten`);
  }
});

// --- Kända fel (rapporterade på #958). Ta bort todo när de är lagade. -----------------

test("jättekristallen skymmer inte figuren som står vid den", { todo: "cirklarna i skymning.js täcker inte hela jätten och räknas bara fram till fötterna" }, () => {
  const scen = starta(rng(1));
  const { goal } = scen.varld;
  for (let i = 0; i < 10; i++) scen.markStationCleared(i);
  scen.spawnGoal(goal);
  const skymda = [];
  for (let v = 0; v < 360; v += 30) {
    const p = { x: goal.x + Math.cos((v * Math.PI) / 180) * 50, y: goal.y + Math.sin((v * Math.PI) / 180) * 50 };
    if (scen.varld.blockedAt(p.x, p.y)) continue;
    scen.placePlayer(p);
    for (let r = 0; r < 12; r++) {
      scen.styr({ x: 1, y: 0 }, Math.PI / 6 / SVANG_FART);
      for (let i = 0; i < 40; i++) scen.frame(p, 0.05);
      if (skymmer(scen).some((s) => s.startsWith("jätten"))) skymda.push(`${p.x | 0},${p.y | 0} håll ${r}`);
    }
  }
  assert.deepEqual(skymda, []);
});

test("en kort tryckning på pil ner mellan två bildrutor vänder ändå", { todo: "input.js minns inte tryck som släppts före nästa bildruta" }, () => {
  const scen = starta(rng(1));
  rig.tangent("ArrowDown");
  rig.tangent("ArrowDown", "keyup");
  rig.ruta(2);
  assert.ok(Math.abs(scen.riktning() - Math.PI) < 1e-6);
});

test("pil ner som hålls medan upp trycks och släpps vänder bara en gång", { todo: "styrning.js nollar 'nere' när upp och ner tar ut varandra" }, () => {
  const scen = starta(rng(1));
  rig.tangent("ArrowDown");
  rig.ruta(2);
  rig.tangent("ArrowUp");
  rig.ruta(2);
  rig.tangent("ArrowUp", "keyup");
  rig.ruta(2);
  assert.ok(Math.abs(scen.riktning() - Math.PI) < 1e-6, `${scen.riktning() / Math.PI} halva varv`);
});
