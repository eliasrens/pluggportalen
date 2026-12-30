// ============================================================================
// Skiss M2 – Detaljer vid behov (issue 1004): träffarna i sökfältet. Bara idén (§4):
// elever söks i vald klass, och i de andra klasserna först när man ber om det.
// ============================================================================

import { ELEVER, KLASSER } from "../../larare-forslag/data.js";
import { SIDOR } from "../../larare-forslag/sidor.js";
import { act, esc, ikon, lank } from "../../larare-forslag/delar.js";
import { ALLA } from "../../larare-forslag/spel.js";

const rad = (a, v, ik, namn, sv) => `<button type="button" class="pop-rad" ${act(a, v)}>${ik}<span>${esc(namn)}</span><span class="svag">${sv}</span></button>`;

/** Träffarna som HTML: sidor, spel, klasser och elever, högst åtta. */
export function traffar(S, text) {
  const q = text.trim().toLowerCase(), traff = (s) => s.toLowerCase().includes(q);
  const alla = [
    ...SIDOR.filter((s) => traff(s.namn)).map((s) => lank(s.id, `${ikon(s.ikon, 16)}<span>${s.namn}</span>`, "pop-rad")),
    ...ALLA.filter((x) => traff(x.namn)).map((x) => rad("tillspel", x.id, `<span class="spelikon">${x.ikon}</span>`, x.namn, "Vad eleverna ser")),
    ...KLASSER.filter((k) => traff(k.id)).map((k) => rad("klass", k.id, ikon("users", 16), k.id, "Byt klass")),
    ...(S.sokAlla ? KLASSER.map((k) => k.id) : [S.klass]).flatMap((k) => ELEVER[k].filter((e) => traff(e.namn)).map((e) => rad("tillelev", `${k}|${e.id}`, ikon("users", 16), e.namn, k))),
  ].slice(0, 8);
  return (alla.join("") || `<span class="svag pop-tom">Inget hittades.</span>`)
    + (S.sokAlla ? "" : `<button type="button" class="pop-rad sist" ${act("soki", text)}>Sök elever i de andra klasserna också</button>`);
}
