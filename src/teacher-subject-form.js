// ============================================================================
// Pluggporten – lärarsidan: "Nytt ämne"-formuläret (teacher-subject-form.js)
// ----------------------------------------------------------------------------
// Det utfällbara formuläret bakom "➕ Nytt ämne" på #/larare/material/plugga: fyll i
// id/namn/ikon/beskrivning och skapa ett nytt ämne (subjects/{id}). Utbrutet ur
// teacher-content.js för att hålla den filen under radtaket (samma mönster som
// merge-/granska-/läsförståelse-modulerna).
// ============================================================================

import * as data from "./data.js";
import { slugify } from "./validate.js";
import { egetFormular } from "./larare-material/vakt.js";
import { el, esc } from "./teacher-shared.js";

/**
 * Koppla "Nytt ämne"-knappen till sitt formulär.
 * @param {{
 *   toggleBtn: HTMLElement,   // knappen som visar formuläret
 *   formEl: HTMLElement,      // behållaren formuläret ritas i
 *   subjects: Array,          // ämneslistan (muteras med det nya ämnet)
 *   onCreated: (id: string) => void  // körs efter lyckad skapning (välj + ladda om)
 * }} deps
 */
export function wireNewSubjectForm({ toggleBtn, formEl, subjects, onCreated }) {
  toggleBtn.addEventListener("click", () => {
    if (formEl.firstChild) return void formEl.querySelector("input").focus();
    const f = el(`<form class="ma-falt uv-smal om-nyttamne" novalidate aria-label="Nytt ämne">
      <div class="field"><label for="ns-name">Namn</label><input id="ns-name" placeholder="Matematik" autocomplete="off" /></div>
      <div class="field"><label for="ns-id">Id (kort, t.ex. "ma")</label><input id="ns-id" placeholder="ma" autocomplete="off" /></div>
      <div class="field"><label for="ns-icon">Ikon (emoji)</label><input id="ns-icon" placeholder="➗" autocomplete="off" /></div>
      <div class="field"><label for="ns-desc">Beskrivning</label><input id="ns-desc" placeholder="Kort beskrivning" autocomplete="off" /></div>
      <div id="ns-msg" role="alert"></div>
      <div class="lu-knappar">
        <button type="submit" class="btn uv-huvud" id="ns-save">Skapa ämne</button>
        <button type="button" class="btn ghost" id="ns-avbryt">Avbryt</button>
      </div>
    </form>`);
    const falt = [...f.querySelectorAll("input")];
    let klar = false;
    const koll = egetFormular(f, { osparat: () => !klar && falt.some((i) => i.value.trim()), text: "Skapa ämnet eller avbryt innan du går vidare.", knapp: f.querySelector("#ns-save") });
    const stang = () => {
      klar = true;
      koll();
      formEl.replaceChildren();
      toggleBtn.focus();
    };
    f.querySelector("#ns-avbryt").addEventListener("click", stang);
    f.querySelector("#ns-name").addEventListener("input", (e) => {
      const idInput = f.querySelector("#ns-id");
      if (!idInput.dataset.touched) idInput.value = slugify(e.target.value);
    });
    f.querySelector("#ns-id").addEventListener("input", (e) => {
      e.target.dataset.touched = "1";
    });
    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      const id = slugify(f.querySelector("#ns-id").value || f.querySelector("#ns-name").value);
      const name = f.querySelector("#ns-name").value.trim();
      const msg = f.querySelector("#ns-msg");
      if (!id || !name) {
        msg.innerHTML = `<div class="msg error">Fyll i både id och namn.</div>`;
        return;
      }
      if (subjects.some((s) => s.id === id)) {
        msg.innerHTML = `<div class="msg error">Det finns redan ett ämne med id "${esc(id)}".</div>`;
        return;
      }
      try {
        const order = subjects.reduce((m, s) => Math.max(m, Number(s.order) || 0), 0) + 1;
        await data.upsertSubject(id, {
          name,
          order,
          icon: f.querySelector("#ns-icon").value.trim() || "📘",
          description: f.querySelector("#ns-desc").value.trim() || "",
        });
        subjects.push({ id, name, order });
        stang();
        onCreated(id);
      } catch (err) {
        msg.innerHTML = `<div class="msg error">Kunde inte spara: ${esc(err.message)}</div>`;
      }
    });
    formEl.replaceChildren(f);
    f.querySelector("#ns-name").focus();
  });
}
