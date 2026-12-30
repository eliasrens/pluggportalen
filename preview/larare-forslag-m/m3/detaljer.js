// ============================================================================
// Skiss M3 – Med genvägar (issue 1005): det som visas till höger om listan, som i L2.
// Under 1 100 px visas det i stället för listan, med en väg tillbaka.
// ============================================================================

import { DAGAR, ELEVER, KLASSER, OMRADEN, elev, inteKlara, klass, laxor } from "../../larare-forslag/data.js";
import { sida } from "../../larare-forslag/sidor.js";
import { act, esc, fokusPa, ikon, knapp, lank, mer, popRad, reglage, skiss, sparat, stapel } from "../../larare-forslag/delar.js";
import * as I from "../../larare-forslag/innehall.js";
import { arPa, hittaSpel, lage } from "../../larare-forslag/spel.js";

export const byarPa = (S) => KLASSER.filter((k) => k.id !== S.klass && (S.val[`${S.klass}/by${k.id}`] ?? true)).length;

const topp = (titel, under, efter = "") => `<header class="detalj-topp"><div class="vaxer"><h2 id="detalj-h" tabindex="-1">${titel}</h2><p class="svag">${under}</p></div>${efter}</header>`;
const fakta = (rader) => `<dl class="fakta">${rader.map(([t, d]) => `<div><dt>${t}</dt><dd>${d}</dd></div>`).join("")}</dl>`;
const paRad = (S, nyckel, etikett, std, hjalp = "") => `<div class="falt pa-rad"><span>${etikett}${hjalp ? `<small>${hjalp}</small>` : ""}</span>${sparat(S, nyckel)}${reglage(S.val[nyckel] ?? std, "val", `${nyckel}|${std ? 1 : 0}`, etikett)}</div>`;

// --- Hem: en rad i Att göra, eller en klass ("k:4A") -------------------------------
/** Raden överst på Hem: det första som väntar på läraren, annars det som pågår. */
export const viktigastNu = (S) => { const alla = I.attGora(S); return alla.find((r) => !r.pagar) || alla[0] || null; };
/** Det valda på Hem. Försvinner raden väljs den översta. */
export function hemVal(S) {
  const alla = [viktigastNu(S)?.id, ...I.attGora(S).map((r) => r.id), ...I.synliga(S).map((k) => `k:${k.id}`)];
  return alla.includes(S.valt.hem) ? S.valt.hem : alla.find(Boolean) || null;
}
const klassFakta = (S, k, ovat = true) => fakta([
  ...(ovat ? [["Övat den här veckan", `${k.ovat} av 24`]] : []),
  ["Jobbar med", I.jobbarMed(k)],
  ["Fokusläge", fokusPa(S, k.id) ? `${k.fokus.mal} till ${k.fokus.till}` : "Av"],
  ["Veckoschema", k.schema ? "På" : "Av"],
]);
const tillKlass = (k) => `<div class="knappar">${["elever", "ser", "laxor"].map((id) => knapp(sida(id).namn, "tillklass", `${k.id}|${id}`, { attr: `aria-label="${sida(id).namn}, ${k.id}"` })).join("")}</div>`;
const inaktiva = (r) => r.text.split(/, | och /).map((n) => ELEVER[r.klass].find((e) => e.namn.split(" ")[0] === n)).filter(Boolean);

