// ============================================================================
// Havshoppet (#977): sakerna i vattnet står fast på havet, kommer närmare och åker ut åt
// sidan. Var de står: src/hopp/hopp-dekor.js. Kör: node --test test/hopp-dekor.test.js
// Hur de ritas i 3D och 2D: hopp-dekor-scen.test.js.
// ============================================================================

import { test } from "node:test";
import assert from "node:assert/strict";
import { YTOR, holje, konvext, overlapp, ruta, spela, syns } from "./helpers/hopp-hav.js";
import { seededRng } from "../src/mult/generator.js";
import { skapaBana } from "../src/hopp/hopp-bana.js";
import { blockLagen } from "../src/hopp/hopp-rorelse.js";
import { EFTER_RATT, FLYT_IN, HOPP } from "../src/hopp/hopp-tider.js";
import { BLOCK_BOTTEN, blockPlats, blockRam, projicera } from "../src/hopp/hopp-vy.js";

for (const [namn, yta] of Object.entries(YTOR)) {
  test(`${namn}: ingen sak täcker block, svar eller figur på 480 frågor med två, tre, fyra och blandat antal svar`, () => {
    for (const antal of [2, 3, 4, "blandat"]) {
      let passerar = 0, kollade = 0;
      const fore = new Map();
      spela({
        yta, antal, hopp: 120, fro: 3,
        varje(bana, lage) {
          const k = bana.kam.lage(), { vy } = bana.kam;
          const block = bana.block.filter((b) => b.iBruk && b.sjunker === null).map((b) => ({ z: b.z, p: ruta(blockRam(vy, yta, b, k)) }));
          const horn = (x, y) => projicera(vy, yta, { x: bana.fot.x + x, y: bana.fot.y + bana.lyft + y, z: bana.fot.z }, k);
          const [a, b] = [horn(-0.8, 1.8), horn(0.8, 0)];
          const fria = [...block, { z: bana.fot.z, p: ruta({ v: a.x, h: b.x, o: a.y, n: b.y }) }];
          bana.dekor.saker.forEach((s) => {
            const { z } = bana.dekor.lage(s), fram = k.z - z, var_ = syns(bana, s);
            if (fore.get(s) && !var_ && fram < 22 && lage !== "start") passerar++;
            fore.set(s, var_);
            if (!var_ || fram > 32) return;
            const p = konvext(holje(bana, s).p);
            for (const f of fria) {
              if (z < f.z) continue; // saken står bakom
              kollade++;
              assert.ok(overlapp(p, f.p) < 1, `${antal} svar, ${lage}: ${overlapp(p, f.p).toFixed(1)} px`);
            }
          });
        },
      });
      // Ett quiz på mobil: korridoren är bred för en rad också, så i sicksack åker sakerna ut ur bilden innan de är framme
      // vid blocken. Med frågor av olika höjd: hopp-dekor-yta.test.js.
      const quizMobil = antal === "blandat" && yta.bredd < 560, minst = quizMobil ? 3 : 24;
      assert.ok(passerar >= minst, `${antal} svar: bara ${passerar} saker åkte ut åt sidan på 120 hopp`);
      assert.ok(kollade > 0 || quizMobil);
    }
  });

  test(`${namn}: en sak byter plats bara när den inte syns, och varje synlig sak kommer närmare och växer`, () => {
    for (const antal of [2, 4]) {
      const fore = new Map();
      let byten = 0, framat = 0;
      spela({
        yta, antal, hopp: 60, fro: 5, bilder: 30,
        varje(bana, lage) {
          bana.dekor.saker.forEach((s) => {
            const nu = { x: s.x, z: s.z, s: s.s, syns: syns(bana, s), fram: bana.kam.lage().z - bana.dekor.lage(s).z }, f = fore.get(s);
            fore.set(s, nu);
            if (!f || lage === "start") return; // allt läggs om bakom slöjan
            if (f.x === nu.x && f.z === nu.z && f.s === nu.s) {
              assert.ok(nu.fram <= f.fram + 1e-9, "aldrig bakåt");
              if (nu.fram < f.fram - 1e-9) framat++;
              return;
            }
            byten++;
            assert.ok(!f.syns && !nu.syns, `${antal} svar, ${lage}: bytte plats i bild`);
          });
        },
      });
      assert.ok(byten > 0 && framat > 1000);
    }
  });
}

test("havet glider bara åt hoppets håll, aldrig längre än hoppets steg i sidled, och ungefär ett hopp av tio", () => {
  for (const [namn, yta] of Object.entries(YTOR)) {
    for (const antal of [2, 3, 4, "blandat"]) {
      let glider = 0;
      spela({
        yta, antal, hopp: 400, fro: 9,
        efterHopp(bana, { glid, steg, i }) {
          if (Math.abs(glid) < 0.02) return;
          glider++;
          assert.ok(glid * steg.x > 0, `${namn}, ${antal} svar, hopp ${i}: fel håll`);
          assert.ok(Math.abs(glid) <= Math.abs(steg.x) + 0.02, `${namn}, ${antal} svar, hopp ${i}: ${glid} mot ${steg.x}`);
        },
      });
      assert.ok(glider <= 400 * 0.16, `${namn}, ${antal} svar: ${glider} av 400 hopp`);
    }
  }
});

