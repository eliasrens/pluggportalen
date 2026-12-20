// ============================================================================
// Fråga klassen (#933, spec §5.4): CSV-exporten ur resultatvyn – ren funktion
// utan DOM och utan Firestore. Testat i test/fraga-csv.test.js.
//
// En rad per svar (= en elevs svarsdokument där minst en fråga är besvarad),
// en kolumn per fråga ("1. Vad ska vi göra på fredag?"). Cellen är typens
// svarText (fragetyper.js). Som Provs export (prov-statistik-fordjupad.js):
// semikolon som svenska Excel vill ha, UTF-8 BOM först (åäö), CRLF, citering
// av fält med semikolon, komma, citattecken eller radbrytning, och ' framför
// text som börjar med = + - @ (formelinjektion).
//
// Anonym (fs.anonym !== false): ingen namnkolumn – bara "Svar 1, 2, …" – och
// raderna sorteras på innehållet, så att ordningen aldrig följer elevernas
// uid. Uid och namn läses aldrig i det läget.
// ============================================================================

import { fragetyp } from "./fragetyper.js";
import { harSvarat, rensaSvar } from "./fraga-modell.js";

export const SEP = ";";
const BOM = "﻿";

/** Ett fält: citeras vid ; , " CR LF eller blanktecken i kanten; formler oskadliggörs. */
export function csvFalt(v) {
  let s = v == null ? "" : String(v);
  if (typeof v === "string" && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[;,"\r\n]|^\s|\s$/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** Hela filen ur rader (listor av värden): BOM, semikolon, CRLF. */
export const csvText = (rader) => `${BOM}${rader.map((r) => r.map(csvFalt).join(SEP)).join("\r\n")}\r\n`;

/** Kolumnrubriken för fråga i: "1. Frågans text". */
export const fragaRubrik = (f, i) => `${i + 1}. ${f.text ?? ""}`;

/**
 * Resultatets CSV (§5.4 "Exportera").
 * @param {object} o
 * @param {object[]} o.fragor frågestundens fragor
 * @param {{ id: string, svar?: object }[]} o.svarDocs svarsdokumenten (id = elevens uid)
 * @param {boolean} o.anonym true = inga namn (standard för en frågestund)
 * @param {Record<string, string>} [o.namn] uid → elevens namn (bara med namn)
 * @returns {string}
 */
export function resultatCsv({ fragor, svarDocs, anonym, namn = {} }) {
  const fr = (fragor || []).filter((f) => fragetyp(f.typ));
  const celler = (svar) => {
    const r = rensaSvar(svar, fr);
    return fr.map((f) => fragetyp(f.typ).svarText(r[f.id], f));
  };
  const svarade = (svarDocs || []).filter((d) => d && harSvarat(d.svar, fr));
  // Cell för cell (A–Ö), så att ordningen bara beror på innehållet.
  const radOrdning = (a, b) => {
    for (let i = 0; i < a.length; i++) {
      const j = String(a[i]).localeCompare(String(b[i]), "sv");
      if (j) return j;
    }
    return 0;
  };
  const kropp = anonym
    ? svarade.map((d) => celler(d.svar)).sort(radOrdning).map((c, i) => [i + 1, ...c])
    : svarade.map((d) => [namn[d.id] || "Okänd elev", ...celler(d.svar)]).sort(radOrdning);
  return csvText([[anonym ? "Svar" : "Namn", ...fr.map(fragaRubrik)], ...kropp]);
}

/** Ett filnamn som alla system klarar: "Fredagsaktivitet – 4A.csv". */
export function csvFilnamn(titel, klassNamn) {
  const s = [titel, klassNamn].filter(Boolean).join(" – ").replace(/[\\/:*?"<>|\u0000-\u001f]+/g, " ").replace(/\s+/g, " ").trim();
  return `${Array.from(s).slice(0, 80).join("").trim() || "Fråga klassen"}.csv`;
}
