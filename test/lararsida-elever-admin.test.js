// ============================================================================
// #805 (epic #802 §3.4–3.5): Mina klasser → Elever (kompakt elevtabell med
// menyn ⋯) och Admin-sidan med kort.
//   * årskurslärare ser aldrig Ge mynt, Ta ur klassen, Ta bort konto, Lägg till
//     elev, Ge hela klassen mynt, Skapa klass eller Admin
//   * destruktiva val ligger bara i menyn och bekräftas i en ruta (aldrig confirm())
//   * Admin → Klasser: en rad per klass (gamla adresser: larare-adresser.test.js)
//   * inga onödiga läsningar när sidan öppnas; nya vyer bara via import()
// Webbläsartestet med båda rollerna: admin/qa-elever-admin-e2e.mjs.
// Körs med: node --test
// ============================================================================

import { before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { installeraFirebaseStubbe, installeraWebbStubbe } from "./helpers/firebase-stub-loader.js";
import { KLASSKNAPPAR, MENYVAL, fordelaMynt, matcharSok, menyFor } from "../src/teacher-elever-val.js";
import { klassSida, sidSektioner } from "../src/teacher-mina-val.js";

const src = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), "utf8");
const utanKommentarer = (s) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

let shared, admin;
before(async () => {
  installeraFirebaseStubbe();
  installeraWebbStubbe();
  shared = await import("../src/teacher-shared.js");
  admin = await import("../src/teacher-admin.js");
});

describe("menyn ⋯ (§3.4)", () => {
  it("årskurslärare: bara Byt lösenord", () => {
    assert.deepEqual(menyFor(false).map((v) => v.label), ["Byt lösenord"]);
  });
  it("admin: Byt lösenord (och användarnamn), Ändra namn och avatar, Ge mynt, Ta ur klassen, Ta bort konto", () => {
    assert.deepEqual(menyFor(true).map((v) => v.key), ["losen", "namn", "mynt", "ur", "bort"]);
    assert.equal(menyFor(true)[0].adminLabel, "Byt lösenord eller användarnamn");
  });
  it("de destruktiva valen är adminval och märkta farliga (bekräftas)", () => {
    assert.deepEqual(MENYVAL.filter((v) => v.farlig).map((v) => v.label), ["Ta ur klassen", "Ta bort konto"]);
    for (const v of MENYVAL.filter((x) => x.farlig)) assert.equal(v.admin, true, v.key);
  });
  it("ingen admin-text i årskurslärarens meny", () => {
    const text = menyFor(false).map((v) => v.label).join(" ");
    assert.doesNotMatch(text, /mynt|Ta ur|Ta bort|namn och avatar|användarnamn/i);
  });
});

