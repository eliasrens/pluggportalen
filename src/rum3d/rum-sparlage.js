// ============================================================================
// Rummet i 3D (#1011): det eleven får veta om sparningen.
//
//   const sparlage = skapaSparlage({ meId, rummet, visa })
//     rummet() → { hud, stangd }     visa() ritar om rummet
//   sparlage.vid(lage)      läget från rum-spara.js
//   sparlage.nyHud(hud)     knapparna och raderna är nya: raden om det osparade ska stå kvar
//   sparlage.kvar()         eleven lämnade rummet och allt gick inte att spara
// ============================================================================

import { currentStudentId } from "../data.js";
import { flash } from "../ui.js";
import { TUGGA_NEKAD } from "./rum-mat.js";

const TEXT = {
  fel: "Rummet gick inte att spara just nu. Inget försvinner. Vi försöker igen.",
  drojer: "Rummet är inte sparat än. Är du ansluten till nätet?",
  sparat: "Nu är rummet sparat.",
  kvar: "Det sista du ändrade i rummet är inte sparat än. Det sparas nästa gång du öppnar rummet här.",
};

export function skapaSparlage({ meId, rummet, visa }) {
  let osparat = false;
  const kvar = () => { if (currentStudentId() === meId) flash(TEXT.kvar, true); };
  return {
    kvar,
    nyHud(hud) { if (osparat) hud.osparat(TEXT.fel); },
    vid(lage) {
      const { hud, stangd } = rummet();
      if (lage === "fel" || lage === "drojer") {
        // Har eleven redan lämnat rummet och servern inte svarar får hen veta det där hen är.
        if (stangd && lage === "drojer" && !osparat) kvar();
        osparat = true;
        hud?.osparat(TEXT[lage]);
      } else if (lage === "sparat" && osparat) {
        osparat = false;
        hud?.osparat("");
        hud?.sag(TEXT.sparat);
      } else if (lage === "tugga") {
        visa();
        if (!stangd) hud?.sag(TUGGA_NEKAD);
      }
    },
  };
}
