// ============================================================================
// Lärarsidan, förslag (#986): innehållet som är lika i alla tre förslagen –
// elevpanelen, inställningarna per spel, områdena, Att göra och läxornas val.
// Förslagen (a.js, b.js, c.js) bestämmer var det ligger och hur det ser ut.
// ============================================================================

import { ATT_GORA, ELEVER, KLASSER, OMRADEN, elev, inteKlara, klass, klassOmraden } from "./data.js";
import { act, esc, ikon, knapp, lank, mer, popRad, reglage, skiss, sparat } from "./delar.js";
import { arPa, hittaSpel, spelOmraden, syns } from "./spel.js";

// --- Fält som sparas direkt -------------------------------------------------------
const varde = (S, nyckel, std) => S.val[nyckel] ?? std;
export const valj = (S, nyckel, etikett, val, std) => `<label class="falt" data-rad><span>${etikett}</span>
  <select data-val="${esc(nyckel)}">${val.map((v) => `<option${String(varde(S, nyckel, std)) === String(v) ? " selected" : ""}>${v}</option>`).join("")}</select>${sparat(S, nyckel)}</label>`;
const radio = (S, nyckel, etikett, val, std) => `<fieldset class="falt val" data-rad><legend>${etikett}</legend>${val.map((v) =>
  `<label><input type="radio" name="${esc(nyckel)}" value="${esc(v)}" data-val="${esc(nyckel)}"${varde(S, nyckel, std) === v ? " checked" : ""} /><span>${v}</span></label>`).join("")}${sparat(S, nyckel)}</fieldset>`;
const paRad = (S, nyckel, etikett, std, hjalp = "") => `<div class="falt pa-rad"><span>${etikett}${hjalp ? `<small>${hjalp}</small>` : ""}</span>
  ${sparat(S, nyckel)}${reglage(S.val[nyckel] ?? std, "val", `${nyckel}|${std ? 1 : 0}`, etikett)}</div>`;

// --- Hem --------------------------------------------------------------------------
export const attGora = (S) => ATT_GORA.filter((r) => !(r.typ === "fokus" && S.fokusAv.has(r.klass)) && !S.doldaKlasser.has(r.klass));
/** Knappen på en rad i Att göra. `huvud` = vyns enda gröna knapp. */
export const attKnapp = (r, huvud = false) => {
  const o = { cls: huvud ? "huvudknapp" : "", attr: `aria-label="${r.knapp}: ${esc(r.titel)}, ${r.klass}"` };
  if (r.typ === "fokus") return knapp(r.knapp, "fokusav", r.klass, o);
  if (r.typ === "inaktiva") return knapp(r.knapp, "tillelever", r.klass, o);
  return skiss(r.knapp, { ...o, v: `${r.knapp}: ${r.titel}, ${r.klass}` });
};
export const klassMeny = (S, k) => mer(S, `kort-${k.id}`, `Fler val för ${k.id}`, popRad("Dölj den här på Hem", { a: "doljklass", v: k.id }));
export const synliga = (S) => KLASSER.filter((k) => !S.doldaKlasser.has(k.id));
export const doldaRad = (S) => (S.doldaKlasser.size ? `<p class="svag dolda">${S.doldaKlasser.size} ${S.doldaKlasser.size === 1 ? "klass är dold" : "klasser är dolda"}. ${knapp("Visa alla", "visaklasser", "", { cls: "lankknapp" })}</p>` : "");
export const jobbarMed = (k) => klassOmraden(k.id).map((o) => o.namn).join(", ");

// --- Elever -------------------------------------------------------------------------
export const elevLista = (S) => {
  const q = S.filter.trim().toLowerCase();
  return ELEVER[S.klass].filter((e) => !q || e.namn.toLowerCase().includes(q) || e.anv.includes(q));
};
export const elevVerktyg = (S) => S.valjer
  ? `<div class="verktyg valjer"><b>${S.valda.size} valda</b>${knapp("Välj alla", "valjalla")}${knapp("Slå på Matchdagen", "massa", "1", { attr: S.valda.size ? "" : "disabled" })}${knapp("Slå av Matchdagen", "massa", "0", { attr: S.valda.size ? "" : "disabled" })}${knapp("Klar", "valjer", "", { cls: "tyst" })}</div>`
  : `<div class="verktyg"><label class="filter">${ikon("search", 16)}<input id="filter" type="text" value="${esc(S.filter)}" placeholder="Sök elev i ${S.klass}" aria-label="Sök elev i ${S.klass}" /></label>
    ${skiss("Skriv ut inloggningskort", { ik: "printer" })}${skiss("Hela klassen", { v: "Anpassningar för hela klassen", attr: 'title="Anpassningar för hela klassen"' })}${knapp("Välj flera", "valjer")}${skiss("Ge klassen mynt")}</div>`;
