// ============================================================================
// Läxor B (#938, spec docs/UTVECKLINGSUPPDRAG_LAXOR.md §6): lärarformulärets
// och listans RENA logik – ingen DOM, ingen Firebase (test/laxor-larare.test.js).
//
//   Utkastet (formulärets tillstånd):
//     { klasser: [classId], titel, amne, beskrivning, bilagor: [...],
//       klarDatum: "YYYY-MM-DD", synligVal: "nu"|"senare", synligDatum, synligTid,
//       synligOrig: ms|null (redigering: läxan syns redan – "Nu" behåller tiden),
//       myntPa }
//   En pdf-bilaga i utkastet: { id, typ: "pdf", filId, filnamn, storlek, mime,
//     sokvag? (filen finns redan i Storage), _fil? (vald fil, inte uppladdad) }
//
//   valideraUtkast → en läxa per vald klass (§6.3 "flera = en läxa per klass")
//   med pdf-sökvägen i läxans egen mapp (docs/LAXOR.md beslut 2: en fil per
//   klass) och listan över filer som ska laddas upp eller kopieras.
// ============================================================================

import { GRANS } from "../typer/delat.js";
import { filSokvag } from "../typer/pdf.js";
import { STANDARD_FRAN, STANDARD_TILL } from "../typer/glosor.js";
import { STANDARD_MAL } from "../typer/tabell.js";
import { validateLaxa } from "../laxa-validera.js";
import {
  VECKODAGAR, datumKort, isoVecka, omEnVecka, slutetAvDagen, tillFredag, tillImorgon, tillMs, veckoStart,
} from "../veckans-laxor.js";

const DAG_MS = 24 * 60 * 60 * 1000;

/** Ämnesförslagen (§6.3 "valfri lista + egen text"). */
export const AMNEN = Object.freeze(["Svenska", "Engelska", "Matte", "SO", "NO", "Moderna språk", "Teknik", "Bild", "Musik", "Idrott", "Slöjd"]);

/** Mallen "Läsläxa" (§6.3). */
export const LASLAXA_TEXT = "Läs sidorna och svara på frågorna";

// --- Datum och tid (lokal tid, formulärets <input type="date|time">) ----------

const pad = (n) => String(n).padStart(2, "0");

/** "2026-12-24" */
export function datumStrang(ms) {
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** "08:00" */
export function tidStrang(ms) {
  const d = new Date(ms);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** "YYYY-MM-DD" → ms för dagens början (lokal tid), eller null. */
export function tolkaDatum(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s ?? "").trim());
  if (!m) return null;
  const [ar, man, dag] = [Number(m[1]), Number(m[2]) - 1, Number(m[3])];
  const d = new Date(ar, man, dag);
  return d.getFullYear() === ar && d.getMonth() === man && d.getDate() === dag ? d.getTime() : null;
}

/** "08:00" → minuter efter midnatt, eller null. */
export function tolkaTid(s) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(s ?? "").trim());
  if (!m || Number(m[1]) > 23 || Number(m[2]) > 59) return null;
  return Number(m[1]) * 60 + Number(m[2]);
}

/** Slutdatumets snabbval (§6.3) – alla ger dagens slut (veckans-laxor.js). */
export const KLAR_SNABBVAL = Object.freeze([
  { key: "imorgon", namn: "Till imorgon", ms: tillImorgon },
  { key: "fredag", namn: "Till fredag", ms: tillFredag },
  { key: "vecka", namn: "Om en vecka", ms: omEnVecka },
]);

/** Vilket snabbval datumet motsvarar ("eget" när inget passar). */
export function klarSnabbvalFor(datum, nu = Date.now()) {
  return KLAR_SNABBVAL.find((s) => datumStrang(s.ms(nu)) === datum)?.key || "eget";
}

/** Slutdatumet som sparas: dagens slut (docs/LAXOR.md beslut 5), eller null. */
export function klarTillMs(datum) {
  const ms = tolkaDatum(datum);
  return ms === null ? null : slutetAvDagen(ms);
}

/** "fredag 24/12" */
export const dagText = (ms) => `${VECKODAGAR[new Date(ms).getDay()]} ${datumKort(ms)}`;

/** "8.00" (svensk skrivning) */
export const klockText = (ms) => tidStrang(ms).replace(/^0(?=\d)/, "").replace(":", ".");

