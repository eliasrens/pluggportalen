// ============================================================================
// Pluggporten – Klassen → Hur går det? (#995)
// ----------------------------------------------------------------------------
// Bara resultat: det som sticker ut överst (oversikt.js), sedan Ämnen, Per område, Prov
// eller ett spel (renderClassStats i teacher-class.js). Elevens detaljer visas till höger.
// Tabellerna bygger dem själva och lämnar dem hit genom teacher-detalj.js, både när man
// klickar på en rad och när adressen (?elev=) pekar ut den.
// ============================================================================

import { avatarEmoji } from "../avatars.js";
import { h } from "../larare-ui/index.js";
import { CLASS_SECTIONS } from "../teacher-classes-sections.js";
import { taEmotDetaljer } from "../teacher-detalj.js";
import { errText } from "../teacher-shared.js";
import { sattModuler } from "./moduler.js";
import { oversikt } from "./oversikt.js";
import { huvud, medDetaljer } from "./sida.js";

export async function sidan(vy) {
  const { ctx, cls, store, nu } = vy;
  const elever = new Map(store.state.students.map((s) => [s.id, s]));
  const klassens = (cls.studentIds || []).map((id) => elever.get(id)).filter(Boolean);
  const topp = h("div", { class: "kl-ut" }), resultat = h("div", { class: "kl-resultat" });
  const raden = (id) => [...resultat.querySelectorAll("[data-lu-valj]")].find((r) => r.getAttribute("data-lu-valj") === id);

  // --- Elevens detaljer ------------------------------------------------------------
  let oppen = null; // { id, plats }: där tabellen lägger detaljerna
  let fardig = null; // detaljer som är byggda innan ytan har öppnats
  let tangent = false; // öppnades med tangentbordet: fokus följer med
  const d = medDetaljer(vy, {
    lista: [huvud(vy, { rubrik: "Hur går det?" }), topp, resultat], sidnamn: "Hur går det?",
    iAdressen: (id) => ({ elev: id }),
    visa: (id) => {
      const elev = elever.get(id);
      if (!elev || (!fardig && !raden(id))) return (oppen = null);
      oppen = { id, plats: h("div", { class: "kl-statdetalj" }, fardig || h("p", { class: "lu-svag", role: "status" }, "Laddar…")) };
      return { rubrik: elev.namn || elev.username || elev.id, bild: avatarEmoji(elev.avatarId), innehall: oppen.plats };
    },
  });
  /** Låt tabellen bygga detaljerna för raden, som när man trycker Enter på den. */
  const tryckPa = (rad) => rad?.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
  const taEmot = (id, el) => {
    if (oppen?.id === id && d.yta.vald === id) return oppen.plats.replaceChildren(el);
    fardig = el;
    d.yta.oppna(id, { fokus: tangent });
    fardig = null;
  };
  d.el.addEventListener("keydown", () => (tangent = true), true);
  d.el.addEventListener("pointerdown", () => (tangent = false), true);

  // Tabellen ritas om vid sortering och filter: markeringen följer raden, och detaljerna får det nya urvalet.
  let nyttUrval = false;
  resultat.addEventListener("change", () => (nyttUrval = true), true);
  resultat.addEventListener("click", (e) => { if (e.target.closest(".lrt-src")) nyttUrval = true; }, true);
  let foljer = false; // adressen byts: ytan rättas när delen är ritad
  const omritad = new MutationObserver(() => {
    if (!d.yta.vald || foljer) return;
    const rad = raden(d.yta.vald);
    if (!rad) return resultat.querySelector(".spinner") ? undefined : d.yta.uppdatera();
    if (rad.getAttribute("aria-current") !== "true") {
      rad.setAttribute("aria-current", "true");
      rad.classList.add("lu-vald");
    }
    if (nyttUrval) tryckPa(rad);
    nyttUrval = false;
  });
  omritad.observe(resultat, { childList: true, subtree: true });

  // --- Resultaten ---------------------------------------------------------------------
  let visadDel = null; // delen som detaljerna hör till
  let stat = null, slut = false, sluta = null;
  const statistik = CLASS_SECTIONS.find((s) => s.key === "statistik");
  const ritad = statistik.render(ctx, cls, resultat, store, {
    tab: nu.del,
    onTab: (del) => {
      visadDel = del;
      vy.bytDel(del);
      const valet = document.activeElement;
      d.yta.stang();
      if (resultat.contains(valet)) valet.focus({ preventScroll: true });
    },
    onProgress: (progress) => topp.replaceChildren(...oversikt(klassens, progress, visaElev)),
    slaPa: async (modul, vid) => {
      await sattModuler(cls, { [modul]: true }, vid);
      store.notify();
    },
  }).then((s) => {
    stat = s;
    if (slut) s.stada();
  }, (err) => resultat.replaceChildren(h("p", { class: "lu-fel", role: "alert" }, `Kunde inte ladda statistiken: ${errText(err)}`)));
  /** Eleven i översikten: elevens detaljer i Ämnen. */
  async function visaElev(id) {
    await ritad;
    if (nu.del !== "amnen") {
      vy.bytDel("amnen");
      d.yta.stang();
      visadDel = await stat.visa("amnen");
    }
    if (d.yta.vald === id) return;
    d.folj(id);
    tryckPa(raden(id));
  }

  return {
    el: d.el,
    async visa() {
      sluta ||= taEmotDetaljer(taEmot);
      await ritad;
      if (slut || !stat) return;
      const { del, elev } = nu, fore = d.yta.vald;
      foljer = true;
      const visad = await stat.visa(del);
      foljer = false;
      if (slut || nu.del !== del || nu.elev !== elev) return; // läraren hann vidare
      if (visad !== del) vy.bytDel(visad, { steg: false }); // en del som klassen inte har ger den första
      d.folj(nu.elev);
      if (d.yta.vald && (d.yta.vald !== fore || visad !== visadDel)) tryckPa(raden(d.yta.vald));
      visadDel = visad;
    },
    synka: () => stat?.synka(),
    stada() {
      slut = true;
      sluta?.();
      omritad.disconnect();
      stat?.stada();
      d.stada();
    },
  };
}
