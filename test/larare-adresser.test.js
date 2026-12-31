// ============================================================================
// Lärarsidans adresser (#994, epic #985): varje gammal adress leder rätt, med sina
// parametrar. ETT test per rad i docs/LARARSIDAN_INVENTERING.md §8. Tabellen här
// skrivs utan "#/larare/" framför, precis som i dokumentet.
// Körs med: node --test
// ============================================================================

import { before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { installeraFirebaseStubbe, installeraWebbStubbe } from "./helpers/firebase-stub-loader.js";

let shared;
before(async () => {
  installeraFirebaseStubbe();
  installeraWebbStubbe();
  shared = await import("../src/teacher-shared.js");
});

const app = readFileSync(new URL("../src/app.js", import.meta.url), "utf8");
const adress = (kort) => (kort === "#/larare" ? kort : `#/larare/${kort}`);
/** Dit adressen leder, efter alla omdirigeringar. En slinga är ett fel. */
function mal(kort) {
  let hash = adress(kort);
  for (let i = 0; i < 5; i++) {
    const [path, query] = hash.slice(1).split("?");
    const till = shared.teacherRedirect(path, query);
    if (!till) return hash;
    hash = till;
  }
  return assert.fail(`${kort}: slinga`);
}
/** Adressen som { path, parametrar }, så att ordningen på parametrarna inte spelar någon roll. */
const delar = (hash) => {
  const [path, query] = hash.split("?");
  return { path, parametrar: Object.fromEntries(new URLSearchParams(query || "")) };
};
const finns = (path) => shared.TEACHER_TABS.some((t) => t.hash === path) || app.includes(`"${path.slice(1)}":`);
function leder(fran, till) {
  const dit = mal(fran);
  assert.deepEqual(delar(dit), delar(adress(till)), `${fran} → ${dit}`);
  assert.ok(finns(delar(dit).path), `${dit} är ingen sida`);
}
const rad = (namn, ...par) => it(namn, () => par.forEach(([fran, till]) => leder(fran, till)));

describe("adresser som gällde före #994", () => {
  rad("mina-klasser → klassen/hur", ["mina-klasser", "klassen/hur"], ["mina-klasser?klass=4B", "klassen/hur?klass=4B"], ["mina-klasser?flik=okand", "klassen/hur"]);
  rad("mina-klasser?flik=hur → klassen/hur, med samma del", ["mina-klasser?flik=hur", "klassen/hur"],
    ...["amnen", "omraden", "lasresan", "ekvationsresan", "prov", "brakresan", "mattematchen", "live", "schack", "matchdagen"]
      .map((del) => [`mina-klasser?klass=4b&flik=hur&del=${del}`, `klassen/hur?klass=4b&del=${del}`]));
  rad("mina-klasser?flik=ser → klassen/ser?del=omraden", ["mina-klasser?klass=4b&flik=ser", "klassen/ser?klass=4b&del=omraden"]);
  rad("mina-klasser?flik=fokus → klassen/schema", ["mina-klasser?klass=4b&flik=fokus", "klassen/schema?klass=4b"]);
  rad("mina-klasser?flik=elever → klassen/elever", ["mina-klasser?klass=4b&flik=elever", "klassen/elever?klass=4b"]);
  rad("material och material?flik=plugga → material/plugga", ["material", "material/plugga"], ["material?flik=plugga", "material/plugga"], ["material?flik=okand", "material/plugga"]);
  rad("material?flik=<spel> → material/spel med samma flik och övriga parametrar",
    ["material?flik=lasresan", "material/spel?flik=lasresan"], ["material?flik=ekvationsresan", "material/spel?flik=ekvationsresan"],
    ["material?flik=brakresan&u=05&vy=spela&seed=x", "material/spel?flik=brakresan&u=05&vy=spela&seed=x"],
    ["material?flik=schack&vy=dator", "material/spel?flik=schack&vy=dator"],
    ["material?flik=hitta-ratt&vy=ny&id=e-1", "material/spel?flik=hitta-ratt&vy=ny&id=e-1"]);
  rad("admin → admin/klasser", ["admin", "admin/klasser"]);
  rad("admin?verktyg=skapa → admin/klasser?vy=ny", ["admin?verktyg=skapa", "admin/klasser?vy=ny"]);
  // Verktyget följer med och öppnas på sidan, tills Döp om och Ta bort får sin plats i ⋯ (2F).
  rad("admin?verktyg=dopom|tabort → admin/klasser", ["admin?verktyg=dopom", "admin/klasser?verktyg=dopom"], ["admin?verktyg=tabort", "admin/klasser?verktyg=tabort"]);
});

describe("adresser som redan var gamla", () => {
  rad("#/larare → hem", ["#/larare", "hem"]);
  rad("oversikt → hem", ["oversikt", "hem"], ["oversikt?x=1", "hem?x=1"]);
  rad("klasser → klassen/ser", ["klasser", "klassen/ser"], ["klasser?klass=4b", "klassen/ser?klass=4b"]);
  rad("statistik → klassen/hur", ["statistik", "klassen/hur"], ["statistik?klass=4b&del=live", "klassen/hur?klass=4b&del=live"]);
  rad("klass → klassen/hur", ["klass", "klassen/hur"], ["klass?klass=4b", "klassen/hur?klass=4b"]);
  rad("elever → klassen/elever", ["elever", "klassen/elever"], ["elever?klass=4b", "klassen/elever?klass=4b"]);
  rad("admin/klasser?klass= → klassen/elever?klass=", ["admin/klasser?klass=4a", "klassen/elever?klass=4a"], ["admin/klasser?klass=4a&sektion=klasscenter", "klassen/klasscentret?klass=4a"]);
  rad("admin/klasser utan klass är den riktiga sidan", ["admin/klasser", "admin/klasser"], ["admin/klasser?vy=ny", "admin/klasser?vy=ny"], ["admin/klasser?klass=", "admin/klasser?klass="]);
  rad("innehall → material/plugga", ["innehall", "material/plugga"]);
  rad("prompter → material/plugga", ["prompter", "material/plugga"]);
  rad("brakresan → material/spel?flik=brakresan", ["brakresan", "material/spel?flik=brakresan"], ["brakresan?u=05&vy=spela&seed=x", "material/spel?flik=brakresan&u=05&vy=spela&seed=x"]);
  rad("hitta-ratt → material/spel?flik=hitta-ratt", ["hitta-ratt", "material/spel?flik=hitta-ratt"], ["hitta-ratt?vy=ny&id=e-1", "material/spel?flik=hitta-ratt&vy=ny&id=e-1"]);
});

describe("adresser som inte ändras", () => {
  for (const a of ["hem", "laxor", "laxor?vy=ny", "laxor/visa?id=l1", "prov", "prov?vy=ny", "prov/tillfallen", "prov/tillfalle?t=t1&lage=x",
    "prov/ratta?t=t1&f=2&e=e1&rattaAlla=1", "live", "live?id=l1&skarm=elev", "fraga", "fraga?vy=ny", "fraga/resultat?id=f1", "fraga/projektor?id=f1",
    "mattematchen", "mattematchen?id=m1", "konton", "admin/sasong", "hjalp"]) rad(a, [a, a]);
});

describe("parametrarna", () => {
  rad("?klass= följer med överallt, id eller namn", ["mina-klasser?flik=fokus&klass=4B", "klassen/schema?klass=4B"], ["laxor?klass=4b", "laxor?klass=4b"]);
  rad("?flik= okänt värde → första sidan i gruppen", ["mina-klasser?flik=__proto__", "klassen/hur"], ["material?flik=constructor", "material/plugga"]);
  rad("?del= hör till Hur går det? och följer inte med till en annan sida", ["mina-klasser?flik=elever&del=live", "klassen/elever"]);
  const SEKTIONER = {
    statistik: "klassen/hur", schack: "klassen/hur?del=schack", omraden: "klassen/ser?del=omraden", lagen: "klassen/ser?del=omraden&oppen=lagen",
    synlighet: "klassen/ser?del=spel", fokus: "klassen/schema", inloggning: "klassen/elever", elever: "klassen/elever", anpassningar: "klassen/elever", klasscenter: "klassen/klasscentret",
  };
  for (const [s, till] of Object.entries(SEKTIONER)) {
    rad(`?sektion=${s} → ${till}`, [`mina-klasser?sektion=${s}`, till], [`klasser?sektion=${s}`, till], [`mina-klasser?flik=ser&sektion=${s}`, till]);
  }
  it("varje sektion i CLASS_SECTIONS har en rad ovan", async () => {
    const { CLASS_SECTIONS } = await import("../src/teacher-classes-sections.js");
    assert.deepEqual(CLASS_SECTIONS.map((s) => s.key).filter((k) => !SEKTIONER[k]), []);
  });
  rad("?prov= och ?fran= till Hitta rätt!", ["hitta-ratt?prov=sverige&fran=fardiga", "material/spel?flik=hitta-ratt&prov=sverige&fran=fardiga"], ["material?flik=hitta-ratt&prov=sverige", "material/spel?flik=hitta-ratt&prov=sverige"]);
});

describe("omdirigeringen", () => {
  it("varje sida i menyn är sin egen adress, utan omdirigering", () => {
    for (const t of shared.TEACHER_TABS) assert.equal(shared.teacherRedirect(t.hash.slice(1), ""), null, t.key);
  });
  it("app.js omdirigerar via teacherRedirect, utan ett extra steg i historiken, och har inga egna kvar", () => {
    assert.match(app, /teacherRedirect\(path,/);
    assert.match(app, /window\.location\.replace\(ny\)/);
    assert.doesNotMatch(app, /"\/larare[^"]*": \(\) => go\(/);
  });
  it("koden länkar inte själv till en gammal adress i Hem, hjälpen eller menyn", () => {
    for (const f of ["teacher-hem.js", "teacher-hem-logik.js", "teacher-hjalp-guider.js", "teacher-mina-val.js", "teacher-material-flikar.js", "teacher-stats-av.js"]) {
      const txt = readFileSync(new URL(`../src/${f}`, import.meta.url), "utf8").replace(/^\s*\/\/.*$/gm, "");
      for (const [, path, query] of txt.matchAll(/#(\/larare\/[a-z/-]*[a-z])(?:\?([a-z=&-]+))?/g)) {
        assert.equal(shared.teacherRedirect(path, query), path === "/larare/klassen" ? "#/larare/klassen/hur" : null, `${f}: #${path}`); // klassen = basen i en mall
      }
    }
  });
});