/**
 * När eleverna ser läxan (ms) – null = ogiltigt datum/klockslag.
 * "Nu": en läxa som redan syns behåller sin tid (redigering), annars nu.
 */
export function synligFranMs(u, nu = Date.now()) {
  if (u.synligVal !== "senare") return u.synligOrig != null && u.synligOrig <= nu ? u.synligOrig : nu;
  const dag = tolkaDatum(u.synligDatum);
  const min = tolkaTid(u.synligTid);
  if (dag === null || min === null) return null;
  const d = new Date(dag);
  d.setHours(Math.floor(min / 60), min % 60, 0, 0);
  return d.getTime();
}

/** Nästa skoldag (måndag–fredag efter idag) – förslaget för "Synlig från". */
export function nastaSkoldag(nu = Date.now()) {
  let d = new Date(nu);
  do {
    d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
  } while (d.getDay() === 0 || d.getDay() === 6);
  return d.getTime();
}

// --- Bilagor ---------------------------------------------------------------------

/** Tomma fält för en ny bilaga av typen (glosor/tabell fylls av D/E2). */
const STANDARD = {
  pdf: () => ({}),
  lank: () => ({ url: "", rubrik: "" }),
  text: () => ({ text: "" }),
  glosor: () => ({ fran: STANDARD_FRAN, till: STANDARD_TILL, par: [] }),
  tabell: () => ({ tabeller: [], division: false, mal: STANDARD_MAL }),
  plugga: () => ({ subjectId: "", areaId: "", mode: null }),
};

/** Första lediga id b1, b2 … (id:t blir nyckel i elevernas bockar – byts aldrig). */
export function nastaBilagaId(bilagor) {
  const tagna = new Set((bilagor || []).map((b) => b?.id));
  let n = 1;
  while (tagna.has(`b${n}`)) n++;
  return `b${n}`;
}

export function nyBilaga(typ, bilagor) {
  return { id: nastaBilagaId(bilagor), typ, ...(STANDARD[typ] || (() => ({})))() };
}

/** Flytta posten på plats `fran` till plats `till` (ny lista). */
export function flytta(lista, fran, till) {
  const ut = [...lista];
  if (fran < 0 || fran >= ut.length) return ut;
  const [x] = ut.splice(fran, 1);
  ut.splice(Math.max(0, Math.min(till, ut.length)), 0, x);
  return ut;
}

// --- Länk och text ----------------------------------------------------------------

