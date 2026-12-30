// ============================================================================
// Skiss M3 – Med genvägar (issue 1005): menyn. Den är L3:s: klassraden överst,
// gruppernas rubriker syns alltid och bara en grupp är öppen. Nytt är lärarens
// egna genvägar överst, högst fyra, som väljs med stjärnan vid varje sida.
// ============================================================================

import { GRUPPER, sida } from "../../larare-forslag/sidor.js";
import { act, fokusPa, ikon, klassMarken, klassRader, lank, popup, profil, sok } from "../../larare-forslag/delar.js";

export const MAX_GENVAGAR = 4;

const STJARNA = "M12 3.8l2.5 5.2 5.7.8-4.1 4 1 5.7L12 16.8l-5.1 2.7 1-5.7-4.1-4 5.7-.8z";
const stjarna = (S, s) => {
  const vald = S.genvagar.includes(s.id);
  return `<button type="button" class="stjarna" ${act("stjarna", s.id)} aria-pressed="${vald}" aria-label="Genväg till ${s.namn}" title="${vald ? "Ta bort genvägen" : "Lägg till som genväg"}"><svg class="ik" width="16" height="16" viewBox="0 0 24 24" fill="${vald ? "currentColor" : "none"}" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="${STJARNA}"/></svg></button>`;
};
const marke = (n) => (n ? `<span class="antal">${n} att rätta</span>` : "");
/** En sida i menyn. Raden är likadan bland genvägarna som i sin grupp, så att det syns att det är samma sida. */
const rad = (S, s) => `<div class="menyrad">${lank(s.id, `${ikon(s.ikon, 18)}<span class="namn">${s.namn}</span>${marke(s.marke)}`, "menyval", s.id === S.sida)}${stjarna(S, s)}</div>`;

const genvagar = (S) => {
  const n = S.genvagar.length;
  return `<div class="genvagar" role="group" aria-labelledby="genvagar-h"><h2 id="genvagar-h">Genvägar${n ? `<span class="${S.fullt ? "fullt" : ""}">${n} av ${MAX_GENVAGAR}</span>` : ""}</h2>
    ${n ? S.genvagar.map((id) => rad(S, sida(id))).join("") : `<p tabindex="-1">Stjärnmärk en sida så syns den här.</p>`}</div>`;
};
/** Rubriken är en knapp. Är gruppen stängd står det som väntar i den kvar på rubriken, om det inte redan syns bland genvägarna. */
function grupp(S, g) {
  if (!g.namn) return `<div class="grupp">${g.sidor.map((s) => rad(S, s)).join("")}</div>`;
  const oppen = S.grupp === g.id, har = g.sidor.some((s) => s.id === S.sida);
  const vantar = g.sidor.reduce((n, s) => n + (S.genvagar.includes(s.id) ? 0 : s.marke || 0), 0);
  return `<div class="grupp ${oppen ? "oppen" : ""} ${har ? "har" : ""}"><h2><button type="button" class="gruppknapp" ${act("grupp", g.id)} aria-expanded="${oppen}"><span class="namn">${g.namn}${har && !oppen ? `<span class="sr">, du är här</span>` : ""}</span>${oppen ? "" : marke(vantar)}${ikon("chev", 16)}</button></h2>
    ${oppen ? `<div class="gruppsidor" role="group" aria-label="${g.namn}">${g.sidor.map((s) => rad(S, s)).join("")}</div>` : ""}</div>`;
}

const klassnamn = (S) => `Vald klass: ${S.klass}${fokusPa(S, S.klass) ? ", fokusläget är på" : ""}${S.k.schema ? ", veckoschemat är på" : ""}. Byt klass`;
/** Klassraden ligger utanför grupperna, så att vald klass alltid syns. Samma textstorlek som menyns rader. */
const klassval = (S) => popup(S, "klass", `${ikon("users", 18)}<span class="klassval-ord">Klass</span><b>${S.klass}</b>${klassMarken(S, S.k)}<span class="byt">Byt</span>${ikon("chev", 16)}`, klassRader(S), { cls: "klassval", namn: klassnamn(S), lista: "bred" });

export const meny = (S) => `<nav class="meny ${S.meny ? "utfalld" : ""}" aria-label="Lärarsidan" id="meny">
  ${sok()}<button type="button" class="sokknapp ikonknapp" ${act("meny", "sok")} aria-label="Sök">${ikon("search", 20)}</button>
  ${klassval(S)}
  <div class="menyrull" data-rull="meny">${genvagar(S)}<div class="menylista" data-rull="menylista">${GRUPPER.map((g) => grupp(S, g)).join("")}</div></div>
  ${profil(S, "profil", "upp")}</nav>`;

/** Raden överst i mobilen: menyknappen och vald klass. */
export const mobilrad = (S) => `<div class="mobil"><button type="button" class="ikonknapp" ${act("meny")} aria-expanded="${S.meny}" aria-controls="meny" aria-label="Meny">${ikon("menu", 24)}</button><span class="vaxer">Pluggporten</span>
  ${popup(S, "mobilklass", `${ikon("users", 18)}<b>${S.klass}</b>${ikon("chev", 16)}`, klassRader(S), { cls: "mobilklass", namn: klassnamn(S), lista: "hoger" })}</div>`;
