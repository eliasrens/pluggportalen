// ============================================================================
// Läxor B (#938, spec §6): lärarformulärets rena logik –
//   • datum och snabbval (Till imorgon / Till fredag / Om en vecka, synlig från)
//   • mallen Läsläxa, redigera, kopiera till annan klass
//   • en läxa per klass med filen i varje klass egen mapp (docs/LAXOR.md beslut 2)
//   • filvalet (typ ur innehållet, 15 MB), bilagornas ordning och id
//   • Spara: uppladdning med förlopp FÖRE läxan, städning när något går fel
//   • listans veckor
//   • de rena filerna importerar inget utanför src/laxor/
// Ren Node (lokal tid): node --test test/laxor-larare.test.js
// ============================================================================

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  KLAR_SNABBVAL, LASLAXA_TEXT, datumStrang, delaVeckor, flytta, formatera, gamlaFiler, klarSnabbvalFor, klarTillMs,
  larareStatus, lasLaxaMall, nastaBilagaId, nastaSkoldag, nyBilaga, nyttUtkast, snyggaUrl, synligFranMs, synligText,
  tidStrang, tolkaDatum, tolkaTid, utkastBild, utkastFranLaxa, utkastKopia, valideraUtkast, veckoIntervall, veckoRelativ,
} from "../src/laxor/larare/laxl-ops.js";
import { kontrolleraFil, medValdFil, mimeFranNamn, nyttFilId, sniffaMime, storlekText } from "../src/laxor/larare/laxl-fil-ops.js";
import { sparaUtkast } from "../src/laxor/larare/laxl-spara.js";
import { perVecka } from "../src/laxor/veckans-laxor.js";

const dag = (y, m, d, h = 12, min = 0) => new Date(y, m - 1, d, h, min).getTime();
// Måndag 21/12 2026 kl. 12 (vecka 52).
const MAN = dag(2026, 12, 21);
const bytes = (s) => Uint8Array.from(s, (c) => c.charCodeAt(0));
const MB = 1024 * 1024;

/** Ett utkast som går att spara: PDF (vald fil) + text. */
function fullt(over = {}) {
  const u = lasLaxaMall({ nu: MAN, klasser: ["4a"] });
  u.bilagor[0] = medValdFil(u.bilagor[0], { name: "sidor 12-14.pdf", size: 2 * MB }, "application/pdf", () => 0.5);
  return { ...u, ...over };
}

describe("datum och snabbval (§6.3 punkt 4–5)", () => {
  it("datumStrang/tolkaDatum/tidStrang/tolkaTid", () => {
    assert.equal(datumStrang(dag(2027, 1, 5)), "2027-01-05");
    assert.equal(tolkaDatum("2027-01-05"), new Date(2027, 0, 5).getTime());
    assert.equal(tolkaDatum("2027-02-30"), null, "finns inte");
    assert.equal(tolkaDatum("5/1"), null);
    assert.equal(tidStrang(dag(2026, 12, 21, 8, 5)), "08:05");
    assert.equal(tolkaTid("8:30"), 510);
    assert.equal(tolkaTid("24:00"), null);
  });
  it("snabbvalen ger dagens slut, och det valda datumet känns igen", () => {
    assert.deepEqual(KLAR_SNABBVAL.map((s) => datumStrang(s.ms(MAN))), ["2026-12-22", "2026-12-25", "2026-12-28"]);
    for (const s of KLAR_SNABBVAL) assert.equal(new Date(s.ms(MAN)).getHours(), 23);
    assert.equal(klarSnabbvalFor("2026-12-25", MAN), "fredag");
    assert.equal(klarSnabbvalFor("2026-12-22", MAN), "imorgon");
    assert.equal(klarSnabbvalFor("2026-12-30", MAN), "eget");
    assert.equal(klarTillMs("2026-12-25"), new Date(2026, 11, 25, 23, 59, 59, 999).getTime());
    assert.equal(klarTillMs(""), null);
  });
  it("Till fredag på en fredag = veckan efter, och över årsskiftet", () => {
    assert.equal(klarSnabbvalFor("2027-01-01", dag(2026, 12, 25)), "fredag");
    assert.equal(klarSnabbvalFor("2027-01-01", dag(2026, 12, 29)), "fredag");
  });
  it("synligt från: nu, senare (datum + klockslag), redigering behåller tiden", () => {
    assert.equal(synligFranMs({ synligVal: "nu" }, MAN), MAN);
    assert.equal(synligFranMs({ synligVal: "senare", synligDatum: "2026-12-28", synligTid: "08:00" }, MAN), dag(2026, 12, 28, 8));
    assert.equal(synligFranMs({ synligVal: "senare", synligDatum: "", synligTid: "08:00" }, MAN), null);
    assert.equal(synligFranMs({ synligVal: "nu", synligOrig: MAN - 1000 }, MAN), MAN - 1000);
    assert.equal(synligFranMs({ synligVal: "nu", synligOrig: MAN + 1000 }, MAN), MAN, "en schemalagd läxa som ändras till Nu syns nu");
  });
  it("nästa skoldag hoppar över helgen", () => {
    assert.equal(datumStrang(nastaSkoldag(dag(2026, 12, 25))), "2026-12-28");
    assert.equal(datumStrang(nastaSkoldag(MAN)), "2026-12-22");
  });
});

