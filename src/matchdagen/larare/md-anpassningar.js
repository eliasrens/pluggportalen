// ============================================================================
// Lärarsidan – Klassen → Elever: Matchdagen för hela klassen och flera elever (md-anpassningar.js) · #867
// ----------------------------------------------------------------------------
// Spec docs/UTVECKLINGSUPPDRAG_MATCHDAGEN.md §1.2. Raden med verktyg ovanför elevlistan (#995):
// "Hela klassen" öppnar klassens inställningar i detaljytan, "Välj alla" kryssar eleverna i listan
// och "Slå på/av för valda" slår om Matchdagen för dem (EN skrivning av elevModuler,
// md-inst-data.js sparaElevModuler, #876). Kryssrutorna och status per elev ligger i elevtabellens
// rader (teacher-elever-tabell.js): input[data-valj] och [data-md-status]. Status kommer ur
// classes/{id} – ingen läsning. En elevs inställningar: md-anpassningar-panel.js.
// Laddas med import() från teacher-classes-sections.js (#271).
// ============================================================================

import { el, esc, errText, icon } from "../../teacher-shared.js";
import { elevPa, klassPa } from "../md-inst.js";
import { iTur } from "../../larare-klassen/tur.js";

/** Radens nyckel i detaljytan för "Hela klassen". */
export const KLASS_RAD = "klassen";

/**
 * Rita verktygen i `host` och koppla dem till raderna i `lista`.
 * @param {object} ctx
 * @param {object} cls        klassdokumentet (muteras: elevModuler vid spar)
 * @param {HTMLElement} host
 * @param {{notify?:Function}} store
 * @param {{lista:HTMLElement, andrat?:Function}} o  andrat() efter på/av för valda (en öppen panel följer med)
 * @returns {{uppdatera:Function}} uppdatera() när listan har ritats om, sökts i eller sparats
 */
export function renderAnpassningar(ctx, cls, host, store, { lista, andrat = () => {} }) {
  const wrap = el(`<div class="mda-verktyg" role="group" aria-label="Matchdagen för klassen och valda elever">
    <span class="mda-klassrad" data-lu-rad><button type="button" class="lu-knapp" data-lu-valj="${KLASS_RAD}">${icon("sliders", 16)}<span class="lu-knapp-text lu-radnamn">Hela klassen</span></button>
      <span class="lu-svag mda-klass-status"></span></span>
    <span class="mda-valda"><button type="button" class="lu-knapp" data-valj-alla><span class="lu-knapp-text">Välj alla</span></button>
      <span class="lu-svag">Matchdagen:</span>
      <button type="button" class="lu-knapp" data-massa="1" disabled><span class="lu-knapp-text">Slå på för valda</span></button>
      <button type="button" class="lu-knapp" data-massa="0" disabled><span class="lu-knapp-text">Slå av för valda</span></button></span>
    <span class="lu-svag mda-massa-resultat" role="status"></span>
  </div>`);
  const valjAlla = wrap.querySelector("[data-valj-alla]");
  const resultat = wrap.querySelector(".mda-massa-resultat");
  const alla = () => [...lista.querySelectorAll("input[data-valj]")];
  const synliga = () => alla().filter((c) => !c.closest("[hidden]")); // "Välj alla" väljer det som syns efter en sökning
  const valda = () => alla().filter((c) => c.checked).map((c) => c.dataset.valj);
  const allaValda = () => synliga().length > 0 && synliga().every((c) => c.checked);

  function uppdatera() {
    const n = valda().length;
    if (raknar) antal(); // en vald elev kan ha tagits ur klassen
    wrap.querySelector(".mda-valda").hidden = !alla().length;
    valjAlla.querySelector("span").textContent = allaValda() ? "Avmarkera alla" : "Välj alla";
    wrap.querySelectorAll("[data-massa]").forEach((b) => (b.disabled = !n));
    wrap.querySelector(".mda-klass-status").textContent = `Matchdagen ${klassPa(cls) ? "på" : "av"}`;
    lista.querySelectorAll("[data-md-status]").forEach((e) => {
      const pa = elevPa(cls, e.dataset.mdStatus);
      e.textContent = pa ? "På" : klassPa(cls) ? "På för klassen" : "Av";
      e.classList.toggle("pa", pa || klassPa(cls));
    });
  }
  let raknar = true; // raden visar hur många som är valda, inte hur det gick att spara
  const antal = () => {
    const n = valda().length, text = n ? `${n} ${n === 1 ? "vald" : "valda"}` : "";
    raknar = true;
    if (resultat.textContent !== text) resultat.textContent = text;
  };
  lista.addEventListener("change", (e) => {
    if (!e.target.matches("input[data-valj]")) return;
    antal();
    uppdatera();
  });
  valjAlla.addEventListener("click", () => {
    const pa = !allaValda();
    synliga().forEach((c) => (c.checked = pa));
    antal();
    uppdatera();
  });
  wrap.addEventListener("click", async (e) => {
    const knapp = e.target.closest("[data-massa]");
    if (!knapp) return;
    const pa = knapp.dataset.massa === "1";
    const uids = valda();
    const vilka = uids.length > 3 ? `${uids.length} elever` : alla().filter((c) => c.checked).map((c) => c.getAttribute("aria-label").replace(/^Välj /, "")).join(", ");
    wrap.querySelectorAll("[data-massa]").forEach((b) => (b.disabled = true));
    raknar = false;
    resultat.textContent = "Sparar…";
    try {
      await iTur(cls, async () => (await import("../md-inst-data.js")).sparaElevModuler(cls, uids, pa), { vad: `Matchdagen ${pa ? "på" : "av"} för ${vilka}`, vid: wrap });
      resultat.innerHTML = `<span class="lu-sparat">Sparat ✓ Matchdagen ${pa ? "på" : "av"} för ${uids.length} ${uids.length === 1 ? "elev" : "elever"}</span>`;
      andrat();
      store.notify?.();
    } catch (err) {
      resultat.innerHTML = `<span class="lu-fel">Kunde inte spara: ${esc(errText(err))}</span>`;
    }
    raknar = false; // också om något kryssades medan det sparades
    uppdatera();
    if (!wrap.contains(document.activeElement)) knapp.focus();
  });

  host.replaceChildren(wrap);
  uppdatera();
  return { uppdatera };
}
