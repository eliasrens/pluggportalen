// Havshoppet (#968): blocken och figuren ryms alltid i bild (src/hopp/hopp-vy.js).
// Ren Node: node --test test/hopp-vy.test.js
import { test } from "node:test";
import assert from "node:assert/strict";
import { GLID, blockLagen } from "../src/hopp/hopp-rorelse.js";
import { LYFT, SYNFALT, blockPlats, blockRam, blockRuta, kameraPlats, plattorRyms, projicera, valjVy } from "../src/hopp/hopp-vy.js";
import { seededRng } from "../src/mult/generator.js";
import { laddaThree } from "../src/tre/tre-ladda.js";

const HUD = 120; // räknaren och en kort fråga
// Skärmarna i uppdraget §3, i helskärm och som spelytan i sidan (63-havshoppet.css, preview och gameFrame).
const YTOR = [
  ["1366×768 helskärm", 1366, 768], ["1366×768 i sidan", 840, 568],
  ["1920×1080 helskärm", 1920, 1080], ["1920×1080 i sidan", 840, 720],
  ["820×1180 helskärm", 820, 1180], ["820×1180 i sidan", 780, 720],
  ["390×844 helskärm", 390, 844], ["390×844 i sidan", 358, 641],
];

for (const [namn, bredd, hojd] of YTOR) {
  test(`${namn}: alla block helt i bild under frågan i alla biom, och inget täcker något annat`, () => {
    for (const antal of [2, 3, 4]) for (const topp of [HUD, hojd - 300]) {
      const yta = { bredd, hojd };
      const vy = valjVy({ ...yta, topp, antal });
      const huvud = projicera(vy, yta, { x: 0, y: 1.7, z: 0 });
      for (let biom = 0; biom < GLID.length; biom++) for (let tid = 0; tid < 40; tid += 0.37) {
        const lagen = blockLagen(tid, { biom, varv: 10, antal });
        const platser = lagen.map(({ y, dx }, i) => {
          const p = blockPlats(i, antal, vy.smal);
          return { x: p.x + dx, y: y + LYFT, z: p.z };
        });
        const rutor = platser.map((p) => blockRuta(vy, yta, p));
        rutor.forEach((r, i) => {
          const var_ = `block ${i + 1} av ${antal}, topp ${topp}, biom ${biom}`;
          const allt = blockRam(vy, yta, platser[i]);
          assert.ok(allt.v >= 0 && allt.h <= bredd, `utanför i sidled: ${var_}`);
          assert.ok(allt.o >= topp && allt.n <= hojd, `utanför i höjdled: ${var_}`);
          assert.ok(r.y + r.h / 2 < huvud.y, `figuren skymmer svaret: ${var_}`);
          if (i) assert.ok(r.x + r.w / 2 > rutor[i - 1].x + rutor[i - 1].w / 2, "ordningen från vänster");
          for (const s of rutor.slice(0, i))
            assert.ok(r.x >= s.x + s.w || s.x >= r.x + r.w || r.y >= s.y + s.h || s.y >= r.y + r.h, `överlapp: ${var_}`);
        });
      }
    }
  });
}

test("mobilen: sicksack, och varje block är stort nog att trycka på. Dator och platta: en rad", () => {
  for (const [namn, bredd, hojd] of YTOR) {
    const vy = valjVy({ bredd, hojd, topp: HUD });
    assert.equal(vy.smal, bredd < 400, namn);
    for (let i = 0; i < 4; i++) {
      const r = blockRuta(vy, { bredd, hojd }, blockPlats(i, 4, vy.smal));
      assert.ok(r.w >= 64 && r.h >= 34, `${namn}: ${Math.round(r.w)} × ${Math.round(r.h)}`);
    }
  }
});

