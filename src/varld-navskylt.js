// ============================================================================
// Pluggporten – nav-skyltar i husvärlden (by-/skol-nivån)
// ----------------------------------------------------------------------------
// Ersätter de gamla nav-knapparna ("Andra byar" på klassbyn, "Min by" i skolan)
// med små trä-SKYLTAR nere i vänstra hörnet – EXAKT samma skylt-komponent och
// klick-som-zoom-känsla som gårdskylten vid det egna huset (art-hus-ute.js:
// navSkyltSvg → samma skyltMarkup). Hem/eget hus och "tillbaka till min by" nås
// dessutom genom att klicka på det egna huset/den egna byn (kvar i pages-varld).
//
//   by-nivå (klassbyn):  skylt "Andra byar"  → zoomar ut till skolan (#/elev/skolan)
//   (Ingen "Min by"-skylt – tillbaka till egna byn sker genom att klicka på den.)
//   hus-nivå (framsidan): skylt "Till gården" (nere till HÖGER, .hoger) →
//   baksidan/gården (#/elev/gard, issue #328). Tillbaka därifrån sker via
//   ut-knappen ("Till framsidan", #697), så gården behöver ingen egen skylt.
//
// Skyltarna är overlay-UI (i .varld-ui), inte scen-element, så de återanvänds
// aldrig av grannby-vyn (som ritar med samma mountByScen). visa() styr vilken
// skylt som syns per nivå; kameraövergångarna (varld-kamera.js) rörs inte.
// ============================================================================

import { el } from "./ui.js";
import { navSkyltSvg } from "./art-hus-ute.js";

/**
 * Bygg en klickbar nav-skylt (samma trä-skylt som gårdskylten) och koppla klick
 * + tangentbord (Enter/Space) till `onClick`. role=button + aria-label gör den
 * lika tillgänglig som gårdskyltens #klasskylt.
 */
function byggSkylt({ id, rad1, rad2 = "", aria, onClick, klass = "" }) {
  const skyltEl = el(`<div class="varld-navskylt${klass ? ` ${klass}` : ""}" id="${id}" role="button" tabindex="0"
    aria-label="${aria}" hidden>${navSkyltSvg({ rad1, rad2 })}</div>`);
  skyltEl.addEventListener("click", onClick);
  skyltEl.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onClick();
    }
  });
  return skyltEl;
}

/**
 * Skapa och montera nav-skyltarna i `ui` (.varld-ui-overlayn).
 *
 * @param {object} o
 * @param {HTMLElement} o.ui           overlay-lagret skyltarna läggs i (.varld-ui)
 * @param {() => void} o.onAndraByar   klick på "Andra byar" (by-nivån)
 * @param {(() => void)|null} o.onTillGarden  klick på "Till gården" (hus-nivån). null = gården är gömd, ingen skylt (#1027)
 * @returns {{ visa(nivaId:string, flerByar:boolean):void }}
 *   `visa` visar rätt skylt för nivån (och "Andra byar" bara om det finns fler
 *   klasser att titta på) och döljer alla på övriga nivåer.
 */
export function mountNavSkyltar({ ui, onAndraByar, onTillGarden }) {
  const bySkylt = byggSkylt({
    id: "by-skylt",
    rad1: "Andra byar",
    aria: "Andra byar. Zooma ut och se andra klassers byar",
    onClick: onAndraByar,
  });
  // "Till gården" på framsidan (issue #328): nere till HÖGER (.hoger) så den
  // inte krockar med gårdskylten/grusgången som redan bor i vänstra hörnet.
  const gardSkylt = onTillGarden && byggSkylt({
    id: "gard-skylt",
    rad1: "Till gården",
    rad2: "– baksidan ➔ –",
    aria: "Till gården. Gå runt huset till baksidan och gården",
    onClick: onTillGarden,
    klass: "hoger",
  });
  ui.append(bySkylt);
  if (gardSkylt) ui.append(gardSkylt);

  return {
    visa(nivaId, flerByar) {
      // "Andra byar" bara på klassbyn och bara om det finns fler än egna klassen.
      // (Ingen "Min by"-skylt – man klickar på sin egen by för att komma tillbaka.)
      bySkylt.hidden = !(nivaId === "by" && flerByar);
      // "Till gården" bara på det egna husets framsida.
      if (gardSkylt) gardSkylt.hidden = nivaId !== "hus";
    },
  };
}