describe("mallen Läsläxa och utkasten", () => {
  it("Läsläxa = PDF + texten, Svenska, nästa fredag (§6.3)", () => {
    const u = lasLaxaMall({ nu: MAN, klasser: ["4a"] });
    assert.equal(u.amne, "Svenska");
    assert.equal(u.titel, "Läsläxa v. 52");
    assert.deepEqual(u.bilagor.map((b) => b.typ), ["pdf", "text"]);
    assert.equal(u.bilagor[1].text, LASLAXA_TEXT);
    assert.equal(u.klarDatum, "2026-12-25");
    assert.equal(u.myntPa, true);
    assert.deepEqual(u.klasser, ["4a"]);
  });
  it("ett nytt utkast: Till fredag, synlig nu, mynt på", () => {
    const u = nyttUtkast({ nu: MAN });
    assert.deepEqual([u.klarDatum, u.synligVal, u.myntPa, u.bilagor.length], ["2026-12-25", "nu", true, 0]);
  });
  const sparad = {
    id: "L1", classId: "4a", titel: "Glosor v. 52", amne: "Engelska", beskrivning: "",
    bilagor: [{ id: "b1", typ: "pdf", filId: "fabc", filnamn: "a.pdf", storlek: 10, mime: "application/pdf", sokvag: "laxor/4a/L1/fabc.pdf" }],
    klarTill: { toMillis: () => dag(2026, 12, 25, 23, 59) }, synligFran: { seconds: (MAN - 3600e3) / 1000 }, myntPa: false, arkiverad: false,
  };
  it("redigera: klassen och den sparade synlig-tiden följer med", () => {
    const u = utkastFranLaxa(sparad, MAN);
    assert.deepEqual(u.klasser, ["4a"]);
    assert.equal(u.synligVal, "nu");
    assert.equal(u.synligOrig, MAN - 3600e3);
    assert.equal(u.klarDatum, "2026-12-25");
    assert.equal(u.myntPa, false);
    u.bilagor[0].filnamn = "ändrad";
    assert.equal(sparad.bilagor[0].filnamn, "a.pdf", "bilagorna kopieras");
  });
  it("redigera en schemalagd läxa: Senare med datum och klockslag", () => {
    const u = utkastFranLaxa({ ...sparad, synligFran: dag(2026, 12, 28, 8) }, MAN);
    assert.deepEqual([u.synligVal, u.synligDatum, u.synligTid], ["senare", "2026-12-28", "08:00"]);
  });
  it("kopiera: inga klasser, synlig nu, passerat slutdatum → Till fredag", () => {
    const u = utkastKopia({ ...sparad, klarTill: dag(2026, 12, 18, 23) }, MAN);
    assert.deepEqual(u.klasser, []);
    assert.equal(u.synligVal, "nu");
    assert.equal(u.klarDatum, "2026-12-25");
    assert.equal(u.bilagor[0].sokvag, "laxor/4a/L1/fabc.pdf", "pekar på originalets fil – Spara kopierar den");
  });
  it("utkastBild jämför en vald fil med namn och storlek", () => {
    const a = fullt();
    const kopia = { ...a, bilagor: a.bilagor.map((b) => (b._fil ? { ...b, _fil: { name: b._fil.name, size: b._fil.size } } : b)) };
    assert.equal(utkastBild(a), utkastBild(kopia), "samma namn och storlek = samma fil");
    assert.notEqual(utkastBild(a), utkastBild({ ...a, titel: "x" }));
  });
});

