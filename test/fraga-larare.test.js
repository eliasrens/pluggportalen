// ============================================================================
// Fråga klassen B (#931, spec §5.1–§5.3): lärarfliken – formulärets tillstånd,
// mallarna, formulär → validateFragestund, listans gruppering, statustexter och
// knappar (src/fraga/larare/fkl-logik.js), samt att fliken är registrerad lat.
// Ren Node: node --test test/fraga-larare.test.js
// ============================================================================

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  ANONYM_TEXT, MALLAR, NY_HASH, antalFragorText, bytTyp, felUtanFalt, formularTillInput, fsTillFormular, grupperaPerKlass,
  knappar, laggTillAlternativ, medMall, nyFraga, nyttFormular, projektorHash, resultatHash, statusText, taBortAlternativ,
} from "../src/fraga/larare/fkl-logik.js";
import { STATUS, kopiaAv, validateFragestund } from "../src/fraga/fraga-modell.js";

const ts = (ms) => ({ toMillis: () => ms });

describe("formuläret (§5.3)", () => {
  it("börjar med EN tom röstfråga, live, anonym på, resultat för eleverna av", () => {
    const f = nyttFormular("4a");
    assert.equal(f.classId, "4a");
    assert.equal(f.fragor.length, 1);
    assert.equal(f.fragor[0].typ, "rosta");
    assert.equal(f.fragor[0].alternativ.length, 2);
    assert.equal(f.visning, "live");
    assert.equal(f.anonym, true);
    assert.equal(f.visaForElever, false);
  });
  it("tomt formulär ger fel vid fälten, inte bara överst", () => {
    const r = validateFragestund(formularTillInput(nyttFormular("")));
    assert.equal(r.ok, false);
    assert.ok(r.fel.classId);
    assert.ok(r.fel["fragor.0.text"]);
    assert.ok(r.fel["fragor.0.alternativ"]);
  });
  it("röstning med 3 alternativ (en tom rad sist hoppas över) går igenom; tom titel = frågans text", () => {
    let fraga = { ...nyFraga("rosta", "Vad ska vi göra?") };
    fraga = laggTillAlternativ(laggTillAlternativ(fraga));
    fraga.alternativ = [{ text: "Film", emoji: "🎬" }, { text: "Spel", emoji: "" }, { text: "Ute", emoji: "" }, { text: "", emoji: "" }];
    const r = validateFragestund(formularTillInput({ ...nyttFormular("4a"), fragor: [fraga] }));
    assert.equal(r.ok, true, JSON.stringify(r.fel));
    assert.equal(r.value.titel, "Vad ska vi göra?");
    assert.deepEqual(r.value.fragor[0].alternativ, [{ text: "Film", emoji: "🎬" }, { text: "Spel" }, { text: "Ute" }]);
    assert.equal(r.value.fragor[0].id, "f1");
  });
  it("felet för en alternativrad pekar på formulärets rad", () => {
    const fraga = { ...nyFraga("rosta", "Q"), alternativ: [{ text: "A", emoji: "" }, { text: "", emoji: "" }, { text: "a", emoji: "" }] };
    const r = validateFragestund(formularTillInput({ ...nyttFormular("4a"), fragor: [fraga] }));
    assert.equal(r.fel["fragor.0.alternativ.2"], "Det här alternativet finns redan.");
  });
  it("bara typens egna fält skickas vidare (byt typ behåller texten)", () => {
    const f = bytTyp({ ...nyFraga("rosta", "Hur var det?"), alternativ: [{ text: "x", emoji: "" }] }, "skala");
    assert.equal(f.text, "Hur var det?");
    const input = formularTillInput({ ...nyttFormular("4a"), fragor: [f] });
    assert.deepEqual(Object.keys(input.fragor[0]).sort(), ["maxEtikett", "minEtikett", "stil", "text", "typ"]);
    assert.equal(validateFragestund(input).ok, true);
  });
  it("alternativ: högst 8, minst 2 rader", () => {
    let f = nyFraga();
    for (let i = 0; i < 10; i++) f = laggTillAlternativ(f);
    assert.equal(f.alternativ.length, 8);
    let g = nyFraga();
    g = taBortAlternativ(g, 0);
    assert.equal(g.alternativ.length, 2);
  });
  it("tre mallar – en per typ – som alla går igenom valideringen och inte delar objekt", () => {
    assert.deepEqual(MALLAR.map((m) => m.namn), ["Vad ska vi göra på fredag?", "Vad vill du lära dig mer om?", "Hur kändes lektionen?"]);
    assert.deepEqual(MALLAR.map((m) => m.typ), ["rosta", "onska", "skala"]);
    for (const m of MALLAR) {
      const f = medMall({ ...nyttFormular("4b"), visning: "tyst" }, m.key);
      assert.equal(f.classId, "4b", "klassen ligger kvar");
      assert.equal(f.visning, "tyst", "visningen ligger kvar");
      assert.equal(f.fragor[0].typ, m.typ);
      assert.equal(validateFragestund(formularTillInput(f)).ok, true, m.key);
      f.fragor[0].text = "ändrad";
      assert.notEqual(medMall(nyttFormular("4b"), m.key).fragor[0].text, "ändrad");
    }
  });
  it("redigera: sparad frågestund → formulär → samma värden igen", () => {
    const input = formularTillInput(medMall(nyttFormular("4a"), "fredag"));
    const sparad = { ...validateFragestund({ ...input, titel: "Fredag", visaForElever: true }).value, status: STATUS.FORBEREDD };
    const igen = validateFragestund(formularTillInput(fsTillFormular(sparad)));
    assert.equal(igen.ok, true);
    const { status: _status, ...utanStatus } = sparad;
    assert.deepEqual(igen.value, utanStatus);
  });
  it("redigera: auto-fylld titel (= första frågan) följer med när frågan ändras (#935)", () => {
    const input = formularTillInput(medMall(nyttFormular("4a"), "lara"));
    const sparad = { ...validateFragestund(input).value, status: STATUS.FORBEREDD };
    assert.equal(sparad.titel, sparad.fragor[0].text, "tom titel sparas som första frågans text");
    const form = fsTillFormular(sparad);
    assert.equal(form.titel, "", "auto-titeln blir tom i formuläret");
    form.fragor[0].text = "Ny fråga?";
    assert.equal(validateFragestund(formularTillInput(form)).value.titel, "Ny fråga?");
    const egen = fsTillFormular({ ...sparad, titel: "Egen titel" });
    assert.equal(egen.titel, "Egen titel", "en egen titel ligger kvar");
  });
  it("anonym-texten är ordagrant som i specen §3", () => {
    assert.equal(ANONYM_TEXT, "Anonymt för klassen och på projektorn. Du som lärare kan inte se vem som svarat vad.");
  });
  it("fel utan eget fält samlas (t.ex. för många frågor)", () => {
    assert.deepEqual(felUtanFalt({ fragor: "Högst 10 frågor.", titel: "x" }, new Set(["titel"])), ["Högst 10 frågor."]);
  });
});