function hem(S) {
  const val = hemVal(S);
  if (!val) return `${topp("Alla klasser är dolda", "Visa dem igen för att se vad som väntar.")}<div class="knappar">${knapp("Visa alla", "visaklasser")}</div>`;
  if (val.startsWith("k:")) {
    const k = klass(val.slice(2)), gora = I.attGora(S).filter((r) => r.klass === k.id);
    return `${topp(`${k.ovat} av 24 har övat`, `Klass ${k.id}, den här veckan`)}${stapel(k.ovat)}
      <section>${klassFakta(S, k, false)}</section>
      <section><h3>Att göra i ${k.id}</h3>${gora.length ? `<ul class="rader sma">${gora.map((r) => `<li><span class="vaxer">${r.titel}</span></li>`).join("")}</ul>` : `<p class="svag">Inget just nu.</p>`}</section>
      <section><h3>Öppna för ${k.id}</h3>${tillKlass(k)}</section>
      <p class="sist">${knapp("Dölj klassen på Hem", "doljklass", k.id, { cls: "tyst" })}</p>`;
  }
  const r = I.attGora(S).find((x) => x.id === val), k = klass(r.klass);
  const om = `${r.pagar ? `<span class="pagar">Pågår nu</span> · ` : ""}${r.klass}`;
  return `${r.typ === "inaktiva"
    ? `${topp(r.titel, om)}<section><h3>Eleverna</h3><ul class="rader sma">${inaktiva(r).map((e) => `<li><span class="vaxer">${esc(e.namn)}</span>${knapp("Öppna", "tillelev", `${r.klass}|${e.id}`, { cls: "lankknapp", attr: `aria-label="Öppna ${esc(e.namn)}"` })}</li>`).join("")}</ul></section>`
    : `${topp(r.titel, `${om} · ${r.text}`)}<div class="knappar">${I.attKnapp(r, S.smalt)}</div>`}
    <section><h3>Om ${k.id}</h3>${klassFakta(S, k)}${tillKlass(k)}</section>`;
}

// --- Elever -------------------------------------------------------------------------
const NIVA = Array.from({ length: 10 }, (_, i) => i + 1);
function elever(S) {
  const e = elev(S.klass, S.valt.elever);
  if (!e) return "";
  const n = `${S.klass}/${e.id}`, klassPa = arPa(S, "matchdagen"), pa = I.harMatchdagen(S, e) || klassPa, fornamn = esc(e.namn.split(" ")[0]);
  const fler = mer(S, "detalj-mer", `Fler val för ${e.namn}`, ["Ändra namn och avatar", ...(pa ? ["Återställ lagnamn"] : []), "Ta ur klassen"].map((t) => popRad(t, { v: `${t}: ${e.namn}` })).join("")
    + popRad("Ta bort konto", { fara: true, v: `Ta bort konto: ${e.namn}` }));
  return `${topp(esc(e.namn), `Elev i ${S.klass} · ${lank("hur", `Se hur det går för ${fornamn}`, "textlank")}`, fler)}
    <section><h3>Inloggning och mynt</h3>${fakta([["Användarnamn", `<code>${e.anv}</code>`], ["Lösenord", I.losen(S, e)], ["Mynt", I.mynt(S, e)]])}
      <div class="knappar">${["Byt lösenord", "Skriv ut kort", "Ge mynt"].map((t) => skiss(t, { v: `${t}: ${e.namn}` })).join("")}</div></section>
    <section><h3>Nivåer i resorna</h3>${I.valj(S, `${n}/las`, "Läsresan", NIVA, e.las)}${I.valj(S, `${n}/ekv`, "Ekvationsresan", NIVA, e.ekv)}</section>
    <section><h3>Anpassningar</h3>${paRad(S, `${n}/matchdagen`, "Matchdagen", e.matchdagen, klassPa ? "Är redan på för hela klassen" : "Klasskamraterna ser den inte")}
      ${pa ? `${I.valj(S, `${n}/fragor`, "Frågor", ["Samma som Plugga", "Välj områden själv"], "Samma som Plugga")}${I.valj(S, `${n}/svar`, "Svarssätt", ["Flerval", "Skriv själv"], "Flerval")}
      ${I.valj(S, `${n}/klocka`, "Klocka på frågorna", ["Av", "20 sekunder", "30 sekunder"], "Av")}${I.valj(S, `${n}/paus`, "Påminnelse om paus", ["Av", "30 minuter", "60 minuter"], "60 minuter")}
      ${paRad(S, `${n}/lugnt`, "Lugnt läge", false, "Färre effekter och ingen jublande publik")}` : ""}</section>`;
}