test("havet står still medan eleven tänker, och går i ett drag under hoppet utan att vända i bild", () => {
  for (const lugnt of [false, true]) {
    let forra = null, glidande = 0;
    spela({
      yta: YTOR["1366×768"], hopp: 300, fro: 12, bilder: 60, lugnt,
      varje(bana, lage) {
        const nu = { ...bana.dekor.nolla, k: bana.kam.lage(), hav: bana.hav, version: bana.dekor.version };
        if (forra && lage === "val") for (const a of ["x", "z"]) assert.ok(Math.abs(nu.hav[a] - forra.hav[a]) < 1e-9, "rör sig medan eleven tänker");
        if (forra && lage !== "start") {
          // Mönstret i bild går åt samma håll som kameran, eller står still.
          const kamera = nu.k.x - forra.k.x, hav = nu.hav.x - forra.hav.x;
          if (lage !== "ratt" || Math.abs(kamera) < 1) assert.ok(hav * kamera >= -1e-6, "vänder");
          if (Math.abs(hav - kamera) > 1e-6) glidande++;
        }
        forra = nu;
      },
    });
    assert.ok(glidande > 0, "slumpfröet ger minst ett glid");
  }
});

test("när världen flyttas tillbaka, när ön dyker upp och i hoppet dit står sakerna och vågorna still i bild", () => {
  const bana = skapaBana({ slump: seededRng(4) }), yta = YTOR["1366×768"];
  const iBild = () => bana.dekor.saker.filter((s) => syns(bana, s)).map((s) => {
    const { x, z } = bana.dekor.lage(s), p = projicera(bana.kam.vy, yta, { x, y: BLOCK_BOTTEN, z }, bana.kam.lage());
    return { s, x: p.x, y: p.y, dx: bana.dekor.lage(s).x - bana.kam.lage().x + bana.hav.x };
  });
  const lika = (gor, vad) => {
    const fore = iBild(), hav = bana.hav;
    gor();
    const efter = iBild();
    assert.ok(fore.length >= 3 && fore.length === efter.length, vad);
    fore.forEach((f, i) => assert.ok(Math.hypot(f.x - efter[i].x, f.y - efter[i].y) < 0.001, `${vad}: ${f.x} → ${efter[i].x}`));
    assert.ok(Math.hypot(hav.x - bana.hav.x, hav.z - bana.hav.z) < 1e-9, `${vad}: vågorna`);
  };
  const kor = (tid) => { for (let i = 0; i < tid * 60; i++) bana.stega(1 / 60); };
  bana.start({ biom: 0 });
  bana.storlek(yta);
  bana.nyFraga({ antal: 4, biom: 0, varv: 1 });
  kor(1);
  for (let i = 0; i < 10; i++) {
    lika(() => bana.hoppa((i * 3) % 4), "avstampet");
    kor(HOPP);
    lika(() => bana.ratt(), "tillbakaflytten");
    if (i === 9) break;
    kor(EFTER_RATT);
    lika(() => bana.nyFraga({ antal: 4, biom: 0, varv: 1 }), "ny fråga");
    kor(1);
  }
  lika(() => bana.visaO(), "ön dyker upp");
  kor(0.6);
  lika(() => bana.hoppaTillO(), "hoppet till ön");
  let forra = iBild();
  for (let i = 0; i < 60; i++) {
    bana.stega(1 / 60);
    const nu = iBild();
    for (const f of forra) {
      const e = nu.find((q) => q.s === f.s);
      if (e) assert.ok(Math.hypot(e.x - f.x, e.y - f.y) < 40, "ryck i hoppet till ön");
    }
    forra = nu;
  }
});

test("fel svar: havet går tillbaka med kameran till precis där det låg", () => {
  const bana = skapaBana({ slump: seededRng(6) });
  bana.start({ biom: 0 });
  bana.storlek(YTOR["1366×768"]);
  bana.nyFraga({ antal: 4, biom: 0, varv: 1 });
  const kor = (tid) => { for (let i = 0; i < tid * 60; i++) bana.stega(1 / 60); };
  kor(1);
  const fore = { ...bana.hav };
  bana.hoppa(3);
  kor(HOPP);
  bana.fel(0);
  kor(1.2);
  assert.ok(Math.hypot(bana.hav.x - fore.x, bana.hav.z - fore.z) < 1e-6, JSON.stringify([fore, bana.hav]));
});

