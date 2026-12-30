// ============================================================================
// M1 – Rak mix (#1003): menyn, samma som i L3. Klassen står överst med Byt, och
// bara en grupp är öppen åt gången. Gruppernas rubriker syns alltid.
// ============================================================================

import { GRUPPER } from "../../larare-forslag/sidor.js";
import { act, fokusPa, ikon, klassMarken, klassRader, lank, popup, profil, sok } from "../../larare-forslag/delar.js";

const marke = (n) => (n ? `<span class="antal">${n} att rätta</span>` : "");
const val = (S, s) => lank(s.id, `${ikon(s.ikon, 18)}<span class="namn">${s.namn}</span>${marke(s.marke)}`, "val", s.id === S.sida);
/** Rubriken är en knapp. Är gruppen stängd står det som väntar i den kvar på rubriken. */
function grupp(S, g) {
  if (!g.namn) return `<div class="grupp">${g.sidor.map((s) => val(S, s)).join("")}</div>`;
  const oppen = S.grupp === g.id, har = g.sidor.some((s) => s.id === S.sida);
  return `<div class="grupp ${oppen ? "oppen" : ""} ${har ? "har" : ""}"><h2><button type="button" class="gruppknapp" ${act("grupp", g.id)} aria-expanded="${oppen}"><span class="namn">${g.namn}${har && !oppen ? `<span class="sr">, du är här</span>` : ""}</span>${oppen ? "" : marke(g.sidor.reduce((n, s) => n + (s.marke || 0), 0))}${ikon("chev", 16)}</button></h2>
    ${oppen ? `<div class="gruppsidor" role="group" aria-label="${g.namn}">${g.sidor.map((s) => val(S, s)).join("")}</div>` : ""}</div>`;
}
const klassnamn = (S) => `Vald klass: ${S.klass}${fokusPa(S, S.klass) ? ", fokusläget är på" : ""}${S.k.schema ? ", veckoschemat är på" : ""}. Byt klass`;
/** Klassraden ligger utanför grupperna, så att vald klass alltid syns. Samma textstorlek som menyns rader. */
const klassval = (S) => popup(S, "klass", `${ikon("users", 18)}<span class="klassval-ord">Klass</span><b>${S.klass}</b>${klassMarken(S, S.k)}<span class="byt">Byt</span>${ikon("chev", 16)}`, klassRader(S), { cls: "klassval", namn: klassnamn(S), lista: "bred" });
export const meny = (S) => `<nav class="meny ${S.meny ? "utfalld" : ""}" aria-label="Lärarsidan" id="meny">
  ${sok()}<button type="button" class="sokknapp ikonknapp" ${act("meny", "sok")} aria-label="Sök">${ikon("search", 20)}</button>
  ${klassval(S)}<div class="menylista" data-rull="meny">${GRUPPER.map((g) => grupp(S, g)).join("")}</div>
  ${profil(S, "profil", "upp")}</nav>`;

/** Raden överst på en smal skärm, där menyn ligger bakom ☰. */
export const mobilrad = (S) => `<div class="mobil"><button type="button" class="ikonknapp" ${act("meny")} aria-expanded="${S.meny}" aria-controls="meny" aria-label="Meny">${ikon("menu", 24)}</button><b>Pluggporten</b><span class="vaxer"></span>${popup(S, "mobilklass", `<span class="klassval-ord">Klass</span><b>${S.klass}</b>${ikon("chev", 18)}`, klassRader(S), { cls: "mobilklass", namn: klassnamn(S), lista: "hoger" })}</div>`;
