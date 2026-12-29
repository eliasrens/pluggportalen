// ============================================================================
// Läxor (#937, spec docs/UTVECKLINGSUPPDRAG_LAXOR.md §2–§3, §8): bilagetyperna
// och validateLaxa – validering för alla typer, URL-kontrollen (bara https:),
// 1–6 bilagor, id-hanteringen och att gränserna speglas i firestore.rules.
// Ren Node: node --test test/laxor-bilagor.test.js
// ============================================================================

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { BILAGETYPER, TYP_IDS, bilagetyp, bilageIkon, validateBilagor } from "../src/laxor/bilagetyper.js";
import { validateLaxa } from "../src/laxor/laxa-validera.js";
import { GRANS } from "../src/laxor/typer/delat.js";
import { arHttps } from "../src/laxor/typer/lank.js";
import { filSokvag } from "../src/laxor/typer/pdf.js";
import { pluggaAdress } from "../src/laxor/typer/plugga.js";
import { TABELL_SNABBVAL } from "../src/laxor/typer/tabell.js";

const MB = 1024 * 1024;
const PDF = { typ: "pdf", filId: "f1", filnamn: "Läsläxa v3.pdf", storlek: 2 * MB, mime: "application/pdf", sokvag: "laxor/4a/L1/f1.pdf" };
const EXEMPEL = {
  pdf: PDF,
  lank: { typ: "lank", url: "https://sv.wikipedia.org/wiki/Vikingatiden", rubrik: "Om vikingarna" },
  text: { typ: "text", text: "Läs sidorna 12–15 och svara på frågorna." },
  glosor: { typ: "glosor", par: [{ a: "hund", b: "dog" }, { a: "katt", b: "cat" }] },
  tabell: { typ: "tabell", tabeller: [2] },
  plugga: { typ: "plugga", subjectId: "so", areaId: "vikingar" },
};
const fel = (b, ctx) => bilagetyp(b.typ).validera(b, ctx).fel;

describe("registret (§2)", () => {
  it("sex typer i formulärets ordning, var och en med namn, ikon och validera", () => {
    assert.deepEqual(TYP_IDS, ["pdf", "lank", "text", "glosor", "tabell", "plugga"]);
    for (const t of BILAGETYPER) {
      assert.ok(t.namn && t.ikon && t.beskrivning, t.id);
      assert.equal(typeof t.validera, "function", t.id);
    }
    assert.equal(bilagetyp("video"), null);
    assert.equal(bilageIkon({ typ: "pdf" }), "📄");
    assert.equal(bilageIkon({ typ: "okand" }), "📎");
  });
  it("ett giltigt exempel per typ godkänns", () => {
    for (const [id, b] of Object.entries(EXEMPEL)) {
      const r = bilagetyp(id).validera(b);
      assert.deepEqual(r.fel, [], id);
      assert.equal(r.ok, true, id);
    }
  });
});

describe("pdf", () => {
  it("PDF, JPG, PNG och WebP – inget annat", () => {
    for (const mime of ["application/pdf", "image/jpeg", "image/png", "image/webp"]) assert.deepEqual(fel({ ...PDF, mime }), [], mime);
    assert.match(fel({ ...PDF, mime: "application/x-msdownload" }).join(), /PDF eller en bild/);
    assert.match(fel({ ...PDF, mime: "image/gif" }).join(), /PDF eller en bild/);
    assert.equal(bilagetyp("pdf").validera({ ...PDF, mime: "Application/PDF" }).value.mime, "application/pdf");
  });
  it("högst 15 MB (under, som storage.rules)", () => {
    assert.deepEqual(fel({ ...PDF, storlek: 15 * MB - 1 }), []);
    assert.match(fel({ ...PDF, storlek: 15 * MB }).join(), /för stor/);
    assert.match(fel({ ...PDF, storlek: 0 }).join(), /storlek/);
    assert.match(fel({ ...PDF, storlek: "2" }).join(), /storlek/);
  });
  it("filId, filnamn och sökvägen; med ctx måste filen ligga i läxans mapp", () => {
    assert.match(fel({ ...PDF, filId: "a/b" }).join(), /filId/);
    assert.match(fel({ ...PDF, filnamn: " " }).join(), /filnamn/);
    assert.match(fel({ ...PDF, filnamn: "x".repeat(201) }).join(), /för långt/);
    assert.match(fel({ ...PDF, sokvag: "annat/4a/L1/f1.pdf" }).join(), /sokvag/);
    assert.match(fel({ ...PDF, sokvag: "laxor/4a/f1.pdf" }).join(), /sokvag/);
    assert.deepEqual(fel(PDF, { classId: "4a", laxaId: "L1" }), []);
    assert.match(fel(PDF, { classId: "4b", laxaId: "L1" }).join(), /annan läxa eller klass/);
    assert.match(fel(PDF, { classId: "4a", laxaId: "L2" }).join(), /annan läxa eller klass/);
  });
  it("filSokvag ger storage.rules-formen med rätt filändelse", () => {
    assert.equal(filSokvag("4a", "L1", "f1", "application/pdf"), "laxor/4a/L1/f1.pdf");
    assert.equal(filSokvag("4a", "L1", "f2", "image/jpeg"), "laxor/4a/L1/f2.jpg");
    assert.equal(filSokvag("4a", "L1", "f3", "image/png"), "laxor/4a/L1/f3.png");
  });
});

