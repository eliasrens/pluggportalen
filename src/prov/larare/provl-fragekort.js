// ============================================================================
// Prov (#739, spec §8.1): frågekorten i redigeraren (src/prov/larare/provl-fragekort.js)
// ----------------------------------------------------------------------------
// Kortlistan (flytta med ⋮⋮ / "Flytta till…" / Alt + pil – provl-flytta.js, #763 –,
// duplicera, ta bort med Ångra, redigera i kortet) och "Lägg till fråga" (typväljaren →
// typens formulär). Arbetskopian ändras bara via prov-redigera-ops.js.
// ============================================================================

import { el, esc, icon } from "../../teacher-shared.js";
import { fragetyp } from "../prov-fragetyper.js";
import { fragaNummer } from "../prov-modell.js";
import { poangP } from "../prov-poang.js";
import { stavfelFor, typValjare } from "../prov-validera.js";
import {
  avsnittSummor, dupliceraFraga, fragaRubrik, fragaText, provSumma, sparaFraga, taBortFraga, tomFraga,
} from "../prov-redigera-ops.js";
import { flyttaTillIndex } from "../prov-flytta-ops.js";
import { byggFragaForm } from "./provl-fragaform.js";
import { flyttaTillHtml, handtagHtml, kopplaFlytt } from "./provl-flytta.js";

/**
 * @param {{ st: { prov: object, oppen: number|string|null }, andra: (prov: object) => void,
 *   lista: HTMLElement, laggTill: HTMLElement, rubrikEl: HTMLElement, msg: HTMLElement }} o
 *   st.oppen är frågan vars formulär är öppet, "ny-val" (typväljaren), "ny:<typ>" eller null
 * @returns {{ rita: () => void }}
 */
