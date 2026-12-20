// ============================================================================
// Fråga klassen (#932, spec §6.2): elevsidans val utan DOM
// (src/fraga/elev/fkv-logik.js) – vilken vy, startsvaret, "Fråga 2 av 3" och
// det stängda läget (resultat bara med visaForElever, aldrig namn).
// Ren Node: node --test test/fraga-elev.test.js
// ============================================================================

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  SIDA, TEXT, antalFragorText, antalSvaradeText, fragaAv, sidaFor, stangdLage, startSvar, valjVy,
} from "../src/fraga/elev/fkv-logik.js";
import { sammanstallFragestund } from "../src/fraga/fraga-modell.js";

const FRAGOR = [
  { id: "f1", typ: "rosta", text: "Vad ska vi göra?", alternativ: [{ text: "Film" }, { text: "Lek" }], flera: false },
  { id: "f2", typ: "onska", text: "Önska något" },
  { id: "f3", typ: "skala", text: "Hur var det?", stil: "stjarnor" },
];
const fs = (id, over = {}) => ({ id, classId: "4a", titel: id, fragor: FRAGOR, status: "oppen", ...over });

describe("valjVy", () => {
  it("en öppen → svara direkt; flera → lista; ingen → ingen", () => {
    assert.deepEqual(valjVy([fs("a")], ""), { vy: "svara", fs: fs("a") });
    assert.deepEqual(valjVy([fs("a"), fs("b")], ""), { vy: "lista" });
    assert.deepEqual(valjVy([], ""), { vy: "ingen" });
    assert.deepEqual(valjVy(undefined, ""), { vy: "ingen" });
  });
  it("?id= bland de öppna → den; annars stängd (sidan läser frågestunden)", () => {
    assert.equal(valjVy([fs("a"), fs("b")], "b").fs.id, "b");
    assert.deepEqual(valjVy([fs("a")], "x"), { vy: "stangd", id: "x" });
    assert.deepEqual(valjVy([], "x"), { vy: "stangd", id: "x" });
  });
});

describe("startSvar", () => {
  it("tomt per fråga utan sparat svar", () => {
    assert.deepEqual(startSvar(fs("a"), null), { f1: [], f2: [], f3: null });
  });
  it("det sparade ovanpå, rensat mot frågorna (okända nycklar och trasiga värden bort)", () => {
    const sparat = { svar: { f1: [1, 7], f2: ["  Film! ", "film", "Bad"], f3: 9, f9: [0] } };
    assert.deepEqual(startSvar(fs("a"), sparat), { f1: [1], f2: ["Film!", "Bad"], f3: null });
  });
});

describe("texterna", () => {
  it("Fråga 2 av 3, men inget för en ensam fråga", () => {
    assert.equal(fragaAv(1, 3), "Fråga 2 av 3");
    assert.equal(fragaAv(0, 1), "");
  });
  it("antal frågor/elever och adressen", () => {
    assert.equal(antalFragorText(1), "1 fråga");
    assert.equal(antalFragorText(3), "3 frågor");
    assert.equal(antalSvaradeText(1), "1 elev svarade.");
    assert.equal(antalSvaradeText(14), "14 elever svarade.");
    assert.equal(SIDA, "#/elev/fraga");
    assert.equal(sidaFor("a b"), "#/elev/fraga?id=a%20b");
    assert.equal(TEXT.stangd, "Frågan är stängd.");
    assert.equal(TEXT.tack, "Tack! Du kan ändra dig så länge frågan är öppen.");
  });
});

describe("stängd frågestund", () => {
  const resultat = sammanstallFragestund(FRAGOR, [{ svar: { f1: [0] } }, { svar: { f1: [0], f3: 4 } }]);
  it("visaForElever av → bara beskedet, även om ett gammalt resultat ligger kvar", () => {
    assert.equal(stangdLage(fs("a", { status: "stangd" })), "bara-stangd");
    assert.equal(stangdLage(fs("a", { status: "stangd", visaForElever: false, resultat })), "bara-stangd");
  });
  it("visaForElever på → resultatet, eller vänta tills läraren skrivit det", () => {
    assert.equal(stangdLage(fs("a", { status: "stangd", visaForElever: true, resultat })), "resultat");
    assert.equal(stangdLage(fs("a", { status: "stangd", visaForElever: true })), "vantar");
  });
  it("resultatet eleven ser har inga uid eller namn", () => {
    assert.equal(resultat.antalSvar, 2);
    assert.doesNotMatch(JSON.stringify(resultat), /uid|namn|elev/i);
  });
});

describe("sidan (källkoll)", () => {
  const sida = readFileSync(new URL("../src/fraga/elev/page-elev-fraga.js", import.meta.url), "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, ""); // utan kommentarer
  it("läser inte kamraters svar och ger inga Pluggmynt", () => {
    assert.doesNotMatch(sida, /hamtaSvar\b|lyssnaSvar\b/, "bara elevens eget svar (hamtaMittSvar)");
    assert.doesNotMatch(sida, /coins|mynt/i);
  });
  it("sparar via autosparare (högst en skrivning per ~600 ms)", () => {
    assert.match(sida, /autosparare\(/);
    assert.doesNotMatch(sida, /vantan:/, "standardväntan 600 ms");
  });
});