/** Täcker plattorna varandra eller sticker de ut ur ytan någon gång? Räknat bildruta för bildruta. */
function krockar(vy, yta, { bredder, hojd }, biom) {
  for (let tid = 0; tid < 60; tid += 0.29) {
    const p = blockLagen(tid, { biom, varv: 10, antal: bredder.length }).map(({ y, dx }, i) => {
      const q = blockPlats(i, bredder.length, vy.smal);
      const r = blockRuta(vy, yta, { x: q.x + dx, y: y + (i === Math.floor(tid) % 4 ? LYFT : 0), z: q.z });
      return { x: r.x + r.w / 2, y: r.y + r.h / 2, w: bredder[i] };
    });
    for (let i = 0; i < p.length; i++) {
      if (p[i].x - p[i].w / 2 < 0 || p[i].x + p[i].w / 2 > yta.bredd) return true;
      for (let k = 0; k < i; k++)
        if (Math.abs(p[i].x - p[k].x) < (p[i].w + p[k].w) / 2 && Math.abs(p[i].y - p[k].y) < hojd) return true;
    }
  }
  return false;
}

test("svarens plattor: det plattorRyms godkänner täcker aldrig varandra och sticker aldrig ut", () => {
  const rng = seededRng(5);
  let ja = 0, nej = 0;
  for (const [namn, bredd, hojd] of YTOR) for (const antal of [2, 3, 4]) for (const biom of [0, 1, 2]) {
    const vy = valjVy({ bredd, hojd, topp: HUD, antal });
    for (let n = 0; n < 60; n++) {
      const plattor = { bredder: Array.from({ length: antal }, () => 40 + rng() * 260), hojd: 40 + rng() * 24 };
      if (!plattorRyms(vy, { bredd, hojd }, plattor, biom)) { nej++; continue; }
      ja++;
      assert.ok(!krockar(vy, { bredd, hojd }, plattor, biom), `${namn}, biom ${biom}: ${plattor.bredder.map(Math.round)}`);
    }
  }
  assert.ok(ja > 200 && nej > 200, `${ja} ja, ${nej} nej`);
});

test("plattorna: tabellsvar får alltid plats, A–D också under en lång fråga, fyra långa ord inte i sidan", () => {
  for (const [namn, bredd, hojd] of YTOR) {
    const yta = { bredd, hojd };
    const vy = valjVy({ ...yta, topp: HUD });
    for (const biom of [0, 1, 2]) {
      assert.ok(plattorRyms(vy, yta, { bredder: [76, 76, 76, 76], hojd: 40 }, biom), `"100" (74 px i webbläsaren) ryms: ${namn}, biom ${biom}`);
      for (let fri = 300; fri < hojd - HUD; fri += 20) {
        const lag = valjVy({ ...yta, topp: hojd - fri });
        assert.ok(!krockar(lag, yta, { bredder: [45, 45, 45, 45], hojd: 40 }, biom), `A–D: ${namn}, ${fri} px, biom ${biom}`);
      }
      if (bredd <= 840) assert.ok(!plattorRyms(vy, yta, { bredder: [240, 235, 230, 230], hojd: 40 }, biom), `långa ord: ${namn}`);
    }
  }
});

test("projicera räknar som three-kameran: knapparna hamnar på blocken", async () => {
  const T = await laddaThree();
  const yta = { bredd: 840, hojd: 568 }, kam = { x: 0.7, z: -1.3 };
  const vy = valjVy({ ...yta, topp: 130 });
  const k = new T.PerspectiveCamera(SYNFALT, 1, 0.5, 220);
  const p = kameraPlats(vy, kam);
  k.position.set(p.x, p.y, p.z);
  k.lookAt(kam.x, 0, kam.z + vy.malZ);
  k.setViewOffset(yta.bredd, yta.hojd - vy.topp, 0, -vy.topp, yta.bredd, yta.hojd);
  k.updateMatrixWorld();
  for (const q of [{ x: -4, y: 0.1, z: -4.6 }, { x: 3, y: -0.3, z: -7 }, { x: 0, y: 1.7, z: 0 }]) {
    const v = new T.Vector3(q.x, q.y, q.z).project(k), m = projicera(vy, yta, q, kam);
    assert.ok(Math.abs(((v.x + 1) / 2) * yta.bredd - m.x) < 0.01);
    assert.ok(Math.abs(((1 - v.y) / 2) * yta.hojd - m.y) < 0.01);
  }
});
