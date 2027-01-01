// ============================================================================
// Pluggporten – sidorna under Klassen: listor med kryss och Spara (#995)
// ----------------------------------------------------------------------------
// Områden, övningslägen och byar. Raden "Du har ändringar som inte är sparade" syns när
// kryssen skiljer sig från det som är sparat, så att bocka i och ur igen är ingen ändring.
// ============================================================================

import { h, osparat } from "../larare-ui/index.js";

/** En ruta med namn. bild är områdets eller lägets egen ikon. data = attributen som säger vad rutan gäller. */
export function kryss({ namn, bild, under, vald, data }) {
  const ruta = h("input", { type: "checkbox", class: "lu-kryss", ...data });
  ruta.checked = !!vald;
  return h("label", { class: "kl-kryss" }, ruta,
    bild && h("span", { class: "lu-radikon", "aria-hidden": "true" }, bild),
    h("span", { class: "kl-kryssnamn" }, namn, under && h("span", { class: "lu-hjalp" }, under)));
}

/**
 * Spararaden för rutorna i `rot`. spara() skriver det som är kryssat. andrat() anropas när
 * något kryssas, ångras eller har sparats. Svarar { el, satt(ja): kryssa alla eller inga, osparat(),
 * synka(ar): det som är sparat har ändrats någon annanstans. Kryss som läraren har ändrat står kvar }.
 */
export function kryssform(rot, { spara, andrat = () => {} }) {
  const rutor = [...rot.querySelectorAll("input")];
  let sparat = rutor.map((r) => r.checked);
  const skiljer = () => rutor.some((r, i) => r.checked !== sparat[i]);
  const rad = osparat({
    onSpara: async () => {
      rutor.forEach((r) => (r.disabled = true)); // det som sparas är det som syns
      try {
        await spara();
        sparat = rutor.map((r) => r.checked);
      } finally {
        rutor.forEach((r) => (r.disabled = false));
      }
      andrat();
    },
    onAngra: () => {
      rutor.forEach((r, i) => (r.checked = sparat[i]));
      andrat();
    },
  });
  const koll = () => {
    rad.andrat(skiljer());
    andrat();
  };
  rot.addEventListener("change", koll);
  return {
    el: rad.el, osparat: skiljer,
    satt(ja) {
      rutor.forEach((r) => (r.checked = ja));
      koll();
    },
    synka(ar) {
      const orord = !skiljer();
      sparat = rutor.map((r) => !!ar(r));
      if (orord) rutor.forEach((r, i) => (r.checked = sparat[i]));
      if (!rutor.some((r) => r.disabled)) koll(); // annars sparas de just nu
    },
  };
}