describe("bilagorna", () => {
  it("id b1, b2 … (första lediga), standardfält per typ", () => {
    assert.equal(nastaBilagaId([]), "b1");
    assert.equal(nastaBilagaId([{ id: "b1" }, { id: "b3" }]), "b2");
    assert.deepEqual(nyBilaga("lank", [{ id: "b1" }]), { id: "b2", typ: "lank", url: "", rubrik: "" });
    assert.deepEqual(nyBilaga("plugga", []), { id: "b1", typ: "plugga", subjectId: "", areaId: "", mode: null });
  });
  it("flytta i ordningen", () => {
    assert.deepEqual(flytta(["a", "b", "c"], 0, 2), ["b", "c", "a"]);
    assert.deepEqual(flytta(["a", "b", "c"], 2, 0), ["c", "a", "b"]);
    assert.deepEqual(flytta(["a", "b", "c"], 1, 9), ["a", "c", "b"]);
    assert.deepEqual(flytta(["a", "b"], 5, 0), ["a", "b"]);
  });
  it("länkens adress får https:// när protokollet saknas", () => {
    assert.equal(snyggaUrl("www.sli.se/barn"), "https://www.sli.se/barn");
    assert.equal(snyggaUrl(" https://x.se "), "https://x.se");
    assert.equal(snyggaUrl("http://x.se"), "http://x.se", "http lämnas – valideringen säger till");
    assert.equal(snyggaUrl("javascript:alert(1)"), "javascript:alert(1)");
    assert.equal(snyggaUrl("hej"), "hej");
  });
  it("textens fetstil och punktlista", () => {
    assert.deepEqual(formatera("Läs sidorna", 4, 11, "fet"), { varde: "Läs **sidorna**", start: 6, slut: 13 });
    assert.equal(formatera("", 0, 0, "fet").varde, "**fetstil**");
    assert.equal(formatera("a\nb\nc", 0, 3, "lista").varde, "- a\n- b\nc");
    assert.equal(formatera("- a", 0, 0, "lista").varde, "- a", "redan en lista");
  });
});

describe("filvalet (§2: PDF, JPG, PNG, max 15 MB)", () => {
  it("typen ur innehållet", () => {
    assert.equal(sniffaMime(bytes("%PDF-1.7\n....")), "application/pdf");
    assert.equal(sniffaMime(Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10])), "image/png");
    assert.equal(sniffaMime(Uint8Array.from([0xff, 0xd8, 0xff, 0xe0])), "image/jpeg");
    assert.equal(sniffaMime(bytes("RIFF\0\0\0\0WEBP")), "image/webp");
    assert.equal(sniffaMime(bytes("MZ\x90\0\x03\0\0\0")), null, ".exe");
    assert.equal(mimeFranNamn("Läsläxa.PDF"), "application/pdf");
    assert.equal(mimeFranNamn("bild.jpeg"), "image/jpeg");
    assert.equal(mimeFranNamn("virus.exe"), null);
  });
  it("en .exe som heter .pdf nekas, för stor/tom nekas, innehållet går före namnet", () => {
    assert.match(kontrolleraFil({ name: "läxa.pdf", type: "application/pdf", size: 100 }, null).fel, /ingen PDF eller bild/);
    assert.match(kontrolleraFil({ name: "a.pdf", type: "application/pdf", size: 15 * MB }, "application/pdf").fel, /för stor \(15,0 MB\)/);
    assert.equal(kontrolleraFil({ name: "a.pdf", type: "", size: 15 * MB - 1 }, "application/pdf").ok, true);
    assert.match(kontrolleraFil({ name: "a.pdf", type: "", size: 0 }, "application/pdf").fel, /tom/);
    assert.deepEqual(kontrolleraFil({ name: "foto.jpg", type: "image/jpeg", size: 9 }, "image/png"), { ok: true, fel: null, mime: "image/png" });
    assert.equal(kontrolleraFil({ name: "a.docx", type: "application/msword", size: 9 }, undefined).ok, false);
    assert.equal(kontrolleraFil({ name: "a.png", type: "", size: 9 }, undefined).mime, "image/png", "går inte att läsa → namnet");
  });
  it("storlekText och filens id", () => {
    assert.equal(storlekText(2.34 * MB), "2,3 MB");
    assert.equal(storlekText(340 * 1024), "340 kB");
    assert.match(nyttFilId(), /^f[a-z0-9]{10}$/);
  });
  it("en vald fil får nytt filId och tappar den gamla sökvägen", () => {
    const b = medValdFil({ id: "b1", typ: "pdf", filId: "fold", sokvag: "laxor/4a/L1/fold.pdf" }, { name: "ny.png", size: 5 }, "image/png");
    assert.equal(b.sokvag, undefined);
    assert.notEqual(b.filId, "fold");
    assert.deepEqual([b.filnamn, b.storlek, b.mime, b._fil.name], ["ny.png", 5, "image/png", "ny.png"]);
  });
});

