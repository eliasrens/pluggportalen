// ============================================================================
// Fråga klassen (#931, spec §5.3): EN fråga i formuläret, som HTML
// ----------------------------------------------------------------------------
// Typ med tre knappar (ur typregistret), frågan och typens egna fält. Formuläret
// (fkl-formular.js) ritar om frågorna när strukturen ändras och lyssnar på data-f,
// data-alt, data-typ och data-act.
// ============================================================================

import { esc, icon } from "../../teacher-shared.js";
import { GRANS } from "../delat.js";
import { FRAGETYPER } from "../fragetyper.js";

const EXEMPELFRAGA = {
  rosta: "T.ex. Vad ska vi göra på fredag?", onska: "T.ex. Vad vill du lära dig mer om?", skala: "T.ex. Hur kändes lektionen?",
};

/** En felplats vid ett fält. */
export const felRad = (nyckel) => `<span class="fkl-fel" data-fel="${esc(nyckel)}" aria-live="polite"></span>`;

function typFaltHtml(f, i) {
  const p = `fragor.${i}`;
  if (f.typ === "rosta") {
    const rader = f.alternativ.map((a, j) => `<div class="fkl-alt">
        <div class="fkl-alt-rad">
          <input type="text" class="fkl-emoji" data-alt="${j}" data-del="emoji" value="${esc(a.emoji)}" maxlength="16"
            placeholder="🙂" aria-label="Emoji till alternativ ${j + 1} (valfri)" />
          <input type="text" class="fkl-alt-text" data-alt="${j}" data-del="text" value="${esc(a.text)}" maxlength="${GRANS.alternativ}"
            placeholder="Alternativ ${j + 1}" aria-label="Alternativ ${j + 1}" />
          ${f.alternativ.length > GRANS.minAlternativ ? `<button type="button" class="btn ghost small fkl-ta-bort" data-act="ta-bort-alt" data-alt="${j}" aria-label="Ta bort alternativ ${j + 1}">${icon("x", 15)}</button>` : ""}
        </div>
        ${felRad(`${p}.alternativ.${j}`)}
      </div>`).join("");
    return `<div class="fkl-typfalt">
      <span class="fkl-etikett">Alternativ <span class="hint">(${GRANS.minAlternativ}–${GRANS.maxAlternativ}, emoji valfri)</span></span>
      <div class="fkl-alt-lista">${rader}</div>
      ${felRad(`${p}.alternativ`)}
      <div class="fkl-typfalt-rad">
        ${f.alternativ.length < GRANS.maxAlternativ ? `<button type="button" class="btn ghost small" data-act="lagg-till-alt">${icon("plus", 15)}<span>Lägg till alternativ</span></button>` : ""}
        <label class="fkl-kryss"><input type="checkbox" data-f="flera" ${f.flera ? "checked" : ""} /> Eleverna får välja flera</label>
      </div>
    </div>`;
  }
  if (f.typ === "onska") {
    return `<div class="fkl-typfalt">
      <label class="fkl-falt"><span class="fkl-etikett">Exempel till eleverna <span class="hint">(valfritt)</span></span>
        <input type="text" data-f="exempel" value="${esc(f.exempel)}" maxlength="${GRANS.exempel}" placeholder="T.ex. rymden eller vikingarna" />
        ${felRad(`${p}.exempel`)}
      </label>
      <p class="hint">Varje elev kan skriva upp till ${GRANS.onskningar} korta önskningar. Likadana önskningar räknas ihop.</p>
    </div>`;
  }
  if (f.typ === "skala") {
    const stil = (v, text) => `<label class="fkl-kryss"><input type="radio" name="fkl-stil-${i}" data-f="stil" value="${v}" ${f.stil === v ? "checked" : ""} /> ${text}</label>`;
    return `<div class="fkl-typfalt">
      <div class="fkl-rad2">
        <label class="fkl-falt"><span class="fkl-etikett">Etikett vid 1 <span class="hint">(valfri)</span></span>
          <input type="text" data-f="minEtikett" value="${esc(f.minEtikett)}" maxlength="${GRANS.etikett}" placeholder="Inte alls" />
          ${felRad(`${p}.minEtikett`)}
        </label>
        <label class="fkl-falt"><span class="fkl-etikett">Etikett vid 5 <span class="hint">(valfri)</span></span>
          <input type="text" data-f="maxEtikett" value="${esc(f.maxEtikett)}" maxlength="${GRANS.etikett}" placeholder="Jättemycket" />
          ${felRad(`${p}.maxEtikett`)}
        </label>
      </div>
      <div class="fkl-typfalt-rad" role="radiogroup" aria-label="Hur eleverna svarar">
        ${stil("stjarnor", "⭐ Stjärnor")}${stil("smileys", "😞 🙁 😐 🙂 😄 Smileys")}
      </div>
      ${felRad(`${p}.stil`)}
    </div>`;
  }
  return "";
}

/** Fråga nummer i+1 av `antal`. Redan ifyllda värden kommer ur formulärets tillstånd (nyFraga i fkl-logik.js). */
export function fragaHtml(f, i, antal) {
  return `<section class="fkl-fraga" data-i="${i}" aria-label="Fråga ${i + 1}">
    <div class="fkl-fraga-huvud">
      <h3 class="fkl-fraga-nr">${antal > 1 ? `Fråga ${i + 1}` : "Frågan"}</h3>
      ${antal > 1 ? `<button type="button" class="btn ghost small danger" data-act="ta-bort-fraga" aria-label="Ta bort fråga ${i + 1}">${icon("trash", 15)}<span>Ta bort</span></button>` : ""}
    </div>
    <div class="fkl-typer" role="group" aria-label="Typ av fråga">
      ${FRAGETYPER.map((t) => `<button type="button" class="fkl-typ" data-typ="${esc(t.id)}" aria-pressed="${f.typ === t.id}">
        <b class="fkl-typ-namn">${esc(t.namn)}</b>
        <span class="fkl-typ-text">${esc(t.beskrivning)}</span>
      </button>`).join("")}
    </div>
    ${felRad(`fragor.${i}.typ`)}
    <label class="fkl-falt"><span class="fkl-etikett">Skriv frågan</span>
      <input type="text" class="fkl-fragetext" data-f="text" value="${esc(f.text)}" maxlength="${GRANS.fragetext}"
        placeholder="${esc(EXEMPELFRAGA[f.typ] || "")}" />
      ${felRad(`fragor.${i}.text`)}
    </label>
    ${typFaltHtml(f, i)}
  </section>`;
}
