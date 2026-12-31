// ============================================================================
// Husvärlden (#1025): platsen eleven valde sist gäller alltid. Resor som avbryts medan
// något laddar eller medan kameran åker, med den riktiga pages-varld.js.
// Kör: node --test test/varld-resor.test.js
// ============================================================================

import { before, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { skapaVarld } from "./helpers/varld-rigg.js";

let v;
before(async () => { v = await skapaVarld(); });
beforeEach(() => { v.lugnt = false; });

/** Adressen → det eleven ska se när allt har laddat klart. */
const PLATS = {
  "#/elev/rum": { niva: "rum", titel: "Mitt rum 🛏️", lager: "rum-lager" },
  "#/elev/hus": { niva: "hus", titel: "Alvas hus 🏠", lager: "ute-lager" },
  "#/elev/gard": { niva: "gard", titel: "Gården 🌾", lager: "gard-lager" },
  "#/elev/laggard": { niva: "laggard", titel: "Inne i laggården 🐄", lager: "laggard-lager" },
  "#/elev/by": { niva: "by", titel: "Klass 4A 🏘️", lager: "by-lager" },
  "#/elev/skolan": { niva: "skola", titel: "Skolan 🏫", lager: "skola-lager" },
  "#/elev/kompis?id=bilal": { niva: "kompishus", titel: "Bilals hus 🏠", lager: "kompis-lager" },
  "#/elev/kompis?id=cleo": { niva: "kompishus", titel: "Cleos hus 🏠", lager: "kompis-lager" },
  "#/elev/grannby?id=4b": { niva: "grannby", titel: "Klass 4Bs by 🏘️", lager: "grannby-lager" },
  "#/elev/grannby?id=4c": { niva: "grannby", titel: "Klass 4Cs by 🏘️", lager: "grannby-lager" },
  "#/elev/grannhus?id=dani&klass=4b": { niva: "grannbyhus", titel: "Danis hus 🏠", lager: "grannbyhus-lager" },
};

function arPa(hash, var_ = "") {
  const { niva, titel, lager } = PLATS[hash];
  assert.deepEqual(v.lage(), { adress: hash, niva, titel, rum: niva === "rum" ? 1 : 0, lager: [lager] }, var_);
  assert.deepEqual(v.fel, [], var_);
}

// --- Acceptansen: rum → plats → rum medan platsen laddar --------------------
// Den första körs först i filen: modulen laddas bara en gång.
test("rum → gård → rum medan gårdens kod laddas: rummet är öppet", async () => {
  await v.starta("#/elev/rum");
  arPa("#/elev/rum");
  const slapp = v.haller("gardmodul");
  v.till("#/elev/gard");
  await v.vanta(100);
  v.till("#/elev/rum");
  await v.vanta(100);
  slapp();
  await v.lugn();
  arPa("#/elev/rum");
});

for (const plats of ["#/elev/gard", "#/elev/laggard"]) {
  test(`rum → ${plats} → rum medan gården hämtas: rummet är öppet`, async () => {
    await v.starta("#/elev/rum");
    const slapp = v.haller("getFarm");
    v.till(plats);
    await v.vanta(100);
    v.till("#/elev/rum");
    await v.vanta(100);
    slapp();
    await v.lugn();
    arPa("#/elev/rum");
    assert.equal(v.oppningar, 1, "rummet stängdes aldrig");
  });

  test(`rum → ${plats} → rum medan kameran åker ut: rummet är öppet`, async () => {
    for (const ms of [0, 20, 300, 880, 920, 1200, 1900]) {
      await v.starta("#/elev/rum");
      v.till(plats);
      await v.vanta(ms);
      v.till("#/elev/rum");
      await v.lugn();
      arPa("#/elev/rum", `tillbaka efter ${ms} ms`);
    }
  });
}

test("samma sak när eleven redan har varit på platsen: kamerorna finns", async () => {
  for (const [hem, plats] of [["#/elev/hus", "#/elev/gard"], ["#/elev/by", "#/elev/kompis?id=bilal"], ["#/elev/skolan", "#/elev/grannby?id=4b"]]) {
    await v.starta(hem);
    v.till(plats);
    await v.lugn();
    for (const ms of [0, 300, 920, 1200]) {
      v.till("#/elev/rum");
      await v.lugn();
      v.till(plats);
      await v.vanta(ms);
      v.till("#/elev/rum");
      await v.lugn();
      arPa("#/elev/rum", `${plats}, tillbaka efter ${ms} ms`);
    }
  }
});

test("hus → by → rum medan byn hämtas: rummet är öppet", async () => {
  await v.starta("#/elev/hus");
  const slapp = v.haller("by");
  v.till("#/elev/by");
  await v.vanta(100);
  v.till("#/elev/rum");
  await v.vanta(100);
  slapp();
  await v.lugn();
  arPa("#/elev/rum");
});

test("hus → skola → rum: rummet är öppet", async () => {
  for (const ms of [0, 20, 300, 880, 920]) {
    await v.starta("#/elev/hus");
    v.till("#/elev/skolan");
    await v.vanta(ms);
    v.till("#/elev/rum");
    await v.lugn();
    arPa("#/elev/rum", `vidare efter ${ms} ms`);
  }
});

// --- Övriga platser och väntningar -------------------------------------------
test("en resa som avbryts byter aldrig plats eller adress efteråt", async () => {
  const fall = [
    // [start, laddning som dröjer, avbruten plats, platsen eleven valde sist]
    ["#/elev/hus", "getFarm", "#/elev/gard", "#/elev/by"],
    ["#/elev/hus", "getFarm", "#/elev/gard", "#/elev/hus"],
    ["#/elev/hus", "by", "#/elev/kompis?id=bilal", "#/elev/rum"],
    ["#/elev/hus", "by", "#/elev/kompis?id=okand", "#/elev/rum"],
    ["#/elev/hus", "by", "#/elev/by", "#/elev/skolan"],
    ["#/elev/hus", "by", "#/elev/by", "#/elev/gard"],
    ["#/elev/skolan", "grannby", "#/elev/grannby?id=4b", "#/elev/rum"],
    ["#/elev/skolan", "grannby", "#/elev/grannby?id=4b", "#/elev/by"],
    ["#/elev/skolan", "grannby", "#/elev/grannhus?id=dani&klass=4b", "#/elev/rum"],
    ["#/elev/skolan", "grannby", "#/elev/grannhus?id=okand&klass=4b", "#/elev/hus"],
  ];
  for (const [start, dröjer, avbruten, sist] of fall) {
    await v.starta(start);
    const slapp = v.haller(dröjer);
    v.till(avbruten);
    await v.vanta(1000);
    v.till(sist);
    await v.vanta(1000);
    slapp();
    await v.lugn();
    arPa(sist, `${start} → ${avbruten} → ${sist}`);
  }
});

test("två grannbyar efter varandra: den som laddar sist skriver inte över", async () => {
  await v.starta("#/elev/skolan");
  const slapp = v.haller("grannby:4b");
  v.till("#/elev/grannby?id=4b");
  await v.vanta(50);
  v.till("#/elev/grannby?id=4c");
  await v.lugn();
  slapp();
  await v.lugn();
  arPa("#/elev/grannby?id=4c");
  assert.deepEqual(v.tomter("grannby-lager"), ["finn"]);
  v.till("#/elev/grannhus?id=finn&klass=4c");
  await v.lugn();
  assert.equal(v.lage().titel, "Finns hus 🏠");
});

test("kompishuset direkt efter byn: eleven kommer tillbaka till byn", async () => {
  await v.starta("#/elev/hus");
  const slapp = v.haller("by");
  v.till("#/elev/by");
  await v.vanta(50);
  v.till("#/elev/kompis?id=bilal");
  await v.vanta(50);
  slapp();
  await v.lugn();
  arPa("#/elev/kompis?id=bilal");
  v.till("#/elev/by");
  await v.lugn();
  arPa("#/elev/by");
});

test("kameran som blev omkörd säger inte till om fel plats", async () => {
  const fall = [
    ["#/elev/rum", "#/elev/hus", "#/elev/skolan"],
    ["#/elev/gard", "#/elev/hus", "#/elev/skolan"],
    ["#/elev/by", "#/elev/skolan", "#/elev/grannhus?id=dani&klass=4b"],
    ["#/elev/kompis?id=bilal", "#/elev/by", "#/elev/rum"],
  ];
  for (const [start, via, sist] of fall) {
    await v.starta(start);
    v.till(via);
    await v.vanta(100);
    v.till(sist);
    await v.lugn();
    arPa(sist, `${start} → ${via} → ${sist}`);
  }
  assert.equal(v.gardKnapp, "hus", "gårdens knappar är borta");
});

test("sidan laddar första gången: den adress som gäller nu visas", async () => {
  const slapp = v.haller("elev");
  v.oppna("#/elev/rum");
  await v.vanta(100);
  const slappBy = v.haller("by");
  v.till("#/elev/by");
  await v.vanta(100);
  v.till("#/elev/gard");
  await v.vanta(100);
  slapp();
  await v.lugn();
  slappBy();
  await v.lugn();
  arPa("#/elev/gard");

  const slappIgen = v.haller("by");
  v.oppna("#/elev/by");
  await v.vanta(100);
  v.till("#/elev/shop");
  await v.vanta(100);
  slappIgen();
  await v.lugn();
  assert.deepEqual(v.lage(), { adress: "#/elev/shop", niva: null, titel: null, rum: 0, lager: [] }, "husvärlden ritas inte över en annan sida");
});

// --- Vanliga resor ------------------------------------------------------------
for (const lugnt of [false, true]) {
  test(`vanliga resor${lugnt ? " med lugna rörelser" : ""}`, async () => {
    v.lugnt = lugnt;
    const resor = [
      ["#/elev/rum", "#/elev/gard", "#/elev/laggard", "#/elev/gard", "#/elev/hus", "#/elev/rum"],
      ["#/elev/hus", "#/elev/by", "#/elev/kompis?id=bilal", "#/elev/by", "#/elev/hus"],
      ["#/elev/skolan", "#/elev/grannby?id=4b", "#/elev/grannhus?id=dani&klass=4b", "#/elev/grannby?id=4b", "#/elev/skolan", "#/elev/by"],
      ["#/elev/kompis?id=cleo", "#/elev/by"],
      ["#/elev/grannhus?id=dani&klass=4b", "#/elev/grannby?id=4b", "#/elev/skolan"],
    ];
    for (const resa of resor) {
      await v.starta(resa[0]);
      arPa(resa[0]);
      for (const hash of resa.slice(1)) {
        v.till(hash);
        await v.lugn();
        arPa(hash, resa.join(" → "));
      }
    }
  });
}

test("bakåtknappen går samma väg tillbaka", async () => {
  const vag = ["#/elev/hus", "#/elev/by", "#/elev/kompis?id=bilal", "#/elev/by", "#/elev/skolan", "#/elev/grannby?id=4b"];
  await v.starta(vag[0]);
  for (const hash of vag.slice(1)) {
    v.till(hash);
    await v.lugn();
  }
  for (const hash of vag.slice(0, -1).reverse()) {
    v.bakat();
    await v.lugn();
    arPa(hash, "bakåt");
  }
});

test("ut-knappen: laggården → gården → huset, och rummet → huset", async () => {
  await v.starta("#/elev/laggard");
  for (const hash of ["#/elev/gard", "#/elev/hus"]) {
    v.klick("ut-btn");
    await v.lugn();
    arPa(hash);
  }
  v.till("#/elev/rum");
  await v.lugn();
  v.klick("ut-btn");
  await v.lugn();
  arPa("#/elev/hus");
});

// --- Slumpade resor -------------------------------------------------------------
test("100 slumpade resor med slumpade väntningar slutar där adressen säger", async () => {
  let fro = 1025;
  const slump = (n) => { fro = (fro * 1103515245 + 12345) % 2147483648; return Math.floor((fro / 2147483648) * n); };
  const alla = Object.keys(PLATS), laddningar = ["getFarm", "by", "grannby", "elev"];
  for (let i = 0; i < 100; i++) {
    v.lugnt = i % 5 === 0;
    const vag = [alla[slump(alla.length)]];
    if (i % 3) await v.starta(vag[0]);
    else v.oppna(vag[0]);
    const vantar = [];
    for (let n = 2 + slump(4); n > 0; n--) {
      if (!slump(3)) vantar.push(v.haller(laddningar[slump(laddningar.length)]));
      const ms = [0, 1, 20, 40, 300, 880, 920, 1900][slump(8)];
      if (slump(5) || !vantar.length) {
        vag.push(alla[slump(alla.length)]);
        v.till(vag.at(-1));
      } else vantar.splice(slump(vantar.length), 1)[0]();
      vag.push(`${ms} ms`);
      await v.vanta(ms);
    }
    vantar.forEach((slapp) => slapp());
    await v.lugn();
    arPa(v.lage().adress, `resa ${i}: ${vag.join(" → ")}`);
  }
});