describe("valideraUtkast: en läxa per klass (§6.3 punkt 1)", () => {
  const ids = { "4a": "LA", "4b": "LB" };
  const laxaIdFor = (k) => ids[k];
  it("tre fel som läraren förstår innan något laddas upp", () => {
    const r = valideraUtkast(lasLaxaMall({ nu: MAN }), { nu: MAN, laxaIdFor });
    assert.equal(r.ok, false);
    assert.deepEqual(r.errors, ["Välj minst en klass.", "Bilaga 1 (PDF / bild): välj en fil."]);
  });
  it("flera klasser: filen i varje klass egen mapp, en uppladdning per klass", () => {
    const r = valideraUtkast(fullt({ klasser: ["4a", "4b"] }), { nu: MAN, laxaIdFor });
    assert.equal(r.ok, true, r.errors.join());
    assert.deepEqual(r.planer.map((p) => [p.classId, p.laxaId]), [["4a", "LA"], ["4b", "LB"]]);
    const fil = (p) => p.value.bilagor[0];
    assert.match(fil(r.planer[0]).sokvag, /^laxor\/4a\/LA\/f[a-z0-9]{10}\.pdf$/);
    assert.equal(fil(r.planer[1]).sokvag, fil(r.planer[0]).sokvag.replace("4a/LA", "4b/LB"));
    assert.equal(fil(r.planer[0])._fil, undefined, "filen själv sparas aldrig i läxan");
    assert.deepEqual(r.planer.map((p) => p.uppladdningar.length), [1, 1]);
    assert.equal(r.planer[0].uppladdningar[0].kalla.fil.name, "sidor 12-14.pdf");
    assert.equal(r.planer[0].value.klarTill.getTime(), klarTillMs("2026-12-25"));
    assert.equal(r.planer[0].value.synligFran.getTime(), MAN);
    assert.equal(r.planer[0].value.amne, "Svenska");
  });
  it("redigering utan ny fil: ingen uppladdning; kopia: filen kopieras från originalet", () => {
    const pdf = { id: "b1", typ: "pdf", filId: "fabc", filnamn: "a.pdf", storlek: 10, mime: "application/pdf", sokvag: "laxor/4a/LA/fabc.pdf" };
    const u = { ...nyttUtkast({ nu: MAN, klasser: ["4a"] }), titel: "T", bilagor: [pdf] };
    assert.deepEqual(valideraUtkast(u, { nu: MAN, laxaIdFor }).planer[0].uppladdningar, []);
    const k = valideraUtkast({ ...u, klasser: ["4b"] }, { nu: MAN, laxaIdFor }).planer[0];
    assert.deepEqual(k.uppladdningar.map((x) => [x.sokvag, x.kalla.sokvag]), [["laxor/4b/LB/fabc.pdf", "laxor/4a/LA/fabc.pdf"]]);
  });
  it("valideringens fel (länk, schemaläggning) visas utan 'Läxan:'", () => {
    const u = { ...fullt(), bilagor: [{ id: "b1", typ: "lank", url: "http://x.se", rubrik: "" }] };
    assert.deepEqual(valideraUtkast(u, { nu: MAN, laxaIdFor }).errors, ["Bilaga 1 (Länk): adressen måste börja med https://."]);
    const sen = { ...u, bilagor: [{ id: "b1", typ: "text", text: "x" }], synligVal: "senare", synligDatum: "2027-01-10", synligTid: "08:00" };
    assert.deepEqual(valideraUtkast(sen, { nu: MAN, laxaIdFor }).errors, ["Läxan måste synas innan slutdatumet."]);
    assert.deepEqual(valideraUtkast({ ...sen, synligDatum: "" }, { nu: MAN, laxaIdFor }).errors, ["Välj datum och klockslag för när läxan ska synas."]);
    assert.deepEqual(valideraUtkast({ ...sen, synligVal: "nu", titel: " " }, { nu: MAN, laxaIdFor }).errors, ["Titeln saknas."]);
  });
  it("gamlaFiler: bara filer som inte används längre", () => {
    const original = { bilagor: [{ typ: "pdf", sokvag: "laxor/4a/L/f1.pdf" }, { typ: "pdf", sokvag: "laxor/4a/L/f2.pdf" }, { typ: "text" }] };
    const planer = [{ value: { bilagor: [{ typ: "pdf", sokvag: "laxor/4a/L/f2.pdf" }] } }];
    assert.deepEqual(gamlaFiler(original, planer), ["laxor/4a/L/f1.pdf"]);
    assert.deepEqual(gamlaFiler(null, planer), []);
  });
});

