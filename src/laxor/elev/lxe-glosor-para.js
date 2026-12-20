// ============================================================================
// Läxor E (#943, §4.2 steg 2): "Para ihop" – Plugga-spelets bräde
// (games-match.js mountPara, laddas först när steget väljs) med gloslistan som
// par. Högst 6 par per bräde (som i Plugga); längre listor blir flera bräden.
// Inga mynt här (§4.4: uppvärmning). Steg-gränssnittet: lxe-glosor-delat.js.
// ============================================================================

import { STANG_KNAPP, klartRuta } from "./lxe-glosor-delat.js";
import { paraOmgangar } from "./lxe-glosor-logik.js";

export function paraIhop({ yta, g }) {
  let avbruten = false;
  let bradena = paraOmgangar(g.kort);
  let nr = 0;
  let fel = 0;
  let timer = 0;

  async function rita() {
    yta.innerHTML = `
      <div class="lxe-glos-para">
        <p class="lxe-glos-status">${bradena.length > 1 ? `Bräde <b>${nr + 1}</b> av ${bradena.length}` : `${bradena[0].length} par`}</p>
        <div class="lxe-glos-para-brade" data-brade><p class="lxe-tyst">Laddar …</p></div>
        ${STANG_KNAPP}
      </div>`;
    let mountPara;
    try {
      ({ mountPara } = await import("../../games-match.js"));
    } catch (err) {
      console.warn("Läxor: Para ihop kunde inte laddas", err);
      if (!avbruten) yta.querySelector("[data-brade]").innerHTML = `<p class="lxe-tyst">Para ihop går inte att öppna just nu. Prova att ladda om sidan.</p>`;
      return;
    }
    if (avbruten) return;
    const par = bradena[nr].map((k) => ({ id: k.id, term: k.fram, definition: k.bak }));
    mountPara(yta.querySelector("[data-brade]"), par, {
      hint: `Klicka på ett ord på ${g.fran.toLocaleLowerCase("sv")} och sedan på ordet på ${g.till.toLocaleLowerCase("sv")} som betyder samma sak.`,
      onDone: ({ mistakes }) => {
        fel += mistakes;
        timer = setTimeout(() => !avbruten && klart(), 600);
      },
    });
  }

  function klart() {
    const sist = nr >= bradena.length - 1;
    yta.innerHTML = klartRuta(sist
      ? {
        emoji: "🎉",
        rubrik: fel === 0 ? "Alla par rätt – helt utan fel!" : `Alla par klara! ${fel} felförsök.`,
        knappar: `<button type="button" class="lxe-knapp lxe-knapp-stor" data-act="nasta-steg" data-till="skriv">Skriv →</button>
          <button type="button" class="lxe-knapp lxe-knapp-stor lxe-knapp-ljus" data-act="para-igen">Spela igen</button>`,
      }
      : {
        emoji: "👍",
        rubrik: `Bra! Bräde ${nr + 1} av ${bradena.length} klart.`,
        knappar: `<button type="button" class="lxe-knapp lxe-knapp-stor" data-act="para-nasta">Nästa bräde →</button>`,
      });
    yta.querySelector(".lxe-glos-knappar button").focus();
  }

  function klick(e) {
    const act = e.target.closest("[data-act]")?.dataset.act;
    if (act === "para-nasta") {
      nr++;
      rita();
    } else if (act === "para-igen") {
      bradena = paraOmgangar(g.kort);
      nr = 0;
      fel = 0;
      rita();
    }
  }

  yta.addEventListener("click", klick);
  rita();
  return () => {
    avbruten = true;
    clearTimeout(timer);
    yta.removeEventListener("click", klick);
  };
}
