// ============================================================================
// Pluggporten – lärarsidans vänstermeny: profilmenyn längst ned (#994)
// ----------------------------------------------------------------------------
// Kontots namn → Inloggad som …, Mörkt eller Ljust, Hjälp och guide, Logga ut.
// Öppnas uppåt. Pilarna, Home och End flyttar mellan valen. Esc, Tab och klick
// utanför stänger. Läget byts direkt och menyn står kvar, så att man ser skillnaden
// och kan byta tillbaka (larare-ui/tema.js minns valet).
// ============================================================================

import { h, ikon, pilfokus } from "../larare-ui/grund.js";

const initialer = (namn) =>
  String(namn).split(/\s+/).filter((w) => /^[\p{L}\p{N}]/u.test(w)).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "?";

const LAGEN = [["mork", "Mörkt"], ["ljus", "Ljust"]];

/** Svarar { el, namn(text), sager(text), stang() }. hjalp = { hash, label } ur TEACHER_TABS. tema = läget nu, "mork" eller "ljus". */
export function profil({ hjalp, tema, bytTema, loggaUt }) {
  const vem = h("small", { class: "lm-vem" });
  const lagen = LAGEN.map(([nyckel, namn]) => h("button", { type: "button", class: "lu-menyval lm-lage", role: "menuitemradio", tabindex: "-1", "aria-checked": String(nyckel === tema), on: { click: () => {
    for (const [i, [k]] of LAGEN.entries()) lagen[i].setAttribute("aria-checked", String(k === nyckel));
    bytTema(nyckel);
  } } }, h("span", {}, namn), ikon("check", 16, "lm-bock")));
  const andra = [
    h("a", { class: "lu-menyval", role: "menuitem", tabindex: "-1", href: hjalp.hash, on: { click: () => stang() } }, ikon("book", 16), h("span", {}, hjalp.label)),
    h("button", { type: "button", class: "lu-menyval", role: "menuitem", tabindex: "-1", on: { click: () => { stang(); loggaUt(); } } }, ikon("logout", 16), h("span", {}, "Logga ut")),
  ];
  const val = [...lagen, ...andra];
  const lista = h("div", { class: "lm-profilmeny", id: "lm-profilmeny", role: "menu", "aria-label": "Mitt konto", hidden: true }, vem,
    h("div", { class: "lm-lagen", role: "group", "aria-label": "Utseende" }, lagen), andra);
  const bild = h("span", { class: "lm-initialer", "aria-hidden": "true" });
  const text = h("span", { class: "lm-profilnamn" });
  const knapp = h("button", { type: "button", class: "lm-profilknapp", "aria-haspopup": "menu", "aria-expanded": "false", "aria-controls": "lm-profilmeny",
    on: { click: () => (lista.hidden ? oppna() : stang(true)) } }, bild, text, ikon("chev", 16));
  const el = h("div", { class: "lm-profil", on: { keydown: (e) => {
    if (lista.hidden) return;
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); stang(true); } else if (e.key === "Tab") stang();
    else pilfokus(e, val);
  } } }, lista, knapp);
  const utanfor = (e) => { if (!el.contains(e.target)) stang(); };

  function oppna() {
    lista.hidden = false;
    knapp.setAttribute("aria-expanded", "true");
    document.addEventListener("click", utanfor, true);
    val[0].focus();
  }
  function stang(fokus = false) {
    lista.hidden = true;
    knapp.setAttribute("aria-expanded", "false");
    document.removeEventListener("click", utanfor, true);
    if (fokus) knapp.focus();
  }
  function namn(n) {
    text.textContent = n;
    knapp.classList.remove("lm-besked");
    bild.textContent = initialer(n);
    vem.textContent = `Inloggad som ${n}`;
  }
  /** Ett kort besked på knappen, tills namn() sätts igen. */
  function sager(besked) {
    text.textContent = besked;
    knapp.classList.add("lm-besked");
  }
  return { el, namn, sager, stang };
}
