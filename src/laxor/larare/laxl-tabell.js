// ============================================================================
// Läxor E2 (#942, spec docs/UTVECKLINGSUPPDRAG_LAXOR.md §2, §4.3): redigeraren
// för "+ Gångertabell" i lärarens formulär. Laddas lat via LAGG_TILL i
// laxl-bilagor.js – samma kontrakt som de andra: ritaTabell(b, { andra }).
//
// Kryssrutor 0–10, snabbvalen ur TABELL_SNABBVAL ("2:an", "2, 5, 10",
// "3, 4, 6", "Alla" – ett snabbval ERSÄTTER kryssen), "Även division" och
// målet (rätt i rad, 1–100, tomt = 20). Raden under säger vad eleven gör.
// Valideringen (minst en tabell) sker vid sparning som för alla typer.
// ============================================================================

import { el, esc } from "../../teacher-shared.js";
import { GRANS } from "../typer/delat.js";
import { STANDARD_MAL, TABELL_SNABBVAL, tabellNamn } from "../typer/tabell.js";

const ALLA = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const lika = (x, y) => x.length === y.length && x.every((v, i) => v === y[i]);

export function ritaTabell(b, { andra }) {
  let valda = [...new Set(Array.isArray(b.tabeller) ? b.tabeller : [])].filter((t) => ALLA.includes(t)).sort((x, y) => x - y);
  const vy = el(`<div class="lxl-tabell">
    <div class="lxl-snabbval" role="group" aria-label="Snabbval">
      ${TABELL_SNABBVAL.map((s, i) => `<button type="button" class="lxl-chip" data-snabb="${i}">${esc(s.namn)}</button>`).join("")}
    </div>
    <fieldset class="lxl-tabell-kryss">
      <legend>Tabeller</legend>
      ${ALLA.map((t) => `<label class="lxl-chip lxl-chip-check"><input type="checkbox" value="${t}" ${valda.includes(t) ? "checked" : ""} /><span>${t}:an</span></label>`).join("")}
    </fieldset>
    <div class="lxl-grid">
      <label class="lxl-check"><input type="checkbox" data-k="division" ${b.division ? "checked" : ""} /><span><b>Även division</b> <span class="hint">– t.ex. 14 ÷ 2</span></span></label>
      <label class="lxl-falt lxl-tabell-mal"><span>Mål <span class="hint">(rätt i rad)</span></span>
        <input type="number" inputmode="numeric" data-k="mal" min="1" max="${GRANS.tabellMal}" step="1" value="${esc(String(b.mal ?? STANDARD_MAL))}" /></label>
    </div>
    <p class="hint lxl-tabell-sammanfattning" aria-live="polite"></p>
  </div>`);
  const kryss = [...vy.querySelectorAll(".lxl-tabell-kryss input")];
  const division = vy.querySelector('[data-k="division"]');
  const mal = vy.querySelector('[data-k="mal"]');
  const rad = vy.querySelector(".lxl-tabell-sammanfattning");

  const malVarde = () => {
    const n = Number(mal.value);
    return mal.value.trim() === "" ? STANDARD_MAL : Number.isInteger(n) ? n : mal.value;
  };
  function visa() {
    vy.querySelectorAll("[data-snabb]").forEach((k) => {
      const pa = lika(TABELL_SNABBVAL[k.dataset.snabb].tabeller, valda);
      k.classList.toggle("lxl-chip-pa", pa);
      k.setAttribute("aria-pressed", String(pa));
    });
    const m = malVarde();
    rad.textContent = valda.length
      ? `Eleverna tränar ${tabellNamn(valda)}${division.checked ? " (även division)" : ""}. Målet är ${Number.isInteger(m) ? m : "?"} rätt i rad.`
      : "Kryssa i minst en tabell.";
  }
  function sparaTabeller() {
    andra({ tabeller: [...valda] });
    visa();
  }

  vy.querySelectorAll("[data-snabb]").forEach((k) => k.addEventListener("click", () => {
    valda = [...TABELL_SNABBVAL[k.dataset.snabb].tabeller];
    kryss.forEach((x) => (x.checked = valda.includes(Number(x.value))));
    sparaTabeller();
  }));
  kryss.forEach((x) => x.addEventListener("change", () => {
    valda = kryss.filter((y) => y.checked).map((y) => Number(y.value));
    sparaTabeller();
  }));
  division.addEventListener("change", () => {
    andra({ division: division.checked });
    visa();
  });
  mal.addEventListener("input", () => {
    andra({ mal: malVarde() });
    visa();
  });
  visa();
  return vy;
}
