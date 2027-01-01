// ============================================================================
// Rummet i 3D (#1019): äta maten. Stå vid rätten och tryck E, en tugga i taget.
//
//   const sluta = skapaMat({ yta, rummet })     yta = där "Nom!" visas, rummet() → { scen }
//   sluta()                                     tar bort raden ur registret i rum-anvand.js
//   TUGGA_NEKAD                                 beskedet när servern sa nej (vidLage("tugga") i rum-spara.js)
//
// Stegen är desamma som i 2D: hel, 3/4, 1/2, 1/4 och borta. Då ligger rätten hel i lådan. Vad som sparas står vid
// `tugga` i rum-andra.js: bara `matTugg` och `tre`, aldrig 2D-rummets `placements`.
// ============================================================================

import { sound } from "../fx.js";
import { MAT_TUGGOR } from "../mat-katalog.js";
import { getItem } from "../shop-items.js";
import { tugga } from "./rum-andra.js";
import { registrera } from "./rum-anvand.js";

const NOM_MS = 900; // som animationen i styles/54-dekormat.css
export const TUGGA_NEKAD = "Tuggan kunde inte sparas. Försök igen.";

/** Bubblan ovanför rätten. `nyckel` måste stå kvar i scenen. */
function nom(yta, scen, nyckel, text) {
  const o = scen?.tre.saker.objekt(nyckel);
  if (!o) return;
  const p = o.grupp.position.clone();
  p.y += o.recept.hojd;
  p.project(scen.tre.kamera);
  const el = document.createElement("div");
  el.className = "mat-nom-bubbla";
  el.setAttribute("aria-hidden", "true");
  el.textContent = text;
  el.style.left = `${((p.x + 1) / 2) * 100}%`;
  el.style.top = `${((1 - p.y) / 2) * 100}%`;
  yta.append(el);
  setTimeout(() => el.remove(), NOM_MS);
}

export function skapaMat({ yta, rummet }) {
  return registrera({
    id: "ata",
    passar: (sak) => !!getItem(sak.id)?.mat,
    text: () => "ta en tugga",
    gor(sak, v) {
      const svar = v.spar.andra(tugga, { id: sak.id });
      if (!svar.ok) return v.sag(svar.text);
      const slut = svar.steg >= MAT_TUGGOR;
      sound.nom();
      nom(yta, rummet().scen, sak.nyckel, slut ? "Mums!" : "Nom!"); // före visa(): sedan är en uppäten rätt borta
      v.visa();
      if (slut) v.sag(`😋 Mums! ${getItem(sak.id).name} är uppäten. Den ligger hel i lådan igen.`);
    },
  });
}
