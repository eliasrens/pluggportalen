// ============================================================================
// Pluggporten – lärarsidan: bekräftelseruta på sidan (teacher-bekrafta.js)
// ----------------------------------------------------------------------------
// #805 (epic #802 §3.4/3.5): destruktiva val (Ta ur klassen, Ta bort konto, Ta
// bort klass) bekräftas i en ruta på sidan, aldrig med confirm(). Delas av
// elevtabellen (teacher-elever-atgarder.js) och Admin-sidan (teacher-admin.js).
// Fokus hamnar på Avbryt, så Enter aldrig bekräftar av misstag. Laddas bara med
// import() via dem (#271). Här står också det som formulären i tabellen delar med
// rutan: Escape stänger, men aldrig medan något sparas (#999).
// ============================================================================

import { el, errText, esc } from "./teacher-shared.js";

/** Kör spara() med knappen avstängd. Den behåller fokus, så att Escape når rutan och inte detaljerna bakom. */
export async function medanSparar(knapp, spara) {
  if (knapp.getAttribute("aria-disabled") === "true") return;
  knapp.setAttribute("aria-disabled", "true");
  knapp.focus({ preventScroll: true }); // i Safari får en klickad knapp inte fokus
  try {
    await spara();
  } finally {
    knapp.removeAttribute("aria-disabled");
  }
}
const sparas = (ruta) => !!ruta.querySelector('[aria-disabled="true"]');

/** Escape i `ruta` kör stang(), utom medan något sparas i den. Elevens detaljer stängs inte av samma tryck (detaljyta.js). */
export function stangMedEscape(ruta, stang) {
  ruta.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || e.defaultPrevented) return;
    e.preventDefault();
    if (!sparas(ruta)) stang();
  });
}

/**
 * Rita rutan i `host` (ersätter innehållet). onJa(ruta) ska kasta vid fel –
 * felet visas då i rutan och knapparna går att trycka igen. onAvbryt() stänger
 * och lämnar tillbaka fokus; den körs vid Avbryt och Escape, men inte medan onJa arbetar.
 * farlig = röd knapp (destruktivt); annars grön (t.ex. Ge hela klassen mynt).
 */
export function bekrafta(host, { text, knapp, farlig = true, onJa, onAvbryt }) {
  const ruta = el(`<div class="et-bekrafta${farlig ? " farlig" : ""}" role="alertdialog" aria-label="${esc(knapp)}">
    <p class="et-bekrafta-text">${text}</p>
    <div class="row-inline">
      <button type="button" class="btn small ${farlig ? "danger" : "gron"} et-ja">${esc(knapp)}</button>
      <button type="button" class="btn ghost small et-avbryt">Avbryt</button>
      <span class="et-bekrafta-msg" aria-live="polite"></span>
    </div>
  </div>`);
  const ja = ruta.querySelector(".et-ja");
  const msg = ruta.querySelector(".et-bekrafta-msg");
  ja.addEventListener("click", () => medanSparar(ja, async () => {
    msg.innerHTML = `<span class="hint">Vänta…</span>`;
    try {
      await onJa(ruta);
    } catch (err) {
      msg.innerHTML = `<span class="gc-err">${esc(errText(err))}</span>`;
      if (ruta.isConnected) ruta.querySelector(".et-avbryt").focus(); // Enter en gång till ska inte försöka igen av misstag
    }
  }));
  ruta.querySelector(".et-avbryt").addEventListener("click", () => sparas(ruta) || onAvbryt());
  stangMedEscape(ruta, onAvbryt);
  host.replaceChildren(ruta);
  host.hidden = false;
  // Avbryt får fokus (#805 F3): Enter direkt efter öppnandet ska aldrig bekräfta.
  ruta.querySelector(".et-avbryt").focus();
  return ruta;
}