describe("knapparna för hela klassen + sök (§3.4)", () => {
  it("Skriv ut för alla; Ge hela klassen mynt och Lägg till elev bara admin", () => {
    assert.deepEqual(KLASSKNAPPAR.map((k) => [k.label, k.admin]), [
      ["Skriv ut inloggningskort", false], ["Ge hela klassen mynt", true], ["Lägg till elev", true],
    ]);
    assert.match(src("teacher-elever-tabell.js"), /KLASSKNAPPAR\.filter\(\(k\) => \(admin \|\| !k\.admin\)/);
  });
  it("sökningen: namn eller användarnamn, utan skiftlägeskänslighet; tom = alla", () => {
    const alva = { namn: "Alva Öberg", username: "4a01" };
    assert.ok(matcharSok(alva, ""));
    assert.ok(matcharSok(alva, "  alv "));
    assert.ok(matcharSok(alva, "ÖBERG"));
    assert.ok(matcharSok(alva, "4a0"));
    assert.ok(!matcharSok(alva, "bilal"));
    assert.ok(matcharSok({}, ""));
    assert.ok(!matcharSok({}, "x"));
  });
  it("Ge hela klassen mynt: heltal 1–1000", () => {
    assert.deepEqual(fordelaMynt("10"), { antal: 10 });
    assert.deepEqual(fordelaMynt("12.9"), { antal: 12 });
    assert.ok(fordelaMynt("0").fel);
    assert.ok(fordelaMynt("-5").fel);
    assert.ok(fordelaMynt("abc").fel);
    assert.ok(fordelaMynt("1001").fel);
  });
});

describe("rollen styr vad som ritas", () => {
  it("sidan Elever: årskurs = Inloggning (utan adminval), admin = Elever (+ Anpassningar per elev, #867)", () => {
    const elever = klassSida("elever");
    assert.deepEqual(sidSektioner(elever, false), ["inloggning", "anpassningar"]);
    assert.deepEqual(sidSektioner(elever, true), ["elever", "anpassningar"]);
    const sek = src("teacher-classes-sections.js");
    assert.match(sek, /key: "inloggning",[\s\S]*?render: elevSection\(false\)/);
    assert.match(sek, /key: "elever",[\s\S]*?render: elevSection\(true\)/);
    // Extra lås: även admin-sektionen kräver isAdmin() (reglerna spärrar ändå, #678).
    assert.match(sek, /admin: admin && isAdmin\(\)/);
  });
  it("tabellen ritar Mynt-kolumnen och adminvalen bara när admin är sant", () => {
    const t = utanKommentarer(src("teacher-elever-tabell.js"));
    assert.match(t, /\$\{admin \? `<span role="columnheader">Mynt<\/span>` : ""\}/);
    assert.match(t, /\$\{admin \? `<span class="et-mynt"/);
    assert.match(t, /const val = menyFor\(admin\);/);
    assert.match(t, /if \(!b \|\| !admin\) return;/); // klasspanelerna öppnas aldrig för årskurs
    assert.match(t, /passwordOnly: !admin/); // användarnamnet låst för årskurs (som förut)
  });
  it("Skapa klass, Döp om och Ta bort klass finns bara på Admin-sidan", () => {
    for (const f of ["teacher-elever-tabell.js", "teacher-elever-atgarder.js", "teacher-mina-klasser.js", "teacher-classes-sections.js"]) {
      assert.doesNotMatch(utanKommentarer(src(f)), /renderCreateClass|deleteClass|upsertClass/, f);
    }
    assert.match(src("teacher-admin.js"), /data\.deleteClass\(c\.id\)/);
    assert.match(src("teacher-admin.js"), /data\.upsertClass\(c\.id, \{ name \}\)/);
  });
});

describe("bekräftelse på sidan, aldrig confirm()/prompt()/alert()", () => {
  it("de nya vyerna anropar inte webbläsarens dialoger", () => {
    for (const f of ["teacher-elever-tabell.js", "teacher-elever-atgarder.js", "teacher-bekrafta.js", "teacher-admin.js", "teacher-class-accounts.js"]) {
      assert.doesNotMatch(utanKommentarer(src(f)), /\b(confirm|prompt|alert)\(/, f);
    }
  });
  it("bekräftelserutan fokuserar Avbryt – Enter bekräftar aldrig av misstag (#805 F3)", () => {
    const b = src("teacher-bekrafta.js");
    assert.match(b, /catch \(err\) \{[\s\S]{0,160}?if \(ruta\.isConnected\) ruta\.querySelector\("\.et-avbryt"\)\.focus\(\)/, "fokus på Avbryt även när det gick fel (#999)");
    assert.match(b, /ruta\.querySelector\("\.et-avbryt"\)\.focus\(\)/);
    assert.doesNotMatch(utanKommentarer(b), /ja\.focus\(\)/);
  });
  it("Ta bort konto: misslyckas raderingen efter att eleven tagits ur klassen ritas tabellen om med ett fel (#805 F4)", () => {
    const a = src("teacher-elever-atgarder.js");
    assert.match(a, /await andraKlassensElever\(cls, \(ids\) => ids\.filter\(\(id\) => id !== s\.id\), [^\n]*\);\s*try \{\s*await folj\(data\.deleteStudent\(s\.id\)\);\s*\} catch \(err\) \{[\s\S]*?const kvar = syns\(host\);\s*borta\(\);\s*if \(!kvar\) return sagMissat\([\s\S]*?\bfel\(/);
  });
  it("Ge mynt per elev har samma gräns som hela klassen (fordelaMynt)", () => {
    assert.match(src("teacher-class-accounts.js"), /const \{ antal: amount, fel \} = fordelaMynt\(amountEl\.value\);/);
  });
  it("Ta ur klassen, Ta bort konto och Ta bort klass går via bekrafta()", () => {
    const a = src("teacher-elever-atgarder.js");
    assert.match(a, /typ === "ur"\) \{\s*return bekrafta\(host, \{/);
    assert.match(a, /typ === "bort"\) \{\s*return bekrafta\(host, \{/);
    assert.match(a, /knapp: "Ja, ge mynt",\s*farlig: false/);
    assert.match(src("teacher-admin.js"), /bekrafta\(ruta, \{[\s\S]*?knapp: "Ta bort klassen"/);
  });
});

describe("Admin → Klasser (§3.5, ny design #997)", () => {
  it("en rad per klass med Döp om och Ta bort i ⋯, och Skapa klass som huvudknapp med egen adress", () => {
    const a = utanKommentarer(src("teacher-admin.js"));
    assert.equal(admin.ADMIN_BASE, "#/larare/admin/klasser");
    assert.match(a, /rader\(\.\.\.sortClasses\(alla\)\.map\(klassrad\)\)/);
    assert.match(a, /\{ text: "Döp om"[^}]*\}/);
    assert.match(a, /\{ text: "Ta bort", ikon: "trash", tabort: true/);
    assert.match(a, /knapp\(\{ text: "Skapa klass", ikon: "plus", typ: "huvud", onClick: \(\) => ctx\.go\(`\$\{ADMIN_BASE\}\?vy=ny`\) \}\)/);
  });
  it("det som hade kort på sidan förut nås från menyn: Lärarkonton, Säsong, Mattematchen och Hitta rätt!", () => {
    for (const hash of ["#/larare/konton", "#/larare/admin/sasong", "#/larare/mattematchen", "#/larare/material/spel"]) {
      assert.ok(shared.TEACHER_TABS.some((t) => t.hash === hash), hash);
    }
    assert.match(src("teacher-material-flikar.js"), /key: "hitta-ratt"[^\n]*admin: true/);
  });
  it("Klasser är en admin-sida (#/larare/admin/klasser) och syns inte för årskurslärare", () => {
    const t = shared.TEACHER_TABS.find((x) => x.key === "klasser");
    assert.equal(t.hash, "#/larare/admin/klasser");
    assert.equal(t.admin, true);
    assert.ok(!shared.navGroups(false).some((g) => g.key === "admin"));
    assert.equal(shared.navGroups(true).find((g) => g.key === "admin").tabs[0].key, "klasser");
  });
  it("årskurskonto som öppnar #/larare/admin/klasser får 'Det här kan bara admin göra.' (lazyPage)", () => {
    assert.match(src("teacher-shared.js"), /if \(admin && isTeacher\(\) && !isAdmin\(\)\) return renderAdminOnly\(ctx\);/);
  });
  it("listan läser bara klasserna; elevkontona läses först för Skapa klass", () => {
    const a = utanKommentarer(src("teacher-admin.js"));
    const skapa = a.slice(a.indexOf("async function visaSkapa"), a.indexOf("async function visaLista"));
    assert.match(skapa, /data\.getStudents\(\)/);
    assert.doesNotMatch(a.replace(skapa, ""), /getStudents/);
    assert.equal((a.replace(skapa, "").match(/data\.get/g) || []).length, 1);
  });
});

describe("läsningar och bootgrafen", () => {
  it("elevtabellen läser inget när den ritas – lösenord/mynt bara vid klick på Visa, en elev", () => {
    const t = utanKommentarer(src("teacher-elever-tabell.js"));
    const rita = t.slice(t.indexOf("export function renderElevTabell"), t.indexOf("function visaKnapp("));
    assert.doesNotMatch(rita, /getStudentCredentials|getCoins|getStudents|getDoc/);
    assert.match(t, /getStudentCredentials\(\[s\.id\]\)/);
    assert.match(t, /data\.getCoins\(s\.id\)/);
  });
  it("de nya vyerna laddas bara med import()", () => {
    assert.match(src("teacher-shared.js"), /import\("\.\/teacher-admin\.js"\)/);
    assert.match(src("teacher-classes-sections.js"), /import\("\.\/teacher-elever-tabell\.js"\)/);
    for (const f of ["teacher-shared.js", "teacher-classes-sections.js", "teacher-classes.js", "app.js"]) {
      assert.doesNotMatch(src(f), /^import [^\n]*teacher-(admin|elever-|bekrafta)/m, f);
    }
  });
  it("Master-Detail-vyn för Admin → Klasser & elevkonton är borta", () => {
    assert.doesNotMatch(src("teacher-classes.js"), /teacher-classes-page|pageLarareAdminKlasser/);
  });
});
