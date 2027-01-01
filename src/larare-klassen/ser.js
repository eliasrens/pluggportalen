// ============================================================================
// Pluggporten – Klassen → Vad eleverna ser (#995)
// ----------------------------------------------------------------------------
// Två delar: Områden, som visas först (val 1), och Spel och delar. Under områdena ligger
// Dölj övningslägen hopfällt (val 6). Delarna byggs i ser-omraden.js och ser-spel.js.
// Biblioteket är det enda som läses, som förut.
// ============================================================================

import { flikar, h } from "../larare-ui/index.js";
import { doldaText, lagen, omradesval } from "./ser-omraden.js";
import { spelOchDelar } from "./ser-spel.js";
import { fallMedAdress, hamtaTill, huvud, medDetaljer } from "./sida.js";

const FLIKAR = [{ id: "omraden", text: "Områden" }, { id: "spel", text: "Spel och delar" }];

export async function sidan(vy) {
  const { store, nu } = vy;
  let spel = null; // Spel och delar, när den visas
  /** Delen som adressen pekar ut. En del av elevernas meny ligger under Spel och delar. */
  const delen = () => nu.del || (nu.oppen && nu.oppen !== "lagen" ? "spel" : "omraden");

  /** Dölj övningslägen. Ritas om när områdena har ändrats, om inget där är osparat. */
  function ovningslagen(library) {
    const info = h("span");
    const antal = () => (info.textContent = doldaText(vy.cls, library));
    let ritad = null;
    const fall = fallMedAdress(vy, "lagen", { rubrik: "Dölj övningslägen i ett område", info, niva: 2, rita: () => (ritad = lagen(vy, library, { sparat: antal })) });
    antal();
    return { ...fall, om() { antal(); if (!ritad?.osparat?.()) fall.om(); } };
  }

  let lagesdel = null, omradeslistan = null;
  const omradena = () => {
    const vard = h("div");
    hamtaTill(vard, "områdena", async () => {
      const library = await store.loadLibrary();
      lagesdel = ovningslagen(library);
      const val = omradeslistan = omradesval(vy, library, { sparat: () => lagesdel?.om() });
      queueMicrotask(() => lagesdel?.folj());
      return library.length ? [val, h("div", { class: "kl-lagesdel" }, lagesdel.el)] : [val];
    }, () => delen() === "omraden");
    return vard;
  };
  const rita = (id) => {
    lagesdel = spel = omradeslistan = null;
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
    synka() {
      spel?.synka();
      omradeslistan?.synka?.();
      lagesdel?.om();
    },
    stada: d.stada,
  };
}
