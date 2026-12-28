// ============================================================================
// Läxor D (#940, spec docs/UTVECKLINGSUPPDRAG_LAXOR.md §4.1): glosor som
// läraren klistrar in eller hämtar från en tidigare läxa. Ren modul (ingen DOM,
// inga beroenden utanför src/laxor/), testas i test/laxor-glosor-inklistring.test.js.
//
//   tolkaGlosor(text) → { par, fel, tomma, rubriker }
//     En rad per ordpar. Skiljetecknet väljs per rad, i den här ordningen:
//       hund<TAB>dog    kopierat från Excel, Sheets eller en tabell i Docs/Word
//       hund;dog        semikolon
//       hund - dog      bindestreck med mellanslag (ice-cream är ett ord), – och —
//       hund = dog      likhetstecken (eller kolon)
//       hund    dog     två kolumner med minst två mellanslag emellan
//     Saknar ALLA rader skiljetecken och är texten två lika långa block med en
//     tom rad emellan, är blocken två kolumner (alla svenska ord, sedan alla
//     engelska). Tomma rader hoppas över. "1.", "1)" och punkter (• - *) först på
//     raden tas bort. Är första raden två språknamn ("Svenska | Spanska") blir
//     den kolumnrubrikerna.
//   slaIhop(befintliga, nya, { ersatt }) → { par, utanfor }
//     lägg till sist (tomma rader i listan försvinner) eller ersätt – högst 40,
//     resten räknas i `utanfor`
//   tidigareGloslistor(laxor, { utom }) → gloslistorna i lärarens tidigare
//     läxor, nyast först, utan likadana listor
// ============================================================================

import { GRANS, tecken, trimmad } from "./typer/delat.js";
import { glosDubbletter } from "./typer/glosor.js";
import { tillMs } from "./veckans-laxor.js";

/** Språknamn som gör en första rad till kolumnrubriker. */
export const SPRAKNAMN = Object.freeze([
  "Svenska", "Engelska", "Spanska", "Tyska", "Franska", "Italienska", "Finska", "Norska", "Danska",
  "Arabiska", "Somaliska", "Persiska", "Polska", "Kinesiska", "Japanska", "Latin", "Ukrainska", "Turkiska",
]);
const SPRAK = new Set(SPRAKNAMN.map((s) => s.toLocaleLowerCase("sv")));

// Bindestreck med mellanslag på minst en sida (ice-cream är ett ord), – och —;
// = och : – raden delas vid det första.
const STRECK = /\s+-\s*|\s*-\s+|\s*[–—]\s*/;
const LIKA = /\s*[=:]\s*/;
// "1. ", "12) ", "• ", "- ", "* " först på raden
const NUMMER = /^\s*(?:\d{1,3}[.)]\s+|[•·*\-–]\s+)/;
// en numrerings- eller "Nr"-kolumn först i en tabell
const NUMMERCELL = /^(?:\d{1,3}[.)]?|nr\.?|#)$/i;

const stad = (s) => trimmad(String(s ?? "").replace(/^"(.*)"$/s, "$1"));

/** Kolumner: de två första icke-tomma cellerna efter en ev. nummerkolumn. */
function kolumner(r, re) {
  let celler = r.split(re).map(stad).filter(Boolean);
  while (celler.length > 2 && NUMMERCELL.test(celler[0])) celler = celler.slice(1);
  return celler.length >= 2 ? [celler[0], celler[1]] : null;
}

/** En rad → [a, b] eller null (inget skiljetecken / bara ett ord). */
export function delaRad(rad) {
  const r = rad.replace(NUMMER, "").trim();
  if (r.includes("\t")) return kolumner(r, /\t/);
  if (r.includes(";")) return kolumner(r, /;/);
  for (const re of [STRECK, LIKA]) {
    const m = re.exec(r);
    if (m && m.index > 0) return [stad(r.slice(0, m.index)), stad(r.slice(m.index + m[0].length))];
  }
  return / {2,}/.test(r) ? kolumner(r, / {2,}/) : null;
}

const arRubrik = (a, b) => SPRAK.has(a.toLocaleLowerCase("sv")) && SPRAK.has(b.toLocaleLowerCase("sv"));
const versal = (s) => s.charAt(0).toLocaleUpperCase("sv") + s.slice(1).toLocaleLowerCase("sv");

/**
 * Tolka inklistrad text.
 * @param {string} text
 * @returns {{
 *   par: { a: string, b: string }[],
 *   fel: { rad: number, text: string, orsak: string }[],   rad = radnummer i texten (1-…)
 *   tomma: number,                                        tomma rader som hoppades över
 *   rubriker: { fran: string, till: string } | null,
 *   format: "rader" | "block" | "tom"
 * }}
 */
