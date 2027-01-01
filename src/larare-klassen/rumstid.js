// ============================================================================
// Pluggporten – Vad eleverna ser → Spel och delar: raden Rumstid (#1023, #1049)
// ----------------------------------------------------------------------------
// Klockan i elevernas 3D-rum, av och på för klassen. Inte en del i elevernas meny, så raden
// räknas inte i "x av y på" och rörs inte av Visa alla. Bara exakt true är på.
//
// Går det inte att spara frågar vi servern vad som gäller, för svaret kan ha kommit bort
// efter att den hade sparat. cls.rumstid är alltid det som servern senast har svarat.
// ============================================================================

import { lasRumstid, sparaRumstid } from "../data-class-rumstid.js";
import { avsnitt, h, rad, rader, reglage } from "../larare-ui/index.js";
import { iTur } from "./tur.js";

const MINUTER = { start: 5, hogst: 20 }; // samma som RUMSTID i rum3d/rum-tal.js, testet jämför
const IKON = "⏳", UNDER = "Klocka i elevernas rum";

const ar = (cls) => cls.rumstid === true;
const ord = (pa) => (pa ? "på" : "av");

/** Spara läget och uppdatera cls. Kastar ett fel som läraren förstår när det inte blev som hen valde. */
async function spara(cls, pa, { skriv, las }) {
  try {
    await skriv(cls.id, pa);
    cls.rumstid = pa;
    return;
  } catch (err) {
    console.warn("Rumstid gick inte att spara", err);
    if (/permission-denied/.test(err?.code)) throw new Error("Kontot får inte ändra den här klassen.");
  }
  try {
    cls.rumstid = await las(cls.id);
  } catch (err) {
    console.warn("Rumstid gick inte att läsa om", err);
    throw new Error("Servern svarar inte, så vi vet inte om ändringen kom fram. Kontrollera nätet och ladda om sidan.");
  }
  if (ar(cls) !== pa) throw new Error(`Rumstid är fortfarande ${ord(!pa)}. Försök igen.`);
}

/** { el, synka(), panel() } för klassen. andrat() anropas när läget har sparats, panel() svarar som i ser-spel.js. */
export function rumstidsdel(cls, { andrat, skriv = sparaRumstid, las = lasRumstid }) {
  const namn = cls.name || cls.id;
  const r = reglage({ namn: `Rumstid för ${namn}`, pa: ar(cls), spara: async (pa) => {
    await iTur(cls, () => spara(cls, pa, { skriv, las }), { vad: `Rumstid ${ord(pa)}`, vid: r.knapp });
    andrat();
  } });
  return {
    el: h("section", {}, avsnitt("Mitt rum"), rader(rad({ id: "rumstid", namn: "Rumstid", bild: IKON, under: UNDER, reglage: r }))),
    synka: () => r.satt(ar(cls)),
    panel() {
      const lage = h("p", { class: "lu-brod", role: "status" });
      const andrad = () => { lage.textContent = ar(cls) ? `På för ${namn}.` : `Av för ${namn}. Eleverna har ingen klocka i rummet.`; };
      andrad();
      return {
        rubrik: h("span", {}, h("span", { class: "kl-panelikon", "aria-hidden": "true" }, IKON), "Rumstid"), under: UNDER,
        innehall: [h("div", { class: "kl-panelhuvud" }, lage),
          h("div", {}, h("p", { class: "lu-hjalp" }, `Eleverna får ${MINUTER.start} minuter per dag i sitt rum från början och mer tid när de pluggar, högst ${MINUTER.hogst} minuter. När tiden är slut kan de plugga mer, eller räkna ihop lite extra tid direkt i rummet.`),
          h("p", { class: "lu-hjalp" }, "Går en elev i flera klasser gäller klockan bara om alla klasserna har Rumstid på."))],
        andrad,
        stada() {},
      };
    },
  };
}