/** Fejkade Firebase-beroenden som loggar vad som händer, i ordning. */
function fejk({ uppFel = null, sparaFel = null, hamtaFel = false } = {}) {
  const logg = [];
  let n = 0;
  return {
    logg,
    deps: {
      nyttLaxaId: () => `L${++n}`,
      laddaUpp: async (blob, sokvag, { mime, onProgress, signal }) => {
        if (signal?.aborted) throw Object.assign(new Error("avbröts"), { code: "storage/canceled" });
        onProgress(0.5);
        if (uppFel && sokvag.includes(uppFel)) throw Object.assign(new Error("nej"), { code: "storage/unauthorized" });
        onProgress(1);
        logg.push(["upp", sokvag, mime, blob.name || blob.typ]);
      },
      hamtaBlob: async (sokvag) => {
        if (hamtaFel) throw new Error("CORS");
        logg.push(["hamta", sokvag]);
        return { typ: "blob", name: "kopia" };
      },
      sparaLaxa: async (id, classId, value, original) => {
        if (sparaFel === classId) throw Object.assign(new Error("nekad"), { code: "permission-denied" });
        logg.push(["spara", id, classId, value.bilagor.map((b) => b.sokvag || b.typ).join(","), original?.id ?? null]);
      },
      raderaFil: async (s) => logg.push(["radera", s]),
    },
  };
}

