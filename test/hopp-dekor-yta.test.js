// ============================================================================
// Havshoppet (#977): sakerna i vattnet när spelytan ändras under spelet. Frågans höjd,
// fönstret, helskärm och mobilens adressfält. Kör: node --test test/hopp-dekor-yta.test.js
// Måtten på mobilen är mätta i webbläsaren, 390 px brett fönster.
// ============================================================================

import { test } from "node:test";
import assert from "node:assert/strict";
import { holje, konvext, overlapp, ruta, syns } from "./helpers/hopp-hav.js";
import { seededRng } from "../src/mult/generator.js";
import { skapaBana } from "../src/hopp/hopp-bana.js";
import { EFTER_RATT, FLYT_IN, HOPP } from "../src/hopp/hopp-tider.js";
import { blockRam } from "../src/hopp/hopp-vy.js";

const mobil = (hojd, topp) => ({ bredd: 350, hojd, topp });

/** Spelar med en ny yta per fråga. fore/efter anropas runt varje byte, val när eleven får svara. */
function spela({ ytor, hopp, fro = 1, byte = () => {}, val = () => {} }) {
  const rng = seededRng(fro), bana = skapaBana({ slump: rng });
  const kor = (tid) => { for (let i = 0; i < tid * 30; i++) bana.stega(1 / 30); };
  const lagen = () => bana.dekor.saker.map((s) => ({ x: s.x, z: s.z, syns: syns(bana, s) }));
  const fraga = () => {
    const fore = lagen();
    bana.storlek(ytor[Math.floor(rng() * ytor.length)]);
    byte(fore, lagen());
    bana.nyFraga({ antal: 4, flest: 4, biom: 2, varv: 1 });
    kor(FLYT_IN + 0.1);
    val(bana);
  };
  bana.start({ biom: 2 });
  bana.storlek(ytor[0]);
  bana.nyFraga({ antal: 4, flest: 4, biom: 2, varv: 1 });
  kor(1);
  for (let i = 1; i <= hopp; i++) {
    bana.hoppa(Math.floor(rng() * 4));
    kor(HOPP);
    bana.ratt();
    kor(EFTER_RATT);
    if (i % 10 === 0) { bana.start({ biom: 2 }); bana.nyFraga({ antal: 4, flest: 4, biom: 2, varv: 1 }); kor(1); } else fraga();
  }
}
const flyttade = (fore, efter) => fore.filter((f, i) => (f.x !== efter[i].x || f.z !== efter[i].z) && (f.syns || efter[i].syns)).length;

test("dator och surfplatta: fönstrets storlek, helskärm och frågans höjd flyttar aldrig en sak", () => {
  const ytor = [[1656, 1080, 132], [1920, 1080, 132], [1102, 768, 250], [643, 583, 132], [560, 500, 132], [780, 720, 300]].map(([bredd, hojd, topp]) => ({ bredd, hojd, topp }));
  let byten = 0;
  spela({ ytor, hopp: 100, byte(f, e) { byten++; assert.equal(flyttade(f, e), 0); } });
  assert.ok(byten >= 90);
});

test("mobil: en längre eller kortare fråga ställer inte om havet i bild", { todo: "#977: dekor.yta() lägger ut allt på nytt" }, () => {
  spela({ ytor: [mobil(641, 162), mobil(662, 362), mobil(750, 450)], hopp: 40, byte(f, e) { assert.equal(flyttade(f, e), 0); } });
});

test("mobil: adressfältet som visas eller göms ställer inte om havet i bild", { todo: "#977: samma fel, ytan är 76dvh hög" }, () => {
  spela({ ytor: [mobil(505, 130), mobil(566, 130)], hopp: 40, byte(f, e) { assert.equal(flyttade(f, e), 0); } });
});

test("mobil: ingen sak täcker ett block när frågan blir så lång att raderna byter form", { todo: "#977: korridoren blir bredare utan att sakerna flyttas" }, () => {
  let varst = 0, antal = 0;
  spela({
    ytor: [162, 206, 250, 318].map((topp) => mobil(641, topp)), hopp: 1500, fro: 5,
    val(bana) {
      const { kam, dekor } = bana;
      let nu = 0;
      for (const b of bana.block.filter((q) => q.iBruk && q.sjunker === null)) {
        const p = ruta(blockRam(kam.vy, kam.yta, b, kam.lage()));
        for (const s of dekor.saker) if (dekor.lage(s).z >= b.z && syns(bana, s)) nu = Math.max(nu, overlapp(konvext(holje(bana, s).p), p));
      }
      if (nu >= 1) antal++;
      varst = Math.max(varst, nu);
    },
  });
  assert.equal(antal, 0, `${antal} frågor, som mest ${varst.toFixed(1)} px`);
});
