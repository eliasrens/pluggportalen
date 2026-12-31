// ============================================================================
// Rummet i 3D (#1011, #1019): raderna som hjälper eleven när något är tomt. Ren logik.
//
//   tomtRum(m, spar) → texten i rummet medan det är tomt, annars ""
//   tomLada(spar)    → texten i lådan när inga saker ligger där
// ============================================================================

import { agdaDjur, agdaSaker } from "./rum-agda.js";
import { ladan } from "./rum-lada.js";

const TEXT = {
  valkommen: "Välkommen till ditt rum i 3D! Alla dina saker ligger i lådan. Dra ut dem och möblera som du vill.",
  utanSaker: "Välkommen till ditt rum i 3D! Du har inga saker än. Köp möbler i shoppen.",
  inget: "Du har inga saker än. Köp möbler i shoppen.",
  framme: "Alla dina saker står framme. 🎉",
};
const arTomt = (rum) => !Object.keys(rum.saker).length && !Object.keys(rum.djur).length;

export function tomtRum(m, { sd, pokaler }) {
  if (!arTomt(m.rum)) return "";
  if (m.rumLista.every(arTomt)) return agdaSaker(sd, pokaler).length || agdaDjur(sd).length ? TEXT.valkommen : TEXT.utanSaker;
  const { flikar, djur, okanda } = ladan(sd, { pokaler }), kvar = flikar.length || djur.length || okanda.length;
  return `Rum ${m.rum.index + 1} är tomt. ${kvar ? "Dra ut saker ur lådan och möblera det." : "Alla dina saker står i andra rum."}`;
}

export const tomLada = ({ sd, pokaler }) => (agdaSaker(sd, pokaler).length ? TEXT.framme : TEXT.inget);