describe("sparaUtkast (§6.3 punkt 6: läxan sparas först när filen är uppladdad)", () => {
  it("två klasser: filen laddas upp till båda mapparna, sedan sparas läxorna; förloppet går 0 → 1", async () => {
    const f = fejk();
    const steg = [];
    const r = await sparaUtkast(fullt({ klasser: ["4a", "4b"] }), { nu: MAN, onProgress: (a) => steg.push(a), deps: f.deps });
    assert.equal(r.ok, true);
    assert.deepEqual(r.ids, ["L1", "L2"]);
    assert.deepEqual(f.logg.map((x) => x[0]), ["upp", "upp", "spara", "spara"]);
    assert.match(f.logg[0][1], /^laxor\/4a\/L1\//);
    assert.match(f.logg[1][1], /^laxor\/4b\/L2\//);
    assert.equal(f.logg[0][2], "application/pdf");
    assert.deepEqual([steg[0], steg.at(-1)], [0, 1]);
    assert.ok(steg.includes(0.25) && steg.includes(0.75), "gemensamt förlopp över båda uppladdningarna");
    assert.ok(steg.every((a, i) => i === 0 || a >= steg[i - 1]), "förloppet går aldrig bakåt");
  });
  it("fel i formuläret: inget laddas upp och inget sparas", async () => {
    const f = fejk();
    const r = await sparaUtkast(fullt({ titel: "" }), { nu: MAN, deps: f.deps });
    assert.equal(r.ok, false);
    assert.deepEqual(r.errors, ["Titeln saknas."]);
    assert.deepEqual(f.logg, []);
  });
  it("uppladdningen nekas: filerna som hann upp raderas, ingen läxa sparas", async () => {
    const f = fejk({ uppFel: "4b" });
    await assert.rejects(sparaUtkast(fullt({ klasser: ["4a", "4b"] }), { nu: MAN, deps: f.deps }), { code: "storage/unauthorized" });
    assert.deepEqual(f.logg.map((x) => x[0]), ["upp", "radera"]);
    assert.equal(f.logg[1][1], f.logg[0][1]);
  });
  it("läxan nekas för en klass: den klassens fil städas, den sparade finns kvar", async () => {
    const f = fejk({ sparaFel: "4b" });
    const err = await sparaUtkast(fullt({ klasser: ["4a", "4b"] }), { nu: MAN, deps: f.deps }).catch((e) => e);
    assert.equal(err.code, "permission-denied");
    assert.deepEqual(err.sparade, ["L1"]);
    const raderade = f.logg.filter((x) => x[0] === "radera").map((x) => x[1]);
    assert.equal(raderade.length, 1);
    assert.match(raderade[0], /^laxor\/4b\/L2\//);
  });
  it("Avbryt (AbortSignal) stoppar uppladdningen", async () => {
    const f = fejk();
    const ac = new AbortController();
    ac.abort();
    await assert.rejects(sparaUtkast(fullt(), { nu: MAN, signal: ac.signal, deps: f.deps }), { code: "storage/canceled" });
    assert.deepEqual(f.logg, []);
  });
  it("kopia till två klasser: originalets fil hämtas EN gång och laddas upp till båda", async () => {
    const f = fejk();
    const original = { id: "L0", classId: "4a", titel: "Läsläxa", bilagor: [{ id: "b1", typ: "pdf", filId: "fabc", filnamn: "a.pdf", storlek: 10, mime: "application/pdf", sokvag: "laxor/4a/L0/fabc.pdf" }], klarTill: dag(2026, 12, 25, 23), synligFran: MAN - 1, myntPa: true };
    const u = { ...utkastKopia(original, MAN), klasser: ["4b", "4c"] };
    const r = await sparaUtkast(u, { nu: MAN, deps: f.deps });
    assert.equal(r.ok, true);
    assert.deepEqual(f.logg.filter((x) => x[0] === "hamta"), [["hamta", "laxor/4a/L0/fabc.pdf"]]);
    assert.deepEqual(f.logg.filter((x) => x[0] === "upp").map((x) => x[1]), ["laxor/4b/L1/fabc.pdf", "laxor/4c/L2/fabc.pdf"]);
    assert.equal(f.logg.some((x) => x[0] === "radera"), false, "originalets fil rörs aldrig");
  });
  it("kopian går inte att hämta (t.ex. CORS): vänligt fel med bilagans id", async () => {
    const f = fejk({ hamtaFel: true });
    const original = { id: "L0", classId: "4a", titel: "T", bilagor: [{ id: "b7", typ: "pdf", filId: "fabc", filnamn: "a.pdf", storlek: 10, mime: "application/pdf", sokvag: "laxor/4a/L0/fabc.pdf" }], klarTill: dag(2026, 12, 25, 23), synligFran: MAN - 1 };
    const err = await sparaUtkast({ ...utkastKopia(original, MAN), klasser: ["4b"] }, { nu: MAN, deps: f.deps }).catch((e) => e);
    assert.equal(err.kopiering, "b7");
    assert.match(err.message, /”a\.pdf” gick inte att kopiera\. Välj filen igen\./);
  });
  it("redigering med ny fil: samma läxa, ny fil upp, den gamla raderas EFTER sparningen", async () => {
    const f = fejk();
    const original = { id: "L9", classId: "4a", createdBy: "t1", arkiverad: false, bilagor: [{ id: "b1", typ: "pdf", filId: "fold", filnamn: "a.pdf", storlek: 10, mime: "application/pdf", sokvag: "laxor/4a/L9/fold.pdf" }], titel: "T", klarTill: dag(2026, 12, 25, 23), synligFran: MAN - 1 };
    const u = utkastFranLaxa(original, MAN);
    u.bilagor[0] = medValdFil(u.bilagor[0], { name: "ny.pdf", size: 3 }, "application/pdf");
    const r = await sparaUtkast(u, { original, nu: MAN, deps: f.deps });
    assert.deepEqual(r.ids, ["L9"]);
    assert.deepEqual(f.logg.map((x) => x[0]), ["upp", "spara", "radera"]);
    assert.equal(f.logg[1][4], "L9");
    assert.equal(f.logg[2][1], "laxor/4a/L9/fold.pdf");
  });
});

describe("listan (§6.2)", () => {
  const l = (id, klar, extra = {}) => ({ id, titel: id, klarTill: klar, synligFran: MAN - 1, arkiverad: false, ...extra });
  it("status: schemalagd, arkiverad, synlig", () => {
    assert.equal(larareStatus(l("a", MAN, { synligFran: dag(2026, 12, 28, 8) }), MAN), "schemalagd");
    assert.equal(larareStatus(l("a", MAN, { arkiverad: true }), MAN), "arkiverad");
    assert.equal(larareStatus(l("a", MAN), MAN), "synlig");
    assert.equal(synligText(l("a", MAN, { synligFran: dag(2026, 12, 28, 8) })), "Syns från måndag 28/12 kl. 8.00");
  });
  it("veckorna nyast först; äldre än förra veckan hopfällt", () => {
    const laxor = [l("nu", dag(2026, 12, 25)), l("nasta", dag(2027, 1, 1)), l("forra", dag(2026, 12, 18)), l("gammal", dag(2026, 12, 4))];
    const { veckor, aldre } = delaVeckor(perVecka(laxor), MAN);
    assert.deepEqual(veckor.map((v) => v.laxor[0].id), ["nasta", "nu", "forra"]);
    assert.deepEqual(aldre.map((v) => v.laxor[0].id), ["gammal"]);
    assert.deepEqual(veckor.map((v) => veckoRelativ(v.start, MAN)), ["nästa vecka", "den här veckan", "förra veckan"]);
    assert.equal(veckoIntervall(veckor[1].start), "21/12–27/12");
    assert.equal(veckor[0].rubrik, "Vecka 53", "fredag 1/1 2027 hör till vecka 53 2026");
  });
});

describe("modulgränserna (#271, §0)", () => {
  const utanKommentarer = (s) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  it("de rena lärarfilerna importerar bara ur src/laxor/ och rör aldrig DOM/Firebase", () => {
    for (const f of ["laxl-ops.js", "laxl-fil-ops.js", "laxl-spara.js"]) {
      const src = utanKommentarer(readFileSync(new URL(`../src/laxor/larare/${f}`, import.meta.url), "utf8"));
      for (const m of src.matchAll(/from\s+"([^"]+)"/g)) assert.match(m[1], /^\.\.?\/(?!\.\.\/)/, `${f}: ${m[1]}`);
      assert.doesNotMatch(src, /\bdocument\.|\bwindow\.|firebase|gstatic/, f);
    }
  });
  it("Storage-SDK:t laddas bara i src/laxor/laxor-storage.js", () => {
    const data = readFileSync(new URL("../src/laxor/larare/laxl-data.js", import.meta.url), "utf8");
    assert.doesNotMatch(data, /firebase-storage/);
    assert.match(data, /import\("\.\.\/laxor-storage\.js"\)/, "lat – listan laddar inte Storage");
  });
  it("filerna håller 400-radersgränsen", () => {
    for (const f of ["laxl-ops.js", "laxl-fil-ops.js", "laxl-spara.js", "laxl-data.js", "laxl-lista.js", "laxl-form.js", "laxl-form-bilagor.js", "laxl-bilagor.js", "laxl-visa.js", "page-larare-laxor.js"]) {
      assert.ok(readFileSync(new URL(`../src/laxor/larare/${f}`, import.meta.url), "utf8").split("\n").length <= 400, f);
    }
  });
});
