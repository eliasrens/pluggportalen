// ============================================================================
// Pluggporten – lärarsidans byggstenar: bekräftelse i sidan (#993)
// ----------------------------------------------------------------------------
// Farliga val bekräftas i en ruta på sidan, aldrig med webbläsarens egen fråga.
// Samma regler som teacher-bekrafta.js: fokus hamnar på Avbryt, så att Enter
// aldrig bekräftar av misstag, och ett fel visas i rutan.
// ============================================================================

import { errText } from "../teacher-shared.js";
import { fokusNara, foraldrar, h, harFokus, nyttId } from "./grund.js";
import { knapp, knapprad } from "./knappar.js";

/**
 * Visa frågan i `plats` (ersätter innehållet). onJa får vara asynkron. Efteråt,
 * och vid Avbryt eller Esc, försvinner rutan och fokus går tillbaka dit det var. Tog
 * onJa bort den knappen går fokus till närmaste rubrik, om onJa inte själv flyttat det.
 */
export function bekrafta(plats, { text, knapp: jaText, tabort = true, onJa, onAvbryt }) {
  const fore = document.activeElement, vag = foraldrar(plats), id = nyttId("fraga");
  const fel = h("p", { class: "lu-fel", role: "alert" });
  let upptagen = false;
  const stang = () => {
    const flyttat = harFokus() && !ruta.contains(document.activeElement);
    ruta.remove();
    if (flyttat) return;
    if (fore?.isConnected) fore.focus();
    if (!harFokus()) fokusNara(vag);
  };
  const avbryt = () => { if (!upptagen) { stang(); onAvbryt?.(); } };
  const ja = knapp({ text: jaText, typ: tabort ? "tabort" : "vanlig", onClick: async () => {
    if (upptagen) return;
    upptagen = true;
    ja.setAttribute("aria-disabled", "true");
    fel.textContent = "";
    try {
      await onJa();
      stang();
    } catch (err) {
      fel.textContent = `Det gick inte. ${errText(err)}`;
      nej.focus(); // Enter en gång till ska inte försöka igen av misstag
    }
    upptagen = false;
    ja.removeAttribute("aria-disabled");
  } });
  const nej = knapp({ text: "Avbryt", onClick: avbryt });
  const ruta = h("div", { class: `lu-bekrafta ${tabort ? "lu-bekrafta-tabort" : ""}`.trim(), role: "alertdialog", "aria-label": jaText, "aria-describedby": id,
    on: { keydown: (e) => { if (e.key === "Escape") { e.preventDefault(); avbryt(); } } } },
  h("p", { class: "lu-brod", id }, text), knapprad(ja, nej), fel);
  plats.replaceChildren(ruta);
  nej.focus();
  return ruta;
}
