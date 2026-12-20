// ============================================================================
// Fråga klassen D (#933, spec §5.4): CSV-exporten (src/fraga/fraga-csv.js) –
// citering av semikolon/komma/citattecken/radbrytningar, UTF-8 BOM, en rad per
// svar, typernas svarText, och att anonym aldrig ger namn eller uid. Dessutom
// resultatvyns räknare (fkl-logik.js).
// Ren Node: node --test test/fraga-csv.test.js
// ============================================================================

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { csvFalt, csvFilnamn, csvText, resultatCsv } from "../src/fraga/fraga-csv.js";
import { fragetyp } from "../src/fraga/fragetyper.js";
import { harInteSvarat, svaradeUid, svaratText } from "../src/fraga/larare/fkl-logik.js";

const FRAGOR = [
  { id: "f1", typ: "rosta", text: "Vad ska vi göra på fredag?", alternativ: [{ text: "Film", emoji: "🎬" }, { text: "Lek ute, i skogen" }, { text: "Pyssla" }], flera: true },
  { id: "f2", typ: "onska", text: "Vad vill du lära dig?" },
  { id: "f3", typ: "skala", text: "Hur kändes veckan?", stil: "stjarnor" },
];
const SVAR = [
  { id: "uid-cleo", svar: { f1: [2], f2: ["Rymden"], f3: 4 } },
  { id: "uid-alva", svar: { f1: [0, 1], f2: ['Säg "hej"', "film; popcorn"], f3: 5 } },
  { id: "uid-bilal", svar: { f2: ["rad 1\nrad 2"] } },
  { id: "uid-tom", svar: { f1: [], f2: ["  "], f3: null } },
];
const NAMN = { "uid-alva": "Alva", "uid-bilal": "Bilal", "uid-cleo": "Cleo", "uid-tom": "Tom" };

/** Enkel CSV-läsare (semikolon, citerade fält) för att kontrollera rundturen. */
function las(text) {
  assert.equal(text[0], "﻿", "BOM först");
  const rader = [];
  let rad = [], falt = "", i = 1, cit = false;
  for (; i < text.length; i++) {
    const c = text[i];
    if (cit) {
      if (c === '"' && text[i + 1] === '"') { falt += '"'; i++; }
      else if (c === '"') cit = false;
      else falt += c;
    } else if (c === '"') cit = true;
    else if (c === ";") { rad.push(falt); falt = ""; }
    else if (c === "\r" && text[i + 1] === "\n") { rad.push(falt); rader.push(rad); rad = []; falt = ""; i++; }
    else falt += c;
  }
  assert.equal(falt + rad.join(""), "", "filen slutar med CRLF");
  return rader;
}

describe("csvFalt – citering", () => {
  it("vanlig text och tal citeras inte", () => {
    assert.equal(csvFalt("Film"), "Film");
    assert.equal(csvFalt(4), "4");
    assert.equal(csvFalt(""), "");
    assert.equal(csvFalt(null), "");
  });
  it("komma, semikolon, citattecken och radbrytningar citeras; \" dubbleras", () => {
    assert.equal(csvFalt("Lek ute, i skogen"), '"Lek ute, i skogen"');
    assert.equal(csvFalt("film; popcorn"), '"film; popcorn"');
    assert.equal(csvFalt('Säg "hej"'), '"Säg ""hej"""');
    assert.equal(csvFalt("rad 1\nrad 2"), '"rad 1\nrad 2"');
    assert.equal(csvFalt("rad 1\r\nrad 2"), '"rad 1\r\nrad 2"');
    assert.equal(csvFalt(" kant "), '" kant "');
  });
  it("formler oskadliggörs med ' (=, +, -, @)", () => {
    assert.equal(csvFalt("=1+1"), "'=1+1");
    assert.equal(csvFalt("-5"), "'-5");
    assert.equal(csvFalt("@a"), "'@a");
    assert.equal(csvFalt("+46"), "'+46");
  });
  it("csvText: BOM, semikolon, CRLF", () => {
    assert.equal(csvText([["a", "b"], ["c,d", 1]]), '﻿a;b\r\n"c,d";1\r\n');
  });
});

describe("typernas svarText (CSV-cellen)", () => {
  it("rosta: valda alternativ med | ; okända index bort", () => {
    assert.equal(fragetyp("rosta").svarText([0, 1, 9], FRAGOR[0]), "Film | Lek ute, i skogen");
    assert.equal(fragetyp("rosta").svarText([], FRAGOR[0]), "");
  });
  it("onska: önskningarna med |, rensade", () => {
    assert.equal(fragetyp("onska").svarText([" Rymden ", "rymden!", "Djur"]), "Rymden | Djur");
    assert.equal(fragetyp("onska").svarText(undefined), "");
  });
  it("skala: 1–5 som text, annars tomt", () => {
    assert.equal(fragetyp("skala").svarText(4), "4");
    assert.equal(fragetyp("skala").svarText(9), "");
    assert.equal(fragetyp("skala").svarText(null), "");
  });
});