export function fragekort({ st, andra, lista, laggTill, rubrikEl, msg }) {
  const visa = (html) => { msg.innerHTML = html; };

  function rita() {
    const fragor = st.prov.fragor;
    const nr = fragaNummer(fragor);
    const poangPa = st.prov.installningar.poang !== false;
    rubrikEl.textContent = `Frågor: ${provSumma(fragor, poangPa)}`; // "12 frågor · 32 p" (#762)
    const summor = avsnittSummor(fragor);
    lista.replaceChildren(...fragor.map((f, i) => kort(f, i, nr[f.id], poangPa, summor[f.id])));
    if (!fragor.length) lista.appendChild(el(`<li class="provl-tom hint">Inga frågor än. Lägg till en fråga nedan eller skapa frågor med AI.</li>`));
    ritaLaggTill();
  }

  function kort(f, i, nummer, poangPa, summa) {
    const typ = fragetyp(f.typ);
    const li = el(`<li class="provl-kort${f.typ === "avsnitt" ? " provl-kort-avsnitt" : typ?.arFraga === false ? " provl-kort-text" : ""}" data-i="${i}"></li>`);
    if (st.oppen === i) {
      li.appendChild(byggFragaForm(f, {
        poangPa,
        stavfel: stavfelFor(st.prov.installningar),
        onSubmit: (falt) => {
          const r = sparaFraga(st.prov, i, f.typ, falt);
          if (r.ok) {
            st.oppen = null;
            andra(r.prov);
            rita();
          }
          return r;
        },
        onCancel: () => { st.oppen = null; rita(); },
      }));
      return li;
    }
    const rubrik = fragaRubrik(f);
    const namn = nummer ? `Fråga ${nummer}` : summa ? "Avsnittet" : "Textblocket";
    li.innerHTML = `<div class="provl-kort-huvud">
        ${handtagHtml(namn)}
        <span class="provl-kort-nr">${nummer ? `Fråga ${nummer}` : summa ? "Avsnitt" : "Text"}</span>
        <span class="provl-kort-typ">${esc(typ?.namn || f.typ)}</span>
        <span class="provl-kort-knappar">
          ${flyttaTillHtml}
          <button type="button" class="btn small" data-k="redigera">${icon("pencil", 15)}<span>Redigera</span></button>
          <button type="button" class="btn small ghost" data-k="dup" title="Duplicera" aria-label="Duplicera">${icon("copy", 15)}</button>
          <button type="button" class="btn small ghost danger" data-k="bort" title="Ta bort" aria-label="Ta bort">${icon("trash", 15)}</button>
        </span>
      </div>
      <div class="provl-kort-text-rad">${esc(fragaText(f))}</div>
      <div class="hint provl-kort-rubrik">${esc(poangPa ? rubrik : rubrik.replace(/ · [\d,]+ p$/, ""))}</div>
      ${summa ? `<div class="provl-kort-summa">${summa.antal} ${summa.antal === 1 ? "fråga" : "frågor"}${poangPa && summa.antal ? ` · ${poangP(summa.poang)}` : ""}</div>` : ""}
      ${f.hjalptext ? `<div class="hint provl-kort-hjalp">Hjälptext: ${esc(f.hjalptext)}</div>` : ""}`;
    const knapp = (k) => li.querySelector(`[data-k="${k}"]`);
    kopplaFlytt(li, { i, fragor: st.prov.fragor, lista, onFlytta: (till, k) => flytta(i, till, k) });
    knapp("dup").addEventListener("click", () => { andra(dupliceraFraga(st.prov, i)); rita(); });
    knapp("redigera").addEventListener("click", () => { st.oppen = i; rita(); });
    knapp("bort").addEventListener("click", () => {
      const fore = st.prov;
      andra(taBortFraga(st.prov, i));
      rita();
      visa(`<div class="msg ok provl-angra">${namn} togs bort.
        <button type="button" class="btn small ghost" data-angra>Ångra</button></div>`);
      msg.querySelector("[data-angra]").addEventListener("click", () => { andra(fore); rita(); visa(""); });
    });
    return li;
  }

  // Flytta ett kort (#763); en öppen fråga följer med sitt id, fokus följer kortet.
  function flytta(fran, till, k) {
    const ny = flyttaTillIndex(st.prov, fran, till);
    if (ny === st.prov) return;
    if (typeof st.oppen === "number") st.oppen = ny.fragor.indexOf(st.prov.fragor[st.oppen]);
    const plats = ny.fragor.indexOf(st.prov.fragor[fran]);
    andra(ny);
    rita();
    const kortEl = lista.querySelector(`[data-i="${plats}"]`);
    kortEl?.querySelector(`[data-k="${k}"]`)?.focus({ preventScroll: true });
    kortEl?.scrollIntoView({ block: "nearest" });
  }

  // --- Lägg till fråga: typväljaren → typens formulär ------------------------------
  function ritaLaggTill() {
    if (st.oppen === "ny-val") {
      const valjare = el(`<div class="panel provl-typvaljare"><div class="provl-typvaljare-topp"><b>Välj frågetyp</b>
        <button type="button" class="btn small ghost" data-avbryt>Avbryt</button></div>
        <div class="provl-typ-grid">${typValjare().map((t) => `<button type="button" class="provl-typ" data-typ="${t.id}"><b>${esc(t.namn)}</b><span class="hint">${esc(t.beskrivning)}</span></button>`).join("")}</div></div>`);
      valjare.querySelector("[data-avbryt]").addEventListener("click", () => { st.oppen = null; ritaLaggTill(); });
      valjare.querySelectorAll("[data-typ]").forEach((b) => b.addEventListener("click", () => { st.oppen = `ny:${b.dataset.typ}`; ritaLaggTill(); }));
      laggTill.replaceChildren(valjare);
      valjare.querySelector("[data-typ]").focus();
      return;
    }
    if (typeof st.oppen === "string" && st.oppen.startsWith("ny:")) {
      const typ = st.oppen.slice(3);
      laggTill.replaceChildren(el(`<div class="provl-kort provl-kort-ny"></div>`));
      laggTill.firstElementChild.appendChild(byggFragaForm(tomFraga(typ, st.prov.fragor), {
        ny: true,
        poangPa: st.prov.installningar.poang !== false,
        stavfel: stavfelFor(st.prov.installningar),
        onSubmit: (falt) => {
          const r = sparaFraga(st.prov, null, typ, falt);
          if (r.ok) {
            st.oppen = null;
            andra(r.prov);
            rita();
            lista.lastElementChild?.scrollIntoView({ block: "nearest" });
          }
          return r;
        },
        onCancel: () => { st.oppen = null; ritaLaggTill(); },
      }));
      return;
    }
    const knapp = el(`<button type="button" class="btn provl-lagg-till">${icon("plus", 16)}<span>Lägg till fråga</span></button>`);
    knapp.addEventListener("click", () => { st.oppen = "ny-val"; rita(); });
    laggTill.replaceChildren(knapp);
  }

  return { rita };
}
