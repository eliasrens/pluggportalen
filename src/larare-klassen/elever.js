// ============================================================================
// Pluggporten – Klassen → Elever (#995)
// ----------------------------------------------------------------------------
// Elevlistan med hela bredden (teacher-elever-tabell.js), Matchdagen för klassen och valda
// elever ovanför den (matchdagen/larare/md-anpassningar.js), och elevens detaljer till höger
// (elev-panel.js). Sektionerna och adminvalen per roll: CLASS_SECTIONS och KLASS_SIDOR.
// ============================================================================

import { h, knapp } from "../larare-ui/index.js";
import { CLASS_SECTIONS } from "../teacher-classes-sections.js";
import { klassSida, sidSektioner } from "../teacher-mina-val.js";
import { studentCount } from "../teacher-classes-store.js";
import { KLASS_RAD } from "../matchdagen/larare/md-anpassningar.js";
import { huvud, medDetaljer } from "./sida.js";
import { elevPanel, klassPanel } from "./elev-panel.js";

export async function sidan(vy) {
  const { ctx, cls, store, admin, nu } = vy;
  const [elever, anpassningar] = sidSektioner(klassSida("elever"), admin).map((key) => CLASS_SECTIONS.find((s) => s.key === key));
  const laggTill = admin && knapp({ text: "Lägg till elev", ikon: "plus", typ: "huvud" });
  if (laggTill) {
    laggTill.dataset.klass = "lagg-till";
    laggTill.setAttribute("aria-expanded", "false");
  }
  const lista = h("div", { class: "kl-elever" }), verktyg = h("div");
  const antal = () => { const n = studentCount(cls); return `${n} ${n === 1 ? "elev" : "elever"}`; };
  const topp = huvud(vy, { rubrik: "Elever", info: antal(), knappar: laggTill ? [laggTill] : [] });

  let panel = null; // elevens eller klassens öppna detaljer
  const d = medDetaljer(vy, {
    lista: [topp, lista], sidnamn: "Elever",
    iAdressen: (id) => (id === KLASS_RAD ? { oppen: id } : { elev: id }),
    visa: (id) => {
      const elev = id !== KLASS_RAD && tabell.elev(id);
      if (id !== KLASS_RAD && !elev) return (panel = null);
      panel = elev ? elevPanel(vy, elev, { tabell, andrat }) : klassPanel(vy, { andrat });
      return { ...panel, stada: () => { panel?.stada(); panel = null; } };
    },
  });
  /** Matchdagen har slagits av eller på: raderna följer med. */
  const andrat = () => {
    verktygen?.uppdatera();
    store.notify();
  };

  let verktygen = null;
  const tabell = await elever.render(ctx, cls, lista, store, {
    laggTill: laggTill || undefined,
    verktyg,
    ritad: () => {
      topp.querySelector(".kl-antal").textContent = antal();
      verktygen?.uppdatera();
      if (!d.yta.vald) return;
      // Raden är ny: eleven kan vara borta, annars står detaljerna kvar som de var.
      const rad = [...lista.querySelectorAll("[data-lu-valj]")].find((b) => b.getAttribute("data-lu-valj") === d.yta.vald);
      if (!rad) return d.yta.uppdatera();
      rad.setAttribute("aria-current", "true");
      rad.closest("[data-lu-rad]").classList.add("lu-vald");
    },
    sokt: () => verktygen?.uppdatera(),
    andrad: (s, nytt) => panel?.andrad?.(s, nytt),
  });
  verktygen = await anpassningar.render(ctx, cls, verktyg, store, { lista, andrat: () => panel?.synkaPa() });

  const synka = () => {
    tabell.synka();
    verktygen.uppdatera();
    panel?.synkaPa();
  };
  return { el: d.el, visa: () => d.folj(nu.elev || nu.oppen), synka, stada: d.stada };
}