test("mobilen vrids mitt i ett hopp: fri korridor efteråt. Byter bara fönstret storlek står sakerna kvar", () => {
  const smal = YTOR["390×844"], bred = { bredd: 804, hojd: 390, topp: 90 }, storre = { ...bred, bredd: 1000, hojd: 700 };
  for (let fro = 1; fro <= 60; fro++) {
    const rng = seededRng(fro), bana = skapaBana({ slump: rng });
    let yta = fro % 2 ? smal : bred;
    const kor = (tid, kolla) => {
      for (let i = 0; i < tid * 30; i++) {
        bana.stega(1 / 30);
        if (!kolla) continue;
        for (const s of bana.dekor.saker.filter((q) => syns(bana, q))) for (const b of bana.block.filter((q) => q.iBruk && q.sjunker === null)) {
          if (bana.dekor.lage(s).z < b.z) continue;
          assert.ok(overlapp(konvext(holje(bana, s).p), ruta(blockRam(bana.kam.vy, bana.kam.yta, b, bana.kam.lage()))) < 1, `frö ${fro}`);
        }
      }
    };
    const fraga = () => bana.nyFraga({ antal: 4, biom: 1, varv: 1 });
    bana.start({ biom: 0 });
    bana.storlek(yta);
    fraga();
    kor(1);
    for (let i = 0; i < 9; i++) {
      bana.hoppa(Math.floor(rng() * 4));
      kor(0.3);
      const fore = bana.dekor.saker.map((s) => `${s.x},${s.z},${s.s}`).join(), hav = { ...bana.hav };
      if (i === 3) bana.storlek(yta = yta === smal ? bred : smal);
      else if (i === 5 && yta === bred) {
        bana.storlek(yta = storre);
        assert.equal(bana.dekor.saker.map((s) => `${s.x},${s.z},${s.s}`).join(), fore);
        assert.ok(Math.hypot(hav.x - bana.hav.x, hav.z - bana.hav.z) < 1e-9);
      }
      kor(HOPP - 0.3);
      bana.ratt();
      kor(EFTER_RATT, i >= 3);
      fraga();
      kor(FLYT_IN + 0.2, i >= 3);
    }
  }
});

test("raden är på plats i samma ögonblick och på samma ställe som utan glid, också med ojämna bildrutor", () => {
  for (const lugnt of [false, true]) for (const smal of [false, true]) {
    const rng = seededRng(21), bana = skapaBana({ slump: rng, lugnt }), yta = smal ? YTOR["390×844"] : YTOR["1366×768"];
    const dt = () => (rng() < 0.15 ? 0.1 : 0.008 + rng() * 0.03);
    // Som i hopp-spel.js: läget byts när tiden har gått, sedan stegas banan.
    const kor = (tid, sedan) => {
      for (let t = 0; ;) {
        const h = dt();
        t += h;
        if (t >= tid) { sedan(); bana.stega(h); return h; }
        bana.stega(h);
      }
    };
    bana.start({ biom: 0 });
    bana.storlek(yta);
    bana.nyFraga({ antal: 4, biom: 1, varv: 1 });
    kor(1, () => {});
    let glid = 0;
    for (let i = 0; i < 400; i++) {
      bana.hoppa(Math.floor(rng() * 4));
      if (Math.abs(bana.dekor.glid) > 0.5) glid++;
      kor(HOPP, () => bana.ratt());
      let radTid = kor(EFTER_RATT, () => {
        if (i % 10 === 9) bana.start({ biom: 0 });
        bana.nyFraga({ antal: 4, biom: 1, varv: 1 });
      });
      const rad = () => bana.block.filter((b) => b.iBruk && b.sjunker === null).slice().sort((a, b) => a.x - b.x).filter((b) => Math.abs(b.z) > 1);
      for (let t = 0, forst = true; t < FLYT_IN + 0.3;) {
        const h = dt();
        t += h;
        radTid += h;
        const fore = rad().map((b) => b.x), { kvar } = bana.dekor;
        bana.stega(h);
        const lagen = blockLagen(Math.max(0, radTid - FLYT_IN), { biom: 1, varv: 1, antal: 4, stilla: lugnt });
        // På vägen in ligger blocken lika långt efter som havet har kvar att glida.
        rad().forEach((b, j) => assert.ok(Math.abs(b.x + kvar - blockPlats(j, 4, bana.kam.smal).x - lagen[j].dx) < 1e-6, "följer havet"));
        if (t < FLYT_IN) continue; // nu får eleven svara
        const nu = rad();
        assert.equal(nu.length, 4);
        if (forst) assert.ok(Math.abs(bana.dekor.kvar) < 0.05, `havet har ${bana.dekor.kvar} kvar när eleven får svara`);
        nu.forEach((b, j) => {
          const p = blockPlats(j, 4, bana.kam.smal);
          assert.ok(Math.abs(b.x - p.x - lagen[j].dx) < 0.05, `block ${j} är ${b.x - p.x - lagen[j].dx} fel`);
          assert.ok(Math.abs(b.z - p.z) < 1e-9, "framme");
          if (fore.length === 4) assert.ok(Math.abs(b.x - fore[j]) < 0.08, "hoppar till");
        });
        forst = false;
      }
    }
    assert.ok(glid >= 5, `bara ${glid} glid`);
  }
});