describe("resultatCsv (§5.4: en rad per svar)", () => {
  it("med namn: Namn-kolumn, A–Ö, en kolumn per fråga, bara de som svarat", () => {
    const rader = las(resultatCsv({ fragor: FRAGOR, svarDocs: SVAR, anonym: false, namn: NAMN }));
    assert.deepEqual(rader[0], ["Namn", "1. Vad ska vi göra på fredag?", "2. Vad vill du lära dig?", "3. Hur kändes veckan?"]);
    assert.deepEqual(rader.slice(1), [
      ["Alva", "Film | Lek ute, i skogen", 'Säg "hej" | film; popcorn', "5"],
      ["Bilal", "", "rad 1 rad 2", ""], // rensaSvar slår ihop blanktecken
      ["Cleo", "Pyssla", "Rymden", "4"],
    ]);
  });
  it("en elev som inte finns i namnlistan heter Okänd elev", () => {
    const rader = las(resultatCsv({ fragor: FRAGOR, svarDocs: [{ id: "x", svar: { f3: 2 } }], anonym: false, namn: {} }));
    assert.deepEqual(rader[1], ["Okänd elev", "", "", "2"]);
  });
  it("anonym: inga namn och inga uid någonstans, numrerade rader sorterade på innehållet", () => {
    const text = resultatCsv({ fragor: FRAGOR, svarDocs: SVAR, anonym: true, namn: NAMN });
    for (const n of [...Object.keys(NAMN), ...Object.values(NAMN)]) assert.ok(!text.includes(n), `${n} i anonym CSV`);
    const rader = las(text);
    assert.equal(rader[0][0], "Svar");
    assert.deepEqual(rader.map((r) => r[0]), ["Svar", "1", "2", "3"]);
    // Ordningen följer innehållet, inte svarsdokumentens (uid-)ordning.
    const omvand = las(resultatCsv({ fragor: FRAGOR, svarDocs: [...SVAR].reverse(), anonym: true }));
    assert.deepEqual(omvand, rader);
    assert.deepEqual(rader.slice(1).map((r) => r[1]), ["", "Film | Lek ute, i skogen", "Pyssla"]);
  });
  it("anonym bortser från namn även om de skickas med", () => {
    const text = resultatCsv({ fragor: FRAGOR, svarDocs: SVAR, anonym: true, namn: { "uid-alva": "Alva" } });
    assert.ok(!text.includes("Alva"));
  });
  it("inga svar: bara rubrikraden; trasiga svar räknas inte", () => {
    assert.equal(resultatCsv({ fragor: FRAGOR, svarDocs: [], anonym: true }), "﻿Svar;1. Vad ska vi göra på fredag?;2. Vad vill du lära dig?;3. Hur kändes veckan?\r\n");
    const rader = las(resultatCsv({ fragor: FRAGOR, svarDocs: [{ id: "a", svar: { f1: [7], f3: "5", okand: 1 } }, null], anonym: true }));
    assert.equal(rader.length, 1);
  });
  it("frågetext med semikolon och citattecken citeras i rubriken", () => {
    const fr = [{ id: "f1", typ: "skala", text: 'Hur var "lektionen"; ärligt?', stil: "smileys" }];
    assert.equal(resultatCsv({ fragor: fr, svarDocs: [], anonym: true }), '﻿Svar;"1. Hur var ""lektionen""; ärligt?"\r\n');
  });
});

describe("csvFilnamn", () => {
  it("titel – klass, otillåtna tecken bort", () => {
    assert.equal(csvFilnamn("Fredagsaktivitet", "4A"), "Fredagsaktivitet – 4A.csv");
    assert.equal(csvFilnamn('Vad: "film"/spel?', "4A"), "Vad film spel – 4A.csv");
    assert.equal(csvFilnamn("", ""), "Fråga klassen.csv");
  });
});

describe("resultatvyns räknare (fkl-logik.js)", () => {
  it("svaratText", () => {
    assert.equal(svaratText(14, 22), "14 av 22 har svarat");
    assert.equal(svaratText(3, 0), "3 har svarat");
  });
  it("svaradeUid: bara de med minst ett besvarat svar", () => {
    assert.deepEqual([...svaradeUid(SVAR, FRAGOR)].sort(), ["uid-alva", "uid-bilal", "uid-cleo"]);
    assert.equal(svaradeUid(null, FRAGOR).size, 0);
  });
  it("harInteSvarat: klassens elever utan svar, A–Ö, okänt namn", () => {
    const svarade = svaradeUid(SVAR, FRAGOR);
    assert.deepEqual(harInteSvarat(["uid-tom", "uid-alva", "uid-ny", "uid-ada"], svarade, { ...NAMN, "uid-ada": "Ada" }),
      [{ id: "uid-ada", namn: "Ada" }, { id: "uid-ny", namn: "Okänd elev" }, { id: "uid-tom", namn: "Tom" }]);
  });
});