export const losen = (S, e) => (S.losen.has(e.id) ? `<code>${e.losen}</code>` : knapp("Visa", "losen", e.id, { cls: "lankknapp", attr: `aria-label="Visa lösenordet för ${esc(e.namn)}"` }));
export const mynt = (S, e) => (S.mynt.has(e.id) ? `<span class="tal">${e.mynt}</span>` : knapp("Visa", "mynt", e.id, { cls: "lankknapp", attr: `aria-label="Visa mynt för ${esc(e.namn)}"` }));
export const harMatchdagen = (S, e) => S.val[`${S.klass}/${e.id}/matchdagen`] ?? e.matchdagen;
export const elevMeny = (S, e) => mer(S, `elev-${e.id}`, `Fler val för ${e.namn}`,
  ["Byt lösenord", "Ändra namn och avatar", "Ge mynt", "Ta ur klassen"].map((t) => popRad(t, { v: `${t}: ${e.namn}` })).join("") + popRad("Ta bort konto", { fara: true, v: `Ta bort konto: ${e.namn}` }));
export const elevKryss = (S, e) => (S.valjer ? `<input type="checkbox" class="kryss" data-valjelev="${e.id}" aria-label="Välj ${esc(e.namn)}"${S.valda.has(e.id) ? " checked" : ""} />` : "");

const NIVA = Array.from({ length: 10 }, (_, i) => i + 1);
/** Panelen från höger: inloggning, anpassningar och nivåer på ett ställe (§3.1). */
export function elevPanel(S) {
  const e = S.elev && elev(S.klass, S.elev);
  if (!e) return "";
  const n = `${S.klass}/${e.id}`, pa = harMatchdagen(S, e);
  return `<aside class="panel" role="dialog" aria-labelledby="panel-h">
    <header class="panel-topp"><div><h2 id="panel-h" tabindex="-1">${esc(e.namn)}</h2><p class="svag">Elev i ${S.klass}</p></div>
      <button type="button" class="ikonknapp" ${act("stang")} aria-label="Stäng panelen">${ikon("x", 20)}</button></header>
    <section><h3>Inloggning</h3>
      <dl class="fakta"><div><dt>Användarnamn</dt><dd><code>${e.anv}</code></dd></div><div><dt>Lösenord</dt><dd>${losen(S, e)}</dd></div></dl>
      <div class="knappar">${skiss("Byt lösenord", { v: `Byt lösenord: ${e.namn}` })}${skiss("Skriv ut kort", { v: `Skriv ut inloggningskort: ${e.namn}` })}</div></section>
    <section><h3>Anpassningar</h3>
      ${paRad(S, `${n}/matchdagen`, "Matchdagen", e.matchdagen, arPa(S, "matchdagen") ? "Är redan på för hela klassen" : "Klasskamraterna ser den inte")}
      ${pa || arPa(S, "matchdagen") ? `${valj(S, `${n}/fragor`, "Frågor", ["Samma som Plugga", "Välj områden själv"], "Samma som Plugga")}
      ${valj(S, `${n}/svar`, "Svarssätt", ["Flerval", "Skriv själv"], "Flerval")}${valj(S, `${n}/klocka`, "Klocka på frågorna", ["Av", "20 sekunder", "30 sekunder"], "Av")}
      ${valj(S, `${n}/paus`, "Påminnelse om paus", ["Av", "30 minuter", "60 minuter"], "60 minuter")}
      ${paRad(S, `${n}/lugnt`, "Lugnt läge", false, "Färre effekter och ingen jublande publik")}
      <div class="knappar">${skiss("Återställ lagnamn")}</div>` : ""}</section>
    <section><h3>Nivåer i resorna</h3>
      ${valj(S, `${n}/las`, "Läsresan", NIVA, e.las)}${valj(S, `${n}/ekv`, "Ekvationsresan", NIVA, e.ekv)}
      <p class="svag">${lank("hur", `Se hur det går för ${esc(e.namn.split(" ")[0])}`, "textlank")}</p></section>
    <section><h3>Konto</h3>
      <dl class="fakta"><div><dt>Mynt</dt><dd>${mynt(S, e)}</dd></div></dl>
      <div class="knappar">${skiss("Ge mynt")}${skiss("Ändra namn och avatar")}${skiss("Ta ur klassen")}${skiss("Ta bort konto", { cls: "fara" })}</div></section>
  </aside>`;
}