export function tolkaGlosor(text) {
  const rader = String(text ?? "").replace(/\r\n?/g, "\n").split("\n");
  const ut = { par: [], fel: [], tomma: 0, rubriker: null, format: "tom" };
  const ifyllda = rader.map((r, i) => ({ nr: i + 1, r })).filter((x) => x.r.trim());
  if (!ifyllda.length) return ut;
  // tomma rader mellan första och sista ifyllda raden
  ut.tomma = ifyllda.at(-1).nr - ifyllda[0].nr + 1 - ifyllda.length;

  const delade = ifyllda.map((x) => ({ ...x, d: delaRad(x.r) }));
  if (delade.every((x) => !x.d)) {
    const block = tvaBlock(rader);
    if (block) {
      ut.format = "block";
      ut.tomma = 0;
      for (let i = 0; i < block.a.length; i++) laggTill(ut, block.a[i].nr, stad(block.a[i].r.replace(NUMMER, "")), stad(block.b[i].r.replace(NUMMER, "")));
      return medRubrik(ut);
    }
  }
  ut.format = "rader";
  for (const x of delade) {
    if (!x.d) ut.fel.push({ rad: x.nr, text: x.r.trim(), orsak: utanSkiljetecken(x.r) });
    else laggTill(ut, x.nr, x.d[0], x.d[1]);
  }
  return medRubrik(ut);
}

/** Orsaken när en rad inte gick att dela: ett ord, eller två ord utan skiljetecken ("hund dog", #945). */
function utanSkiljetecken(rad) {
  return /\S\s+\S/.test(rad.replace(NUMMER, "").trim())
    ? "skriv ett streck mellan orden, t.ex. hund - dog"
    : "bara ett ord – skriv t.ex. hund - dog";
}

function laggTill(ut, nr, a, b) {
  if (!a || !b) ut.fel.push({ rad: nr, text: `${a} ${b}`.trim(), orsak: "ett av orden saknas" });
  else if (tecken(a) > GRANS.ord || tecken(b) > GRANS.ord) ut.fel.push({ rad: nr, text: a, orsak: `för långt (högst ${GRANS.ord} tecken)` });
  else ut.par.push({ a, b, rad: nr });
}

/** Första paret = två språknamn → kolumnrubrikerna (och inget ordpar). */
function medRubrik(ut) {
  const f = ut.par[0];
  if (f && arRubrik(f.a, f.b)) {
    ut.rubriker = { fran: versal(f.a), till: versal(f.b) };
    ut.par.shift();
  }
  ut.par = ut.par.map(({ a, b }) => ({ a, b }));
  return ut;
}

/** Två lika långa block med (minst) en tom rad emellan, eller null. */
function tvaBlock(rader) {
  const block = [];
  let nu = null;
  rader.forEach((r, i) => {
    if (!r.trim()) nu = null;
    else {
      if (!nu) block.push((nu = []));
      nu.push({ nr: i + 1, r });
    }
  });
  if (block.length !== 2 || block[0].length !== block[1].length) return null;
  return { a: block[0], b: block[1] };
}

/**
 * Nya ordpar in i listan. Tomma rader i den befintliga listan tas bort, högst 40.
 * @param {{a:string,b:string}[]} befintliga
 * @param {{a:string,b:string}[]} nya
 * @param {{ ersatt?: boolean }} [o]
 * @returns {{ par: {a:string,b:string}[], utanfor: number }}
 */
export function slaIhop(befintliga, nya, { ersatt = false } = {}) {
  const kvar = ersatt ? [] : (befintliga || []).filter((p) => trimmad(p?.a) || trimmad(p?.b)).map(({ a, b }) => ({ a, b }));
  const alla = [...kvar, ...nya.map(({ a, b }) => ({ a, b }))];
  return { par: alla.slice(0, GRANS.glosparMax), utanfor: Math.max(0, alla.length - GRANS.glosparMax) };
}

/** Orden i vänsterkolumnen som finns flera gånger (varning, inget fel – §4.1). */
export const dubbletter = (par) => glosDubbletter((par || []).filter((p) => trimmad(p?.a) && trimmad(p?.b)));

const nyckel = (g) => JSON.stringify([g.fran, g.till, g.par.map((p) => [p.a, p.b])]);

/**
 * Gloslistorna i tidigare läxor (§4.1 "Hämta glosor från en tidigare läxa").
 * @param {object[]} laxor  läxdokument ({ id, titel, klarTill, bilagor })
 * @param {{ utom?: string|null }} [o] läxan som redigeras (visas inte)
 * @returns {{ laxaId, titel, klarTill: number|null, fran, till, par }[]} nyast först, samma lista en gång
 */
export function tidigareGloslistor(laxor, { utom = null } = {}) {
  const ut = [];
  const sett = new Set();
  const ordnade = [...(laxor || [])].filter((l) => l && l.id !== utom)
    .sort((x, y) => (tillMs(y.klarTill) ?? 0) - (tillMs(x.klarTill) ?? 0));
  for (const l of ordnade) {
    for (const b of Array.isArray(l.bilagor) ? l.bilagor : []) {
      if (b?.typ !== "glosor" || !Array.isArray(b.par)) continue;
      const par = b.par.filter((p) => trimmad(p?.a) && trimmad(p?.b)).map((p) => ({ a: p.a.trim(), b: p.b.trim() }));
      if (!par.length) continue;
      const g = { laxaId: l.id, titel: l.titel || "", klarTill: tillMs(l.klarTill), fran: b.fran || "", till: b.till || "", par };
      if (sett.has(nyckel(g))) continue;
      sett.add(nyckel(g));
      ut.push(g);
    }
  }
  return ut;
}
