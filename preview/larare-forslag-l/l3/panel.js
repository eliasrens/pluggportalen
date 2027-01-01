// ============================================================================
// Skiss L3 – Luftig med en sak i taget (#1001): elevens panel från höger.
// Allt om eleven ligger i fyra namngivna delar, och bara en är öppen åt gången.
// Valen som låg i menyn ⋯ på elevens rad i A1 finns här i stället.
// ============================================================================

import { elev } from "../../larare-forslag/data.js";
import { act, esc, ikon, lank, reglage, skiss, sparat } from "../../larare-forslag/delar.js";
import * as I from "../../larare-forslag/innehall.js";
import { arPa } from "../../larare-forslag/spel.js";
import { veck } from "./vyer.js";

const NIVA = Array.from({ length: 10 }, (_, i) => i + 1);
const paRad = (S, nyckel, etikett, std, hjalp) => `<div class="falt pa-rad"><span>${etikett}<small>${hjalp}</small></span>${sparat(S, nyckel)}${reglage(S.val[nyckel] ?? std, "val", `${nyckel}|${std ? 1 : 0}`, etikett)}</div>`;

function elevPanel(S, e) {
  const n = `${S.klass}/${e.id}`, klassPa = arPa(S, "matchdagen"), pa = I.harMatchdagen(S, e) || klassPa;
  const niva = (k, std) => S.val[`${n}/${k}`] ?? std;
  const knappar = (L) => L.map((t) => skiss(t, { v: `${t}: ${e.namn}` })).join("");
  return `<aside class="panel" role="dialog" aria-labelledby="panel-h">
    <header class="panel-topp"><div><h2 id="panel-h" tabindex="-1">${esc(e.namn)}</h2><p class="svag">Elev i ${S.klass}</p></div>
      <button type="button" class="ikonknapp" ${act("stang")} aria-label="Stäng panelen">${ikon("x", 22)}</button></header>
    <ul class="rader">${veck(S, "elev:inloggning", { titel: "Inloggning", text: "Användarnamn, lösenord och kort" }, () => `<dl class="fakta"><div><dt>Användarnamn</dt><dd><code>${e.anv}</code></dd></div><div><dt>Lösenord</dt><dd>${I.losen(S, e)}</dd></div></dl>
      <div class="knappar">${knappar(["Byt lösenord", "Skriv ut inloggningskort"])}</div>`)}
    ${veck(S, "elev:anpassningar", { titel: "Anpassningar", text: pa ? "Matchdagen är på" : "Inga" }, () => `${paRad(S, `${n}/matchdagen`, "Matchdagen", e.matchdagen, klassPa ? "Är redan på för hela klassen" : "Klasskamraterna ser den inte")}
      ${pa ? `${I.valj(S, `${n}/fragor`, "Frågor", ["Samma som Plugga", "Välj områden själv"], "Samma som Plugga")}${I.valj(S, `${n}/svar`, "Svarssätt", ["Flerval", "Skriv själv"], "Flerval")}
      ${I.valj(S, `${n}/klocka`, "Klocka på frågorna", ["Av", "20 sekunder", "30 sekunder"], "Av")}${I.valj(S, `${n}/paus`, "Påminnelse om paus", ["Av", "30 minuter", "60 minuter"], "60 minuter")}
      ${paRad(S, `${n}/lugnt`, "Lugnt läge", false, "Färre effekter och ingen jublande publik")}<div class="knappar">${knappar(["Återställ lagnamn"])}</div>` : ""}`)}
    ${veck(S, "elev:nivaer", { titel: "Nivåer i resorna", text: `Läsresan ${niva("las", e.las)}, Ekvationsresan ${niva("ekv", e.ekv)}` }, () => `${I.valj(S, `${n}/las`, "Läsresan", NIVA, e.las)}${I.valj(S, `${n}/ekv`, "Ekvationsresan", NIVA, e.ekv)}`)}
    ${veck(S, "elev:konto", { titel: "Mynt och konto", text: "Ge mynt, ändra namn, ta ur klassen" }, () => `<dl class="fakta"><div><dt>Mynt</dt><dd>${I.mynt(S, e)}</dd></div></dl>
      <div class="knappar">${knappar(["Ge mynt", "Ändra namn och avatar", "Ta ur klassen"])}${skiss("Ta bort konto", { v: `Ta bort konto: ${e.namn}`, cls: "fara" })}</div>`)}</ul>
    <p class="panel-lank">${lank("hur", `Se hur det går för ${esc(e.namn.split(" ")[0])}`, "textlank")}</p></aside>`;
}

export function panel(S) {
  const e = S.sida === "elever" && S.elev && elev(S.klass, S.elev);
  return e ? elevPanel(S, e) : "";
}
