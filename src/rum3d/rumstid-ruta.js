// ============================================================================
// Rumstid (#1022): rutan när tiden är slut. Här kan eleven också räkna gångertal och få mer tid.
//
//   const ruta = skapaTidsruta({ vid })
//     vid { tillbaka(), ratt(), skot() → Promise<text>, harLaxor() → Promise<bool> }     ratt() = ett rätt svar
//   ruta.el
//   ruta.visa({ kvar, ger, djur })   kvar = sekunder eleven har, ger = vad nästa rätta svar ger, djur = finns det djur att ta hand om?
//   ruta.stada()
//
// Snabbsvaret håller kvar tangentbordet i svarsfältet. Därför börjar räkningen först på en knapp, och Escape slutar.
// ============================================================================

import { tabellKalla } from "../laxor/elev/lxe-tabell-logik.js";
import { mountFastAnswer } from "../mult/fast-answer.js";
import { checkMultAnswer } from "../mult/generator.js";
import { go } from "../ui.js";
import { h } from "./djur-panel.js";
import { RUMSTID } from "./rum-tal.js";
import { klocktext } from "./rumstid-rakna.js";

const TABELLER = [2, 3, 4, 5, 6, 7, 8, 9];
const TEXT = {
  slut: "Rumstiden är slut. Ditt rum väntar på dig.",
  mer: `Räkna gångertal och få mer tid. Varje rätt svar ger ${RUMSTID.snabbSekPerSvar} sekunder.`,
  mynt: `Du får också ${RUMSTID.sekPerMynt} sekunder för varje mynt du tjänar när du pluggar.`,
  klart: "Du har räknat ihop all extra tid för i dag.",
  fel: "Det gick inte just nu. Försök igen om en stund.",
};

/** Gångertal där båda talen är 2 till 9. tabellKalla blandar annars in 0, 1 och 10. */
export function gangertal(o) {
  const kalla = tabellKalla({ tabeller: TABELLER }, o), lagom = (n) => n >= 2 && n <= 9;
  return {
    missad: kalla.missad,
    next() {
      let q = kalla.next();
      for (let i = 0; i < 200 && !(lagom(q.a) && lagom(q.b)); i++) q = kalla.next();
      return q;
    },
  };
}

function laddaCss() {
  if (document.querySelector?.('link[data-rumstid="fa"]')) return;
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = new URL("../mult/fast-answer.css", import.meta.url).href;
  link.setAttribute("data-rumstid", "fa");
  document.head.appendChild(link);
}

export function skapaTidsruta({ vid }) {
  let snabb = null, stangd = false, ger = 0;
  const knapp = (text, gor, klass = "") => h("button", { type: "button", klass: `varld-knapp ${klass}`, text, gor });

  const rubrik = h("h2", { id: "rum3d-slut-rubrik" }), har = h("p", { klass: "rum3d-slut-har", role: "status" });
  const tillbaka = knapp("Tillbaka in i rummet", () => vid.tillbaka(), "rum3d-slut-ja");
  const laxor = knapp("🎒 Läxor", () => go("#/elev/laxor")), plugga = knapp("📚 Plugga", () => go("#/elev/plugga"));
  const djur = knapp("🐾 Mata djuren och hämta gåvor", skot), djurRad = h("p", { role: "status" });
  const rakna = knapp("✖️ Räkna", borja), sluta = knapp("Sluta räkna", slutaRakna);
  const mer = h("p"), svar = h("div", { klass: "rum3d-slut-fa" });
  const start = h("div", { klass: "rum3d-slut-del" }, mer, rakna, h("div", { klass: "rum3d-slut-rad" }, laxor, plugga), djur, djurRad);
  const ovning = h("div", { klass: "rum3d-slut-del" }, svar, sluta);
  const kort = h("div", { klass: "rum3d-slut-kort" }, rubrik, har, tillbaka, start, ovning);
  const el = h("section", { klass: "rum3d-slut", tabindex: "-1", "aria-labelledby": "rum3d-slut-rubrik" }, kort);
  laxor.hidden = ovning.hidden = tillbaka.hidden = djurRad.hidden = true;
  laddaCss();
  Promise.resolve().then(vid.harLaxor).then((ja) => { laxor.hidden = !ja; }, (err) => console.warn("Rumstid: läxorna", err));

  function borja() {
    if (snabb || !(ger > 0)) return;
    start.hidden = true;
    ovning.hidden = false;
    const source = gangertal();
    snabb = mountFastAnswer(svar, {
      source, check: checkMultAnswer,
      onAnswer({ question, result }) {
        if (result.correct) vid.ratt();
        else source.missad(question);
      },
    });
  }
  function slutaRakna() {
    if (!snabb) return;
    snabb.destroy();
    snabb = null;
    ovning.hidden = true;
    start.hidden = false;
    (tillbaka.hidden ? rakna.hidden ? el : rakna : tillbaka).focus();
  }

  async function skot() {
    djur.disabled = true;
    const text = await vid.skot().catch((err) => {
      console.warn("Rumstid: djuren", err);
      return TEXT.fel;
    });
    if (stangd) return;
    djur.disabled = false;
    djurRad.textContent = text;
    djurRad.hidden = false;
    if (djur.hidden || !el.contains(document.activeElement)) el.focus();
  }

  el.addEventListener("keydown", (e) => {
    e.stopPropagation(); // siffrorna och pilarna är inte rummets
    if (e.key === "Escape" && snabb) {
      e.preventDefault();
      slutaRakna();
    }
  });

  const skriv = (nod, text) => { if (nod.textContent !== text) nod.textContent = text; };
  return {
    el,
    visa(lage) {
      ger = lage.ger;
      const tid = klocktext(lage.kvar), inne = lage.kvar > 0;
      skriv(rubrik, inne ? "Du kan gå in i ditt rum igen." : TEXT.slut);
      skriv(har, inne ? `Du har ${tid}.` : "");
      har.hidden = tillbaka.hidden = !inne;
      skriv(mer, ger > 0 ? `${TEXT.mer} ${TEXT.mynt}` : TEXT.klart);
      rakna.hidden = !(ger > 0);
      if (!(ger > 0)) slutaRakna();
      djur.hidden = !lage.djur;
    },
    stada() {
      stangd = true;
      snabb?.destroy();
      snabb = null;
      el.remove();
    },
  };
}