/** "www.sli.se/…" → "https://www.sli.se/…" (bara när ingen protokolldel skrivits). */
export function snyggaUrl(s) {
  const t = String(s ?? "").trim();
  if (!t || /^[a-z][a-z0-9+.-]*:/i.test(t)) return t;
  return /^[\w-]+(\.[\w-]+)+(\/|$|\?|#|:)/.test(t) ? `https://${t}` : t;
}

/** Lägg **…** runt markeringen, eller "- " först på de markerade raderna. */
export function formatera(varde, start, slut, hur) {
  if (hur === "fet") {
    const mitt = varde.slice(start, slut) || "fetstil";
    const ny = `${varde.slice(0, start)}**${mitt}**${varde.slice(slut)}`;
    return { varde: ny, start: start + 2, slut: start + 2 + mitt.length };
  }
  const radStart = varde.lastIndexOf("\n", start - 1) + 1;
  const radSlut = varde.indexOf("\n", slut) === -1 ? varde.length : varde.indexOf("\n", slut);
  const rader = varde.slice(radStart, radSlut).split("\n").map((r) => (/^\s*[-*•]\s/.test(r) ? r : `- ${r}`));
  const mitt = rader.join("\n");
  return { varde: varde.slice(0, radStart) + mitt + varde.slice(radSlut), start: radStart, slut: radStart + mitt.length };
}

// --- Utkastet ---------------------------------------------------------------------

/** Ett tomt formulär: slutdatum "Till fredag", synlig nu, mynt på. */
export function nyttUtkast({ nu = Date.now(), klasser = [] } = {}) {
  return {
    klasser: [...klasser], titel: "", amne: "", beskrivning: "", bilagor: [],
    klarDatum: datumStrang(tillFredag(nu)),
    synligVal: "nu", synligDatum: datumStrang(nastaSkoldag(nu)), synligTid: "08:00", synligOrig: null,
    myntPa: true,
  };
}

/** Mallen "Läsläxa" (§6.3): PDF + texten, ämnet Svenska, slutdatum nästa fredag. */
export function lasLaxaMall({ nu = Date.now(), klasser = [] } = {}) {
  const fredag = tillFredag(nu);
  return {
    ...nyttUtkast({ nu, klasser }),
    titel: `Läsläxa v. ${isoVecka(fredag).vecka}`,
    amne: "Svenska",
    bilagor: [{ id: "b1", typ: "pdf" }, { id: "b2", typ: "text", text: LASLAXA_TEXT }],
    klarDatum: datumStrang(fredag),
  };
}

const kopieraBilagor = (bilagor) => (Array.isArray(bilagor) ? bilagor.map((b) => structuredClone(b)) : []);

/** Redigera en sparad läxa (klassen går inte att byta – reglerna, §7.1). */
export function utkastFranLaxa(laxa, nu = Date.now()) {
  const synlig = tillMs(laxa.synligFran) ?? nu;
  const klar = tillMs(laxa.klarTill);
  const senare = synlig > nu;
  return {
    klasser: [laxa.classId],
    titel: laxa.titel || "", amne: laxa.amne || "", beskrivning: laxa.beskrivning || "",
    bilagor: kopieraBilagor(laxa.bilagor),
    klarDatum: klar === null ? datumStrang(tillFredag(nu)) : datumStrang(klar),
    synligVal: senare ? "senare" : "nu",
    synligDatum: datumStrang(senare ? synlig : nastaSkoldag(nu)),
    synligTid: senare ? tidStrang(synlig) : "08:00",
    synligOrig: senare ? null : synlig,
    myntPa: laxa.myntPa !== false,
  };
}

/**
 * "Kopiera till annan klass" (§6.2): samma innehåll, inga klasser valda, synlig
 * nu. Pdf-bilagorna pekar kvar på originalets filer – Spara kopierar dem till
 * den nya läxans mapp. Ett passerat slutdatum blir "Till fredag".
 */
export function utkastKopia(laxa, nu = Date.now()) {
  const u = utkastFranLaxa(laxa, nu);
  const klar = tillMs(laxa.klarTill);
  return {
    ...u, klasser: [], synligVal: "nu", synligOrig: null, synligDatum: datumStrang(nastaSkoldag(nu)), synligTid: "08:00",
    klarDatum: klar !== null && klar >= nu ? u.klarDatum : datumStrang(tillFredag(nu)),
  };
}

/** Jämförbar bild av utkastet (osparade ändringar? – vald fil räknas med namnet). */
export function utkastBild(u) {
  return JSON.stringify({ ...u, bilagor: u.bilagor.map(({ _fil, ...b }) => ({ ...b, _fil: _fil ? `${_fil.name}:${_fil.size}` : undefined })) });
}

/**
 * Läxan för EN klass ur utkastet.
 * @returns {{ laxa: object, uppladdningar: { bilagaId, sokvag, storlek, mime, filnamn, kalla: { fil } | { sokvag } }[] }}
 */
export function byggLaxa(u, { classId, laxaId, nu = Date.now() }) {
  const uppladdningar = [];
  const bilagor = u.bilagor.map((b) => {
    const { _fil, ...rest } = b;
    if (b.typ !== "pdf" || !b.filId || !b.mime) return rest;
    const sokvag = filSokvag(classId, laxaId, b.filId, b.mime);
    if (_fil) uppladdningar.push({ bilagaId: b.id, sokvag, storlek: b.storlek, mime: b.mime, filnamn: b.filnamn, kalla: { fil: _fil } });
    else if (b.sokvag && b.sokvag !== sokvag) {
      uppladdningar.push({ bilagaId: b.id, sokvag, storlek: b.storlek, mime: b.mime, filnamn: b.filnamn, kalla: { sokvag: b.sokvag } });
    }
    return { ...rest, sokvag };
  });
  return {
    laxa: {
      titel: u.titel, amne: u.amne, beskrivning: u.beskrivning, bilagor,
      klarTill: klarTillMs(u.klarDatum), synligFran: synligFranMs(u, nu),
      myntPa: u.myntPa !== false, arkiverad: false,
    },
    uppladdningar,
  };
}

/**
 * Hela formuläret: en plan per vald klass, eller felen (svenska, för läraren).
 * @param {object} u utkastet
 * @param {{ nu?: number, laxaIdFor: (classId: string) => string, arkiverad?: boolean }} o
 * @returns {{ ok: boolean, errors: string[], warnings: string[], planer: { classId, laxaId, value, uppladdningar }[] }}
 */
export function valideraUtkast(u, { nu = Date.now(), laxaIdFor, arkiverad = false }) {
  const errors = [];
  if (!u.klasser.length) errors.push("Välj minst en klass.");
  const utanFil = u.bilagor.findIndex((b) => b.typ === "pdf" && !b.filId);
  if (utanFil >= 0) errors.push(`Bilaga ${utanFil + 1} (PDF / bild): välj en fil.`);
  if (u.klarDatum && klarTillMs(u.klarDatum) === null) errors.push("Slutdatumet är inget giltigt datum.");
  if (u.synligVal === "senare" && synligFranMs(u, nu) === null) errors.push("Välj datum och klockslag för när läxan ska synas.");
  if (errors.length) return { ok: false, errors, warnings: [], planer: [] };

  const planer = [];
  let warnings = [];
  for (const classId of u.klasser) {
    const laxaId = laxaIdFor(classId);
    const { laxa, uppladdningar } = byggLaxa(u, { classId, laxaId, nu });
    const r = validateLaxa({ ...laxa, klarTill: laxa.klarTill ?? undefined, arkiverad }, { classId, laxaId, nu });
    // Felen är desamma för alla klasser – visa dem en gång.
    if (!r.ok) return { ok: false, errors: r.errors.map(snyggtFel), warnings: [], planer: [] };
    warnings = r.warnings.map(snyggtFel);
    planer.push({ classId, laxaId, value: r.value, uppladdningar });
  }
  return { ok: true, errors: [], warnings, planer };
}

/** validateLaxa:s fel utan "Läxan: " och med lärarens ord. */
function snyggtFel(f) {
  return f
    .replace(/^Läxan: /, "")
    .replace("slutdatum (klarTill) saknas", "välj ett slutdatum")
    .replace(/^./, (c) => c.toUpperCase());
}

/** Filer i den sparade läxan som inte används längre (raderas efter sparningen). */
export function gamlaFiler(original, planer) {
  const nya = new Set(planer.flatMap((p) => p.value.bilagor.filter((b) => b.typ === "pdf").map((b) => b.sokvag)));
  return (original?.bilagor || []).filter((b) => b.typ === "pdf" && b.sokvag && !nya.has(b.sokvag)).map((b) => b.sokvag);
}

/** Alla pdf-filer i en läxa (radering). */
export const laxansFiler = (laxa) => (laxa?.bilagor || []).filter((b) => b.typ === "pdf" && b.sokvag).map((b) => b.sokvag);

// --- Listan (§6.2) -----------------------------------------------------------------

/** "schemalagd" (syns inte än) | "arkiverad" | "synlig" */
export function larareStatus(laxa, nu = Date.now()) {
  if (laxa.arkiverad === true) return "arkiverad";
  const fran = tillMs(laxa.synligFran);
  return fran !== null && fran > nu ? "schemalagd" : "synlig";
}

/** "Syns från måndag 4/1 kl. 8.00" */
export function synligText(laxa) {
  const ms = tillMs(laxa.synligFran);
  return ms === null ? "" : `Syns från ${dagText(ms)} kl. ${klockText(ms)}`;
}

/** "den här veckan" / "nästa vecka" / "förra veckan" / "" */
export function veckoRelativ(start, nu = Date.now()) {
  const diff = Math.round((start - veckoStart(nu)) / (7 * DAG_MS));
  return { 0: "den här veckan", 1: "nästa vecka", "-1": "förra veckan" }[diff] || "";
}

/** "21/12–27/12" */
export function veckoIntervall(start) {
  const slut = new Date(start);
  slut.setDate(slut.getDate() + 6);
  return `${datumKort(start)}–${datumKort(slut.getTime())}`;
}

/**
 * Lärarens lista: veckorna efter slutdatum, nyast först. Förra veckan och allt
 * senare i `veckor`, äldre i `aldre` (hopfällt). Arkiverade bara på begäran.
 * @param {object[]} veckor perVecka(...)-formen
 */
export function delaVeckor(veckor, nu = Date.now()) {
  const grans = veckoStart(veckoStart(nu) - DAG_MS); // förra veckans måndag (DST-säkert)
  const nyastForst = [...veckor].sort((a, b) => b.start - a.start);
  return { veckor: nyastForst.filter((v) => v.start >= grans), aldre: nyastForst.filter((v) => v.start < grans) };
}
