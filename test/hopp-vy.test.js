// Havshoppet (#968): blocken och figuren ryms alltid i bild (src/hopp/hopp-vy.js).
// Ren Node: node --test test/hopp-vy.test.js
import { test } from "node:test";
import assert from "node:assert/strict";
import { GLID, blockLagen } from "../src/hopp/hopp-rorelse.js";
import { LYFT, SYNFALT, blockPlats, blockRam, blockRuta, kameraPlats, projicera, valjVy } from "../src/hopp/hopp-vy.js";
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
