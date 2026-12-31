// ============================================================================
// Pluggporten – Klassen → Vad eleverna ser (#995)
// ----------------------------------------------------------------------------
// Två delar: Områden, som visas först (val 1), och Spel och delar. Under områdena ligger
// Dölj övningslägen hopfällt (val 6). Delarna byggs i ser-omraden.js och ser-spel.js.
// Biblioteket är det enda som läses, som förut.
// ============================================================================

import { fallbar, flikar, h } from "../larare-ui/index.js";
import { doldaText, lagen, omradesval } from "./ser-omraden.js";
import { spelOchDelar } from "./ser-spel.js";
import { hamtaTill, huvud, medDetaljer } from "./sida.js";

const FLIKAR = [{ id: "omraden", text: "Områden" }, { id: "spel", text: "Spel och delar" }];

export async function sidan(vy) {
  const { store, nu } = vy;
  let spel = null; // Spel och delar, när den visas
  /** Delen som adressen pekar ut. En del av elevernas meny ligger under Spel och delar. */
  const delen = () => nu.del || (nu.oppen && nu.oppen !== "lagen" ? "spel" : "omraden");

  /** Dölj övningslägen: öppen när adressen säger det. Ritas om när områdena har ändrats. */
  function ovningslagen(library) {
    const vard = h("div");
    let ritad = null, oppnad = false;
    const info = h("span", { class: "lu-svag" });
    const rita = () => {
      info.textContent = doldaText(vy.cls, library);
      if (!oppnad || ritad?.osparat?.()) return;
      ritad = lagen(vy, library, { sparat: () => (info.textContent = doldaText(vy.cls, library)) });
      vard.replaceChildren(ritad);
    };
    const el = fallbar({ rubrik: "Dölj övningslägen i ett område", info, innehall: vard, niva: 2, onVaxla: (ut) => {
      oppnad = ut;
      if (ut && !ritad) rita();
      vy.oppnad(ut ? { oppen: "lagen" } : null);
    } });
    const knappen = el.querySelector(".lu-fallknapp");
    rita();
    const folj = () => {
      if ((knappen.getAttribute("aria-expanded") === "true") === (nu.oppen === "lagen")) return;
      knappen.click();
      if (nu.oppen === "lagen") el.scrollIntoView({ block: "start" });
    };
    return { el, rita, folj };
  }

  let lagesdel = null;
  const omradena = () => {
    const vard = h("div");
    hamtaTill(vard, "områdena", async () => {
      const library = await store.loadLibrary();
      lagesdel = ovningslagen(library);
      const val = omradesval(vy, library, { sparat: () => lagesdel.rita() });
      queueMicrotask(() => lagesdel?.folj());
      return library.length ? [val, h("div", { class: "kl-lagesdel" }, lagesdel.el)] : [val];
    }, () => delen() === "omraden");
    return vard;
  };
  const rita = (id) => {
    lagesdel = spel = null;
    if (id === "omraden") return omradena();
    spel = spelOchDelar(vy);
    return spel.el;
  };

  let urAdressen = false; // bakåtknappen eller en länk: adressen är redan rätt
  const val = flikar({
    namn: "Vad eleverna ser", val: FLIKAR, vald: delen(), rita,
    farByta: () => vy.farLamna(val.panel),
    onByt: (id) => {
      if (!urAdressen) vy.bytDel(id);
      d.yta.stang();
    },
  });
  const d = medDetaljer({ ...vy, oppnad: (detalj) => { if (!urAdressen) vy.oppnad(detalj); } }, {
    lista: [huvud(vy, { rubrik: "Vad eleverna ser" }), val.el], sidnamn: "Vad eleverna ser",
    iAdressen: (id) => ({ oppen: id }),
    visa: (id) => spel?.panel(id) || null,
  });

  return {
    el: d.el,
    visa() {
      nu.del = delen();
      urAdressen = true;
      val.byt(nu.del);
      urAdressen = false;
      if (nu.del === "spel") d.folj(nu.oppen === "byar" ? null : nu.oppen);
      spel?.byar?.folj();
      lagesdel?.folj();
    },
    stada: d.stada,
  };
}
