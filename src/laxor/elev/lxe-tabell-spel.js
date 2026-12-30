// ============================================================================
// Läxor (#969, spec docs/UTVECKLINGSUPPDRAG_HAVSHOPPET.md §6.2): "Hoppa på isflak"
// – Havshoppet (src/hopp/) i läxans gångertabell. Vyn är lxe-tabell.js.
//
//   oppnaHavshoppet({ plats, yta, bilaga, meId, paLaddar, paStart, paSvar, paSluta, paSkriv, paFel })
//     → { stang() }
//     plats     elementet som spelet läggs i, i en egen helskärmsram
//     yta       elementet runt plats och myntraden: fyller hela ytan medan eleven spelar (#975)
//     paLaddar  ()          spelet laddas, första gången och vid "Hoppa igen"
//     paStart   ()          spelet är igång
//     paSvar    ({ ratt })  efter varje svar (mynt och sparning ligger i vyn)
//     paSluta   ()          eleven tryckte på Sluta. Resultatet visas här.
//     paSkriv   ()          "Nu kan du testa att skriva svaren"
//     paFel     ()          spelet gick inte att öppna (ingen WebGL, inget nät)
//     stang()   stänger spelet, resultatet och helskärmen. Inget av ovanstående
//               anropas efteråt, inte heller om spelet fortfarande laddades.
//
// Läxans tabeller och "även division" gäller. Rekordet sparas i webbläsaren per
// elev (hopp-logik.js). src/hopp/ laddas först när eleven trycker på knappen (#271).
// ============================================================================

import { getStudentData } from "../../data.js";
import { skapaHelskarmsram } from "../../helskarmsram.js";
import { foljSpelyta } from "../../spelyta.js";
import { el } from "../../ui.js";

const ord = (n) => (n === 1 ? "1 rätt svar" : `${n} rätta svar`);

export function oppnaHavshoppet({ plats, yta, bilaga, meId, paLaddar, paStart, paSvar, paSluta, paSkriv, paFel }) {
  const ram = skapaHelskarmsram(plats);
  let spel = null;
  let laddar = false;
  let stangt = false;
  let rekordFore = 0;
  let slutaFylla = () => {};
  let rullat = 0; // så långt var läxan rullad när eleven tryckte på knappen

  async function starta() {
    if (laddar || spel || stangt) return; // "Hoppa igen" två gånger i samma ögonblick: ett spel
    laddar = true;
    rullat = window.scrollY;
    paLaddar();
    try {
      const [{ startaHavshoppet }, { tabellFragor }, utseende] = await Promise.all([
        import("../../hopp/hopp-spel.js"),
        import("../../hopp/hopp-kallor.js"),
        getStudentData(meId).catch(() => null), // utan nät hoppar räven
      ]);
      if (stangt) return;
      const nytt = await startaHavshoppet({
        mount: ram.mount,
        kalla: tabellFragor({ tabeller: bilaga.tabeller, division: bilaga.division === true }),
        uid: meId,
        avatarId: utseende?.avatarId || undefined,
        avatarItems: utseende?.avatarItems || [],
        paSvar,
        paSluta: visaResultat,
      });
      if (stangt) return void nytt?.stada();
      spel = nytt;
      slutaFylla = foljSpelyta(yta);
      rekordFore = spel.spel.rekord;
      paStart();
      plats.scrollIntoView?.({ block: "start" });
    } catch (err) {
      if (stangt) return;
      console.warn("Läxor: Havshoppet kunde inte öppnas", err);
      paFel();
    } finally {
      laddar = false;
    }
  }

  function visaResultat({ ratt, langst, rekord }) {
    spel = null;
    paSluta();
    const kort = el(`<div class="lxe-tabell-klart lxe-tabell-hoppat">
      <h4 class="lxe-tabell-klart-rubrik" tabindex="-1">${ratt ? "Bra hoppat!" : "Vill du hoppa igen?"}</h4>
      <p><b>${rekord > rekordFore ? "Nytt rekord" : "Ditt rekord"}: ${rekord}</b></p>
      ${ratt ? `<p>Du fick ${ord(ratt)}. Längsta sträckan den här gången: ${langst}.</p>` : ""}
      <div class="lxe-tabell-knappar">
        <button type="button" class="lxe-knapp lxe-knapp-stor" data-skriv>Nu kan du testa att skriva svaren</button>
        <button type="button" class="lxe-knapp lxe-knapp-stor lxe-knapp-ljus" data-hoppa>Hoppa igen</button>
      </div>
    </div>`);
    kort.querySelector("[data-skriv]").addEventListener("click", paSkriv);
    kort.querySelector("[data-hoppa]").addEventListener("click", starta);
    ram.mount.replaceChildren(kort);
    slutaFylla(); // nu, så att läxan har sin vanliga höjd och kan rullas tillbaka till kortet
    window.scrollTo?.(0, rullat);
    kort.querySelector(".lxe-tabell-klart-rubrik").focus(); // inte en knapp: ett hållet Enter ska inte trycka på den
  }

  starta();
  return {
    stang() {
      stangt = true;
      spel?.stada();
      spel = null;
      slutaFylla();
      ram.stada();
      plats.replaceChildren();
    },
  };
}
