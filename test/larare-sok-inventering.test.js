// ============================================================================
// Lärarsidans sökning (#998): allt i inventeringen går att hitta.
//   docs/LARARSIDAN_INVENTERING.md §3 har en rad per sak läraren kan göra, med vem
//   som får göra den och dess nya adress. Här söks varje rad upp med sina egna ord,
//   som varje roll, och någon av träffarna ska leda till radens adress.
//   * UNDANTAG: rader som inte är något man letar efter (stäng, tillbaka, sådant som
//     sker av sig själv) eller som finns på alla sidor
//   * TILL: adresser med ett id som bara finns inne på sidan → sidan där man väljer det
// Körs med: node --test
// ============================================================================

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { installeraFirebaseStubbe, installeraWebbStubbe } from "./helpers/firebase-stub-loader.js";

installeraFirebaseStubbe();
installeraWebbStubbe();
const { sokrader, traffar } = await import("../src/larare-ram/sok-traffar.js");
const { TEACHER_TABS, teacherRedirect } = await import("../src/teacher-shared.js");

const text = readFileSync(new URL("../docs/LARARSIDAN_INVENTERING.md", import.meta.url), "utf8");
const del3 = text.slice(text.indexOf("\n## 3. "), text.indexOf("\n## 4. "));
/** Raderna i §3: { vad, vem, adress }. */
const RADER = del3.split("\n").filter((l) => l.startsWith("|")).map((l) => l.split("|").slice(1).map((c) => c.trim()))
  .filter((c) => ["alla", "admin", "årskurs"].includes(c[1])).map((c) => ({ vad: c[0], vem: c[1], adress: c[5].replace(/`/g, "") }));

/** Adresser som pekar på något inne på en sida, eller på flera sidor. */
const TILL = {
  "?klass=": "klassen/elever", "klassen/elever?elev=": "klassen/elever", "klassen/hur?del=": "klassen/hur",
  "laxor/visa?id=": "laxor", "prov?vy=ny&id=": "prov?vy=ny", "prov/ratta?t=": "prov/tillfallen", "prov/tillfalle?t=": "prov/tillfallen",
  "live?id=": "live", "live?historik=": "live", "fraga/projektor?id=": "fraga", "fraga/resultat?id=": "fraga", "mattematchen?id=": "mattematchen",
};
/** Saker som står på två sidor: sökningen leder till den där saken görs. */
const ANNAN_SIDA = [
  [/^Slå på schack/, "klassen/ser?del=spel&oppen=schack"], [/^Lägg in innehåll/, "material/plugga"], [/^Prov: Kör i klass/, "prov/tillfallen"],
  [/^(Förhandsvisa som elev|Skriv ut$)/, "prov"], [/^Mallarna i formuläret/, "fraga"],
];
const UTAN_SIDA = ["alla sidor", "den sida man ville till", "?klass= på alla sidor under Klassen"];
const UNDANTAG = [
  /^Uppdateras av sig själv|^När (sidan|listan|delen|matchen|admin) |delas ut av sig själva|^Saknades resultatet|sparas av sig själva|^Raden "Spar|^Senast valda|^Stegets märke/, // sker av sig självt
  /^(.*: )?(←|Stäng|Avbryt|Tillbaka)|^Kort(et)? |^Hjälprutan|^Hjälprutans länk|[Ff]rågan om osparade|^Fråga om körda|^Märket |^Länken |^Texten när|^Underflikarna|^Översikten med/, // vägen ut, besked och länkar vidare
  /^(.*: )?(Sorter|Klick på|klick på|Matris: klick|Visa: |Kryssruta|Spara$|Radera|ta bort$|Ta bort$|⋯$|Till: |Avsluta \(|Vyn |Filter: |Välj (arbetsom|om|äm)|Elever \()/, // en knapp eller kolumn vars ord inte säger något utan sidan runt den
  /^(Spara (–|\(|→)|⋯ \(|Klass(ens knapp| –)|Resultat$|Ändra → Spara|Stegknapparna|Ämnesflikar|Innehållslistan|Knappen i varje|Prov och Mattematchen: går inte|Fråga: (Namn|Avancerat|Ingen bild))|med egen sortering$/, // samma sak
  /^Elevens detaljer: (Senaste|Omgångar|Utmaningar|länken)|^Frågan: klistra|^Glosor: flera rader/, // längre in än en sökning når
];
/** Hems genvägar: orden leder till sidan som gör saken, inte till Hem. */
const GENVAG = /^(Kom igång|Att göra|Snabbval)\b/;

const roller = (vem) => (vem === "alla" ? [true, false] : [vem === "admin"]);
const adressen = (r) => ANNAN_SIDA.find(([re]) => re.test(r.vad))?.[1] || TILL[r.adress] || r.adress;
const letas = RADER.filter((r) => !UTAN_SIDA.includes(r.adress) && !UNDANTAG.some((re) => re.test(r.vad)));

/** Rätt sida, och allt som står efter ? i radens adress. Träffen får öppna mer: reglaget för schack ligger i schackets rad. */
function leder(traff, r) {
  if (GENVAG.test(r.vad)) return true;
  const [vag, q] = traff.hash.replace("#/larare/", "").split("?"), [mal, malq] = adressen(r).split("?");
  if (vag !== mal) return false;
  // "kortare direkt i listan": inventeringen säger själv att saken också finns på sidans lista.
  return /kortare direkt i listan/.test(r.vad) || [...new URLSearchParams(malq || "")].every(([k, v]) => new URLSearchParams(q || "").get(k) === v);
}

/**
 * Det läraren kan skriva: raden utan förklaringen efter tankstrecket, eller en av sakerna i den. En rad som
 * "Tidsgräns, Ingen → Spara" är tre knappar, och ingen skriver alla tre.
 */
function sokord(vad) {
  const hel = vad.split(" – ")[0].replace(/\*\*?|\(.*?\)|`.*?`/g, " ").trim();
  return [hel, ...hel.split(/\s*(?:→|,|:|\/| och | eller )\s*/).filter((d) => d.length > 2)];
}
const kort = (t) => t?.hash.replace("#/larare/", "") || "inget";

describe("inventeringen (§3)", () => {
  it("läses: varje rad har en adress", () => {
    assert.ok(RADER.length > 600, `${RADER.length} rader`);
    for (const r of RADER) assert.ok(r.adress, r.vad);
  });
  it("undantagen är få", () => {
    assert.ok(letas.length > 480, `${letas.length} av ${RADER.length} söks upp`);
  });
  it("varje adress finns i sökningen, för rollen som har den", () => {
    for (const r of letas) for (const a of roller(r.vem))
      assert.ok(sokrader(a).some((s) => leder(s, { ...r, vad: "" })), `${adressen(r)} saknas för ${a ? "admin" : "årskurs"}: ${r.vad}`);
  });
  it("varje rad hittas med sina egna ord och leder rätt, för rätt roll", () => {
    const saknas = [];
    for (const r of letas) for (const admin of roller(r.vem)) {
      if (!sokord(r.vad).some((q) => traffar(q, { admin }).some((t) => leder(t, r))))
        saknas.push(`${admin ? "admin" : "årskurs"} ${adressen(r)} ← ${r.vad} [${kort(traffar(sokord(r.vad)[0], { admin })[0])}]`);
    }
    assert.equal(saknas.length, 0, `${saknas.length} rader hittas inte:\n${saknas.join("\n")}`);
  });
});

describe("sidorna", () => {
  it("varje sida hittas med sitt namn, som första träff, för rätt roll", () => {
    for (const t of TEACHER_TABS) for (const admin of [true, false]) {
      const forst = traffar(t.label, { admin })[0];
      if (t.admin && !admin) assert.ok(!sokrader(false).some((r) => r.hash.split("?")[0] === t.hash), t.key);
      else assert.equal(forst?.hash, t.hash, `${t.label} (${admin ? "admin" : "årskurs"})`);
    }
  });
  it("ingen rad är en gammal adress", () => {
    for (const r of sokrader(true)) assert.equal(teacherRedirect(...r.hash.slice(1).split("?")), null, r.hash);
  });
});
