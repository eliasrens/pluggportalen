// ============================================================================
// Variant A1 – Luftig (#987): panelen från höger. Den visar en elev, eller vad
// som hamnar på en sida i menyn som inte är ritad i skissen. Då ligger adressen
// kvar på sidan bakom, eftersom avtalet bara känner de fyra ritade sidorna.
// ============================================================================

import { elev } from "../../larare-forslag/data.js";
import { sida } from "../../larare-forslag/sidor.js";
import { act, esc, ikon, lank, reglage, skiss, sparat } from "../../larare-forslag/delar.js";
import * as I from "../../larare-forslag/innehall.js";
import { arPa } from "../../larare-forslag/spel.js";
import { veck } from "./vyer.js";

const NIVA = Array.from({ length: 10 }, (_, i) => i + 1);
const paRad = (S, nyckel, etikett, std, hjalp) => `<div class="falt pa-rad"><span>${etikett}<small>${hjalp}</small></span>${sparat(S, nyckel)}${reglage(S.val[nyckel] ?? std, "val", `${nyckel}|${std ? 1 : 0}`, etikett)}</div>`;

const ram = (titel, under, inre) => `<aside class="panel" role="dialog" aria-labelledby="panel-h">
  <header class="panel-topp"><div><h2 id="panel-h" tabindex="-1">${esc(titel)}</h2><p class="svag">${under}</p></div>
    <button type="button" class="ikonknapp" ${act("stang")} aria-label="Stäng panelen">${ikon("x", 22)}</button></header>${inre}</aside>`;

function elevPanel(S, e) {
  const n = `${S.klass}/${e.id}`, klassPa = arPa(S, "matchdagen"), pa = I.harMatchdagen(S, e) || klassPa;
  const niva = (k, std) => S.val[`${n}/${k}`] ?? std;
  return ram(e.namn, `Elev i ${S.klass}`, `<section><h3>Inloggning</h3>
      <dl class="fakta"><div><dt>Användarnamn</dt><dd><code>${e.anv}</code></dd></div><div><dt>Lösenord</dt><dd>${I.losen(S, e)}</dd></div></dl>
      <div class="knappar">${skiss("Byt lösenord", { v: `Byt lösenord: ${e.namn}` })}${skiss("Skriv ut kort", { v: `Skriv ut inloggningskort: ${e.namn}` })}</div></section>
    <ul class="rader">${veck(S, "elev:anpassningar", { titel: "Anpassningar", text: pa ? "Matchdagen är på" : "Inga" }, () => `${paRad(S, `${n}/matchdagen`, "Matchdagen", e.matchdagen, klassPa ? "Är redan på för hela klassen" : "Klasskamraterna ser den inte")}
      ${pa ? `${I.valj(S, `${n}/fragor`, "Frågor", ["Samma som Plugga", "Välj områden själv"], "Samma som Plugga")}${I.valj(S, `${n}/svar`, "Svarssätt", ["Flerval", "Skriv själv"], "Flerval")}
      ${I.valj(S, `${n}/klocka`, "Klocka på frågorna", ["Av", "20 sekunder", "30 sekunder"], "Av")}${I.valj(S, `${n}/paus`, "Påminnelse om paus", ["Av", "30 minuter", "60 minuter"], "60 minuter")}
      ${paRad(S, `${n}/lugnt`, "Lugnt läge", false, "Färre effekter och ingen jublande publik")}<div class="knappar">${skiss("Återställ lagnamn")}</div>` : ""}`)}
    ${veck(S, "elev:nivaer", { titel: "Nivåer i resorna", text: `Läsresan ${niva("las", e.las)}, Ekvationsresan ${niva("ekv", e.ekv)}` }, () => `${I.valj(S, `${n}/las`, "Läsresan", NIVA, e.las)}${I.valj(S, `${n}/ekv`, "Ekvationsresan", NIVA, e.ekv)}`)}
    ${veck(S, "elev:konto", { titel: "Mynt och konto", text: "Ge mynt, ändra namn, ta ur klassen" }, () => `<dl class="fakta"><div><dt>Mynt</dt><dd>${I.mynt(S, e)}</dd></div></dl>
      <div class="knappar">${["Ge mynt", "Ändra namn och avatar", "Ta ur klassen"].map((t) => skiss(t, { v: `${t}: ${e.namn}` })).join("")}${skiss("Ta bort konto", { v: `Ta bort konto: ${e.namn}`, cls: "fara" })}</div>`)}</ul>
    <p class="panel-lank">${lank("hur", `Se hur det går för ${esc(e.namn.split(" ")[0])}`, "textlank")}</p>`);
}

/** Sidorna som inte är ritade säger vad som hamnar där, så att menyns ordning går att bedöma. */
const infoPanel = (S, s) => ram(s.namn, "Inte ritad i skissen", `<section><h3>Här hamnar</h3><ul class="hamnar">${s.har.map((h) => `<li>${esc(h)}</li>`).join("")}</ul></section>`);

export function panel(S) {
  if (S.info) return infoPanel(S, sida(S.info));
  const e = S.sida === "elever" && S.elev && elev(S.klass, S.elev);
  return e ? elevPanel(S, e) : "";
}