describe("lank: bara https:", () => {
  it("godkända adresser", () => {
    assert.ok(arHttps("https://www.sli.se"));
    assert.ok(arHttps("https://example.com/sida?x=1#y"));
    assert.ok(arHttps("  https://example.com  "), "ytterkanterna trimmas");
  });
  it("allt annat nekas", () => {
    for (const url of [
      "http://example.com", "javascript:alert(1)", "data:text/html,<b>x</b>", "ftp://example.com",
      "example.com", "https://", "https:example", "//example.com", "https://user:pw@example.com",
      "https://exa mple.com", "", null, 42,
    ]) assert.equal(arHttps(url), false, String(url));
  });
  it("fel och rubrik", () => {
    assert.match(fel({ typ: "lank", url: "http://example.com" }).join(), /https:\/\//);
    assert.match(fel({ typ: "lank", url: "" }).join(), /saknas/);
    assert.match(fel({ typ: "lank", url: `https://e.se/${"x".repeat(2000)}` }).join(), /för lång/);
    assert.match(fel({ ...EXEMPEL.lank, rubrik: "x".repeat(101) }).join(), /rubriken är för lång/);
    assert.equal(bilagetyp("lank").validera({ typ: "lank", url: "https://e.se" }).value.rubrik, "");
  });
});

describe("text", () => {
  it("krävs, högst 2000 tecken, listor och radbrytningar behålls", () => {
    assert.match(fel({ typ: "text", text: "  \n " }).join(), /saknas/);
    assert.match(fel({ typ: "text", text: "x".repeat(2001) }).join(), /för lång/);
    assert.deepEqual(fel({ typ: "text", text: "x".repeat(2000) }), []);
    const v = bilagetyp("text").validera({ typ: "text", text: "\n- Läs\n  - sidan 3\n**klar**  \n" }).value;
    assert.equal(v.text, "- Läs\n  - sidan 3\n**klar**");
  });
});

describe("glosor", () => {
  const par = (n) => Array.from({ length: n }, (_, i) => ({ a: `ord${i}`, b: `word${i}` }));
  it("2–40 ordpar, tomma rader hoppas över, standardrubriker", () => {
    assert.match(fel({ typ: "glosor", par: par(1) }).join(), /minst 2/);
    assert.deepEqual(fel({ typ: "glosor", par: par(40) }), []);
    assert.match(fel({ typ: "glosor", par: par(41) }).join(), /högst 40/);
    const v = bilagetyp("glosor").validera({ typ: "glosor", par: [{ a: " hund ", b: "dog" }, { a: "", b: " " }, { a: "katt", b: "cat" }] }).value;
    assert.deepEqual(v, { fran: "Svenska", till: "Engelska", par: [{ a: "hund", b: "dog" }, { a: "katt", b: "cat" }] });
    assert.match(fel({ typ: "glosor" }).join(), /saknas/);
  });
  it("halv rad = fel, dubbletter = varning", () => {
    assert.match(fel({ typ: "glosor", par: [{ a: "hund", b: "" }, ...par(2)] }).join(), /rad 1: båda orden/);
    const r = bilagetyp("glosor").validera({ typ: "glosor", par: [{ a: "hund", b: "dog" }, { a: "Hund", b: "hound" }] });
    assert.equal(r.ok, true);
    assert.match(r.varningar.join(), /flera gånger: Hund/);
  });
  it("egna kolumnrubriker (Spanska, Tyska) och å/ä/ö, ñ, ü", () => {
    const v = bilagetyp("glosor").validera({ typ: "glosor", fran: "Svenska", till: "Spanska", par: [{ a: "år", b: "año" }, { a: "över", b: "über" }] }).value;
    assert.equal(v.till, "Spanska");
    assert.equal(v.par[0].b, "año");
    assert.match(fel({ ...EXEMPEL.glosor, till: "x".repeat(31) }).join(), /för lång/);
  });
});

describe("tabell", () => {
  it("1–11 tabeller 0–10, sorterade och unika, division och mål", () => {
    const v = bilagetyp("tabell").validera({ typ: "tabell", tabeller: [10, 2, 5, 2] }).value;
    assert.deepEqual(v, { tabeller: [2, 5, 10], division: false, mal: 20 });
    assert.match(fel({ typ: "tabell", tabeller: [] }).join(), /minst en/);
    assert.match(fel({ typ: "tabell", tabeller: [11] }).join(), /0–10/);
    assert.match(fel({ typ: "tabell", tabeller: [2.5] }).join(), /0–10/);
    assert.match(fel({ typ: "tabell", tabeller: [2], division: "ja" }).join(), /division/);
    assert.match(fel({ typ: "tabell", tabeller: [2], mal: 0 }).join(), /målet/);
    assert.match(fel({ typ: "tabell", tabeller: [2], mal: 101 }).join(), /målet/);
    assert.equal(bilagetyp("tabell").validera({ typ: "tabell", tabeller: [3], division: true, mal: 30 }).value.mal, 30);
  });
  it("snabbvalen är giltiga", () => {
    for (const s of TABELL_SNABBVAL) assert.deepEqual(fel({ typ: "tabell", tabeller: s.tabeller }), [], s.namn);
    assert.equal(TABELL_SNABBVAL.at(-1).tabeller.length, 11);
  });
});

describe("plugga", () => {
  it("ämne och område krävs, spelläget är valfritt", () => {
    assert.match(fel({ typ: "plugga", areaId: "a" }).join(), /ämnet/);
    assert.match(fel({ typ: "plugga", subjectId: "so" }).join(), /området/);
    assert.match(fel({ typ: "plugga", subjectId: "so/x", areaId: "a" }).join(), /fel form/);
    assert.equal(bilagetyp("plugga").validera(EXEMPEL.plugga).value.mode, null);
    assert.equal(bilagetyp("plugga").validera({ ...EXEMPEL.plugga, mode: "quiz" }).value.mode, "quiz");
  });
  it("adressen till området", () => {
    assert.equal(pluggaAdress({ subjectId: "so", areaId: "vikingar", mode: null }), "#/elev/omrade?subj=so&area=vikingar");
    assert.equal(pluggaAdress({ subjectId: "so", areaId: "å ö", mode: "quiz" }), "#/elev/omrade?subj=so&area=%C3%A5+%C3%B6&mode=quiz");
  });
});

describe("validateBilagor: 1–6, platsen i felet, id", () => {
  it("max antal och minst en", () => {
    const sex = Array.from({ length: 6 }, () => ({ ...EXEMPEL.text }));
    assert.equal(validateBilagor(sex).ok, true);
    assert.match(validateBilagor([...sex, EXEMPEL.text]).errors.join(), /högst 6/);
    assert.match(validateBilagor([]).errors.join(), /minst en/);
    assert.match(validateBilagor("nej").errors.join(), /lista/);
  });
  it("felen bär plats och typnamn; okänd typ listar de giltiga", () => {
    const r = validateBilagor([EXEMPEL.text, { typ: "lank", url: "http://x.se" }, { typ: "video" }, null]);
    assert.equal(r.ok, false);
    assert.deepEqual(r.value, []);
    assert.deepEqual(r.errors, [
      "Bilaga 2 (Länk): adressen måste börja med https://.",
      'Bilaga 3: okänd bilagetyp "video". Giltiga: "pdf", "lank", "text", "glosor", "tabell", "plugga".',
      "Bilaga 4: bilagan måste vara ett objekt.",
    ]);
  });
  it("id fylls i, dubbletter och ogiltiga får nya – givna id byts aldrig", () => {
    const r = validateBilagor([
      { ...EXEMPEL.text },
      { ...EXEMPEL.glosor, id: "b1" },
      { ...EXEMPEL.tabell, id: "b1" },
      { ...EXEMPEL.lank, id: "har punkt." },
    ]);
    assert.equal(r.ok, true);
    assert.deepEqual(r.value.map((b) => b.id), ["b2", "b1", "b3", "b4"]);
    assert.equal(r.warnings.length, 2);
    assert.deepEqual(Object.keys(r.value[0]).slice(0, 2), ["id", "typ"]);
  });
  it("Firestore: inga listor direkt i listor", () => {
    const r = validateBilagor(Object.values(EXEMPEL));
    const nastlad = (x) => Array.isArray(x) ? x.some((y) => Array.isArray(y) || nastlad(y))
      : x && typeof x === "object" ? Object.values(x).some(nastlad) : false;
    assert.equal(nastlad(r.value), false);
  });
});

describe("validateLaxa (§3)", () => {
  const NU = new Date(2027, 0, 18, 10).getTime(); // måndag
  const FRE = new Date(2027, 0, 22, 23, 59).getTime();
  const laxa = (over = {}) => ({ titel: "Läsläxa v. 3", amne: "Svenska", bilagor: [PDF, EXEMPEL.text], klarTill: FRE, ...over });
  it("den vanligaste läxan: en PDF + en kort text, standardvärden", () => {
    const r = validateLaxa(laxa(), { classId: "4a", laxaId: "L1", nu: NU });
    assert.deepEqual(r.errors, []);
    assert.equal(r.value.titel, "Läsläxa v. 3");
    assert.equal(r.value.myntPa, true);
    assert.equal(r.value.arkiverad, false);
    assert.equal(r.value.beskrivning, "");
    assert.equal(r.value.synligFran.getTime(), NU, "synlig från = nu som standard");
    assert.equal(r.value.klarTill.getTime(), FRE);
    assert.deepEqual(r.value.bilagor.map((b) => b.typ), ["pdf", "text"]);
  });
  it("titel 1–80, ämne ≤ 40 (tomt = null), beskrivning ≤ 500", () => {
    assert.match(validateLaxa(laxa({ titel: " " }), { nu: NU }).errors.join(), /titeln saknas/);
    assert.equal(validateLaxa(laxa({ titel: "x".repeat(80) }), { nu: NU }).ok, true);
    assert.match(validateLaxa(laxa({ titel: "x".repeat(81) }), { nu: NU }).errors.join(), /högst 80/);
    assert.equal(validateLaxa(laxa({ amne: "  " }), { nu: NU }).value.amne, null);
    assert.match(validateLaxa(laxa({ amne: "x".repeat(41) }), { nu: NU }).errors.join(), /ämnet/);
    assert.equal(validateLaxa(laxa({ beskrivning: "x".repeat(500) }), { nu: NU }).ok, true);
    assert.match(validateLaxa(laxa({ beskrivning: "x".repeat(501) }), { nu: NU }).errors.join(), /högst 500/);
  });
  it("datum: slutdatum krävs, synlig före slutdatum, passerat slutdatum = varning", () => {
    assert.match(validateLaxa(laxa({ klarTill: undefined }), { nu: NU }).errors.join(), /slutdatum/);
    assert.match(validateLaxa(laxa({ synligFran: FRE + 1 }), { nu: NU }).errors.join(), /innan slutdatumet/);
    const r = validateLaxa(laxa({ klarTill: NU - 1, synligFran: NU - 1000 }), { nu: NU });
    assert.equal(r.ok, true);
    assert.match(r.warnings.join(), /passerat/);
    const ts = { toMillis: () => FRE };
    assert.equal(validateLaxa(laxa({ klarTill: ts }), { nu: NU }).value.klarTill.getTime(), FRE, "Firestore-Timestamp");
    assert.match(validateLaxa(laxa({ myntPa: "ja" }), { nu: NU }).errors.join(), /myntPa/);
  });
  it("bilagornas fel kommer med; pdf i fel klass nekas", () => {
    assert.match(validateLaxa(laxa({ bilagor: [] }), { nu: NU }).errors.join(), /minst en bilaga/);
    assert.match(validateLaxa(laxa(), { classId: "4b", laxaId: "L1", nu: NU }).errors.join(), /Bilaga 1 \(PDF \/ bild\): filen hör till en annan/);
    assert.match(validateLaxa(null).errors[0], /objekt/);
  });
});

describe("speglar firestore.rules och storage.rules", () => {
  const rules = readFileSync(new URL("../firestore.rules", import.meta.url), "utf8");
  const storage = readFileSync(new URL("../storage.rules", import.meta.url), "utf8");
  it("gränserna och typerna", () => {
    assert.match(rules, /d\.titel\.size\(\) >= 1 && d\.titel\.size\(\) <= 80/);
    assert.match(rules, /d\.amne\.size\(\) <= 40/);
    assert.match(rules, /d\.beskrivning\.size\(\) <= 500/);
    assert.match(rules, /l\.size\(\) >= 1 && l\.size\(\) <= 6/);
    assert.equal(GRANS.bilagorMax, 6);
    const typer = rules.match(/b\.typ in \[([^\]]+)\]/)[1].replace(/['\s]/g, "").split(",");
    assert.deepEqual(typer, TYP_IDS);
    assert.match(storage, /request\.resource\.size < 15 \* 1024 \* 1024/);
    assert.equal(GRANS.filStorlek, 15 * MB);
    assert.match(storage, /application\/pdf\|image\/\(jpeg\|png\|webp\)/);
  });
});
