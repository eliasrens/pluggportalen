// ============================================================================
// Pluggporten – lärarsidans byggstenar: menyn ⋯ (#993)
// ----------------------------------------------------------------------------
// Öppnas med klick, Enter eller mellanslag. Pilarna, Home och End flyttar mellan
// valen, Esc stänger och fokus går tillbaka till ⋯. Klick utanför och Tab stänger.
// ============================================================================

import { h, ikon, nyttId, pilfokus } from "./grund.js";

/** val: [{ text, ikon?, tabort?, onClick }]. `namn` är skärmläsarnamnet: "Fler val för Alva Berg". */
export function meny({ namn, val }) {
  const id = nyttId("meny");
  const rader = val.map((v) => h("button", { type: "button", role: "menuitem", tabindex: "-1", class: `lu-menyval ${v.tabort ? "lu-menyval-tabort" : ""}`.trim(),
    on: { click: () => { stang(true); v.onClick?.(); } } }, v.ikon && ikon(v.ikon, 16), h("span", {}, v.text)));
  const lista = h("div", { id, class: "lu-menylista", role: "menu", "aria-label": namn, hidden: true }, rader);
  const mer = h("button", { type: "button", class: "lu-ikonknapp", "aria-haspopup": "menu", "aria-expanded": "false", "aria-controls": id, "aria-label": namn,
    on: { click: () => (lista.hidden ? oppna() : stang(true)) } }, ikon("dots"));
  const el = h("span", { class: "lu-meny", on: { keydown: (e) => {
    if (lista.hidden) return;
    if (e.key === "Escape") { e.preventDefault(); stang(true); } else if (e.key === "Tab") stang();
    else pilfokus(e, rader);
  } } }, mer, lista);
  const utanfor = (e) => { if (!el.contains(e.target)) stang(); };

  function oppna() {
    lista.hidden = false;
    mer.setAttribute("aria-expanded", "true");
    vand();
    document.addEventListener("click", utanfor, true);
    rader[0]?.focus();
  }
  function stang(fokus = false) {
    lista.hidden = true;
    mer.setAttribute("aria-expanded", "false");
    document.removeEventListener("click", utanfor, true);
    if (fokus) mer.focus();
  }
  /** Får listan inte plats under knappen öppnas den uppåt, och utanför vänsterkanten åt höger. */
  function vand() {
    lista.classList.remove("lu-upp", "lu-vanster");
    const r = lista.getBoundingClientRect(), k = mer.getBoundingClientRect(), ruta = el.closest(".lu-lista, .lu-detalj")?.getBoundingClientRect();
    const botten = Math.min(innerHeight, ruta?.bottom ?? innerHeight), topp = Math.max(0, ruta?.top ?? 0);
    lista.classList.toggle("lu-upp", r.bottom > botten && k.top - r.height > topp);
    lista.classList.toggle("lu-vanster", r.left < Math.max(0, ruta?.left ?? 0));
  }
  return el;
}