// --- Vad eleverna ser ----------------------------------------------------------------
export const spelNamn = (x) => `<span class="spelikon" aria-hidden="true">${x.ikon}</span>`;
/** På/av för raden. Ett spel i Plugga slås på/av på alla klassens områden på en gång. */
export const spelReglage = (S, x) => reglage(arPa(S, x.id), "pa", x.id, `${x.namn} för ${S.klass}`);

const partier = [["Alva", "Hugo"], ["Leo", "Saga"]];
const INST = {
  plugga: (S) => `<p>${S.klass} jobbar med ${jobbarMed(klass(S.klass))}.</p><div class="knappar">${knapp("Välj områden", "flik", "omraden")}</div>`,
  lasresan: (S) => `${valj(S, `${S.klass}/startlas`, "Klassens startnivå", NIVA, 3)}<div class="knappar">${skiss("Ändra nivå för hela klassen")}</div>`,
  ekvationsresan: (S) => `${valj(S, `${S.klass}/startekv`, "Klassens startnivå", NIVA, 1)}<div class="knappar">${skiss("Ändra nivå för hela klassen")}</div>`,
  shop: () => `<p class="svag">Shoppen har inga inställningar, bara på och av.</p>`,
  hittaratt: () => `<p class="svag">Hitta rätt! har inga inställningar för klassen, bara på och av.</p>`,
  brakresan: (S) => `<p>2 elever har en rekommenderad övning just nu.</p><div class="knappar">${skiss("Ge en rekommendation")}</div>`,
  schack: (S) => `${paRad(S, `${S.klass}/topplista`, "Visa topplistan för eleverna", true)}
    <div class="parti"><h4>Pågående partier</h4>${partier.map(([a, b]) => `<div class="partirad"><span>${a} mot ${b}</span>${skiss("Titta", { v: `Titta på ${a} mot ${b}`, cls: "lankknapp" })}${skiss("Avsluta", { v: `Avsluta partiet ${a} mot ${b}`, cls: "lankknapp fara" })}</div>`).join("")}</div>
    <div class="knappar">${skiss("Nollställ topplistan", { cls: "fara" })}</div>`,
  matchdagen: (S) => `${radio(S, `${S.klass}/mdfragor`, "Frågor", ["Samma som Plugga", "Välj områden själv"], "Samma som Plugga")}
    ${radio(S, `${S.klass}/mdsvar`, "Svarssätt", ["Flerval", "Skriv själv"], "Flerval")}${valj(S, `${S.klass}/mdklocka`, "Klocka på frågorna", ["Av", "20 sekunder", "30 sekunder"], "Av")}
    ${valj(S, `${S.klass}/mdpaus`, "Påminnelse om paus", ["Av", "30 minuter", "60 minuter"], "60 minuter")}${paRad(S, `${S.klass}/mdlugnt`, "Lugnt läge", false, "Färre effekter och ingen jublande publik")}`,
};
const PROVA = ["lasresan", "ekvationsresan", "brakresan", "schack", "hittaratt"];
const RESULTAT = ["plugga", "lasresan", "ekvationsresan", "brakresan", "schack", "matchdagen"];