describe("listan (§5.2)", () => {
  const klasser = [{ id: "4a", name: "4A" }, { id: "4b", name: "4B" }, { id: "5a", name: "5A" }];
  it("per klass i klassordning, nyast först, tomma klasser och okända klasser bort", () => {
    const g = grupperaPerKlass([
      { id: "1", classId: "4b", skapad: ts(100) },
      { id: "2", classId: "4a", skapad: ts(100) },
      { id: "3", classId: "4b", skapad: ts(300) },
      { id: "4", classId: "9z", skapad: ts(500) },
      { id: "5", classId: "4b", skapad: null },
    ], klasser);
    assert.deepEqual(g.map((x) => x.klass.id), ["4a", "4b"]);
    assert.deepEqual(g[1].lista.map((x) => x.id), ["5", "3", "1"]);
  });
  it("status: Förberedd / Öppen · 14 av 22 har svarat / Stängd", () => {
    assert.equal(statusText({ status: "forberedd" }), "Förberedd");
    assert.equal(statusText({ status: "oppen" }), "Öppen");
    assert.equal(statusText({ status: "oppen" }, { svarat: 14, elever: 22 }), "Öppen · 14 av 22 har svarat");
    assert.equal(statusText({ status: "oppen" }, { svarat: 3, elever: 0 }), "Öppen · 3 har svarat");
    assert.equal(statusText({ status: "stangd" }, { svarat: 14, elever: 22 }), "Stängd");
  });
  it("knappar per status – Kopiera och Radera alltid, resultat/projektor först när den öppnats", () => {
    assert.deepEqual(knappar({ status: "forberedd" }), ["oppna", "redigera", "kopiera", "radera"]);
    assert.deepEqual(knappar({ status: "oppen" }), ["stang", "resultat", "projektor", "kopiera", "radera"]);
    assert.deepEqual(knappar({ status: "stangd" }), ["oppnaIgen", "resultat", "projektor", "kopiera", "radera"]);
  });
  it("länkarna till D/E och formuläret", () => {
    assert.equal(resultatHash("a b"), "#/larare/fraga/resultat?id=a%20b");
    assert.equal(projektorHash("x"), "#/larare/fraga/projektor?id=x");
    assert.equal(NY_HASH, "#/larare/fraga?vy=ny");
    assert.equal(antalFragorText(1), "1 fråga");
    assert.equal(antalFragorText(3), "3 frågor");
  });
  it("kopian (A:s kopiaAv) av en stängd frågestund till en annan klass går igenom valideringen", () => {
    const fs = { ...validateFragestund(formularTillInput(medMall(nyttFormular("4a"), "lektionen"))).value, status: "stangd", resultat: {} };
    const kopia = kopiaAv(fs, "4b");
    assert.equal(kopia.classId, "4b");
    assert.equal(kopia.status, undefined);
    assert.equal(validateFragestund(kopia).ok, true);
  });
});

describe("fliken (§5.1)", () => {
  const shared = readFileSync(new URL("../src/teacher-shared.js", import.meta.url), "utf8");
  it("Fråga klassen i gruppen Undervisning, #/larare/fraga, ikon chat, lat import", () => {
    assert.match(shared, /tab\("fraga", "#\/larare\/fraga", "undervisning", "Fråga klassen", "Fråga klassen", "chat", \(\) => import\("\.\/fraga\/larare\/page-larare-fraga\.js"\), "pageLarareFraga"\)/);
    assert.match(shared, /\n  chat: '/, "linje-ikonen chat finns");
  });
  it("sidmodulen exporterar route-handlern och D/E-routes finns i app.js", async () => {
    const page = readFileSync(new URL("../src/fraga/larare/page-larare-fraga.js", import.meta.url), "utf8");
    assert.match(page, /export async function pageLarareFraga\(ctx\)/);
    const app = readFileSync(new URL("../src/app.js", import.meta.url), "utf8");
    assert.match(app, /"\/larare\/fraga\/resultat": larareSida\(\(\) => import\("\.\/fraga\/larare\/page-larare-fraga\.js"\), "pageFragaResultat"\)/);
    assert.match(app, /"\/larare\/fraga\/projektor": larareSida\(/);
  });
});