// --- Vad eleverna ser ------------------------------------------------------------------
/** Fliken Områden: det eleverna får se med de områden som är ikryssade just nu. */
function omraden(S) {
  const valda = S.utkast ?? klass(S.klass).omraden, L = OMRADEN.filter((o) => !valda.length || valda.includes(o.id));
  return `${topp("Det här ser eleverna", `${S.klass} · ${valda.length ? `${L.length} av ${OMRADEN.length} områden` : "alla områden, för inget är ikryssat"}${S.utkast ? ", när du har sparat" : ""}`)}
    <section><ul class="rader sma">${L.map((o) => `<li><span class="vaxer">${o.namn}</span><span class="svag">${o.amne}</span></li>`).join("")}</ul></section>`;
}
function ser(S) {
  if (S.flik === "omraden") return omraden(S);
  if (S.valt.ser === "byar") {
    return `${topp("Byar att besöka", `${byarPa(S)} av ${KLASSER.length - 1} på för ${S.klass}`)}
      <section>${KLASSER.filter((k) => k.id !== S.klass).map((k) => paRad(S, `${S.klass}/by${k.id}`, `Byn i ${k.id}`, true)).join("")}</section>`;
  }
  const x = hittaSpel(S.valt.ser), pa = arPa(S, x.id);
  return `${topp(`${I.spelNamn(x)}${x.namn}`, x.text)}
    <p class="tillstand ${pa ? "pa" : ""}">${ikon(pa ? "check" : "x", 16)}${pa ? "På" : "Av"} i ${S.klass}${pa && x.spel ? `, på ${lage(S, x)}` : ""}</p>
    <section>${I.spelInst(S, x.id)}</section>`;
}

// --- Läxor --------------------------------------------------------------------------------
function laxa(S) {
  if (S.valt.laxor === "aldre") return `${topp("Äldre läxor", `${I.ALDRE.length} läxor`)}<section><ul class="rader sma">${I.ALDRE.map((t) => `<li><span class="vaxer">${t}</span><span class="svag">december</span></li>`).join("")}</ul></section>`;
  const l = laxor(S.klass).find((x) => x.id === S.valt.laxor), kvar = l.syns ? [] : inteKlara(S.klass, l);
  return `${topp(l.titel, `${l.amne} · till ${DAGAR[l.dag].toLowerCase()} ${l.datum}`)}
    <div class="knappar">${I.laxKnappar(l)}${mer(S, "detalj-mer", `Fler val för ${l.titel}`, ["Kopiera till annan klass", "Arkivera"].map((t) => popRad(t, { v: `${t}: ${l.titel}` })).join("") + popRad("Radera", { fara: true, v: `Radera: ${l.titel}` }))}</div>
    <section>${fakta([["Bilagor", l.bilagor.join(", ")], l.syns ? ["Eleverna ser läxan", `från ${l.syns.replace("Syns från ", "")}`] : ["Klara", `${l.klara} av 24`]])}${l.syns ? "" : stapel(l.klara)}</section>
    ${l.syns ? "" : `<section><h3>Inte klara än</h3>${kvar.length ? `<ul class="kvar">${kvar.map((n) => `<li>${n}</li>`).join("")}</ul>` : `<p class="svag">Alla är klara.</p>`}</section>`}`;
}

const VYER = { hem, elever, ser, laxor: laxa };
/** Nyckeln till det valda på sidan: håller isär rullningen när valet byts. */
export const valtNu = (S) => (S.sida === "hem" ? hemVal(S) : S.valt[S.sida]);

export function detalj(S) {
  const inre = VYER[S.sida]?.(S);
  return inre ? `<section class="detalj" aria-labelledby="detalj-h" data-rull="detalj-${S.klass}-${esc(valtNu(S))}">
    <button type="button" class="tillbaka" ${act("tillbaka")}>${ikon("chev", 20)}<span>Tillbaka till ${S.smalt ? sida(S.sida).namn : "listan"}</span></button>${inre}</section>` : "";
}