/** Allt som går att ställa in för ett spel i den valda klassen, plus Se resultat och Prova själv. */
export function spelInst(S, id) {
  const x = hittaSpel(id);
  let inre;
  if (x.spel) {
    const omr = spelOmraden(S.klass, x);
    inre = omr.length ? `<h4>Visa på</h4>${omr.map((o) => `<div class="falt pa-rad"><span>${o.namn}</span>${sparat(S, `${id}/${o.id}`)}${reglage(syns(S, id, o.id), "omr", `${id}|${o.id}`, `${x.namn} på ${o.namn}`)}</div>`).join("")}`
      : `<p class="svag">Inget av områdena i ${S.klass} har innehåll för ${x.namn}.</p>`;
    if (id === "havshoppet") inre += `<p class="svag">Elevens bästa i varje område finns under Per område i Hur går det?</p>`;
  } else {
    inre = (INST[id] || (() => `<p class="svag">Inga inställningar för klassen, bara på och av.</p>`))(S);
  }
  const res = x.spel || RESULTAT.includes(id), prova = PROVA.includes(id);
  return `<div class="inst">${inre}${res || prova ? `<p class="instlankar">${res ? lank("hur", "Se resultat", "textlank") : ""}${prova ? lank("spel", "Prova själv", "textlank") : ""}</p>` : ""}</div>`;
}

export const byar = (S) => `<details class="byar"><summary>Byar som ${S.klass} kan besöka <span class="svag">3 av 3</span></summary>${KLASSER.filter((k) => k.id !== S.klass).map((k) =>
  paRad(S, `${S.klass}/by${k.id}`, `Byn i ${k.id}`, true)).join("")}</details>`;

/** Fliken Områden: kryssa flera och spara (§6: listor har en Spara-knapp). */
export function omradenVy(S) {
  const valda = S.utkast ?? klass(S.klass).omraden;
  const andrat = !!S.utkast;
  return `<div class="omraden"><p class="svag">Eleverna i ${S.klass} ser bara områdena du kryssar i. Kryssar du inte i något ser de allt.</p>
    ${[...new Set(OMRADEN.map((o) => o.amne))].map((amne) => `<fieldset><legend>${amne}</legend>${OMRADEN.filter((o) => o.amne === amne).map((o) =>
      `<label class="kryssrad"><input type="checkbox" class="kryss" data-omrade="${o.id}"${valda.includes(o.id) ? " checked" : ""} /><span>${o.namn}</span></label>`).join("")}</fieldset>`).join("")}
    ${andrat ? `<div class="osparat" role="status"><span>Du har ändringar som inte är sparade</span>${knapp("Spara", "sparaomr", "", { cls: "huvudknapp" })}${knapp("Ångra", "angraomr", "", { cls: "tyst" })}</div>` : sparat(S, "omraden")}</div>`;
}

// --- Läxor ------------------------------------------------------------------------------
export const laxMeny = (S, l) => mer(S, `laxa-${l.id}`, `Fler val för ${l.titel}`,
  ["Kopiera till annan klass", "Arkivera"].map((t) => popRad(t, { v: `${t}: ${l.titel}` })).join("") + popRad("Radera", { fara: true, v: `Radera: ${l.titel}` }));
export const laxKnappar = (l) => skiss("Redigera", { v: `Redigera: ${l.titel}`, attr: `aria-label="Redigera ${esc(l.titel)}"` }) + skiss("Visa på tavlan", { v: `Visa på tavlan: ${l.titel}`, attr: `aria-label="Visa ${esc(l.titel)} på tavlan"` });
export const klaraKnapp = (S, l) => (l.syns ? `<span class="svag">${l.syns}</span>`
  : `<button type="button" class="klara" ${act("klara", l.id)} aria-expanded="${S.klara === l.id}"><b>${l.klara} av 24</b> klara${ikon("chev", 14)}</button>`);
export const klaraLista = (S, l) => (S.klara === l.id ? `<p class="inteklara">${l.klara === 24 ? "Alla är klara." : `Inte klara än: ${inteKlara(S.klass, l).join(", ")}.`}</p>` : "");
export const laxNya = () => skiss("Läsläxa", { ik: "book", v: "Ny läxa från mallen Läsläxa", attr: 'title="Ny läxa från en mall"' }) + skiss("Ny läxa", { ik: "plus", cls: "huvudknapp" });
export const ALDRE = ["Läsläxa: kapitel 1", "Glosor: At school", "Gångertabellen 5"];
export const aldre = (inre = "") => `<details class="aldre"><summary>Äldre läxor <span class="svag">${ALDRE.length + (inre ? 2 : 0)}</span></summary>${inre}<ul>${ALDRE.map((t) => `<li>${t}<span class="svag">december</span></li>`).join("")}</ul></details>`;
