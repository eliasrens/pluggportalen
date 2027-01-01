// ============================================================================
// Rummet i 3D (#1018): det som står i djurets panel. Ren logik, djur-panel.js ritar det.
//
//   djurKort(djur, { sd, namn, bitar, doper, nyklackt }) → {
//     titel, rader: ["…"], steg: [{ namn, lage }] | null, matare: { andel, text } | null,
//     fraga                texten över namnfältet, eller null när det inte ska synas
//     gava                 texten på knappen för dagens gåva, eller null
//     mat: [{ nyckel, namn, bild, antal, favorit }], matRader: ["…"]
//     plocka               så många matbitar går att plocka upp
//     kan: { klappa, dopa, lada }
//   }
// ============================================================================

import { getSpecies } from "../art-pets-creatures.js";
import { STAGE2_FEEDS, feedsToNextStage } from "../data-pet.js";
import { gardKort } from "./djur-gard.js";
import { aggKort } from "./djur-klack.js";
import { hungrig, matTill } from "./djur-mat.js";

const STEG = ["Bebis", "Halvstor", "Fullvuxen"];

/** Steget och mätaren, som i 2D-rummets panel. */
function vaxande({ post, art }, namn, ater) {
  const nu = post.stage || 1, namnen = getSpecies(art)?.stageNames ?? STEG, mal = feedsToNextStage(post.feedCount);
  const steg = [1, 2, 3].map((s) => ({ namn: namnen[s - 1] ?? STEG[s - 1], lage: s < nu ? "klar" : s === nu ? "nu" : "" }));
  if (!mal) return { steg, matare: null, rader: [`🌟 ${namn} är fullvuxen och behöver ingen mer mat. 💚`] };
  const fran = nu === 1 ? 0 : STAGE2_FEEDS, har = Math.max(0, mal.have - fran), behovs = mal.needed - fran, kvar = mal.needed - mal.have;
  return {
    steg, matare: { andel: Math.min(1, har / behovs), text: `🍎 ${har} / ${behovs}` },
    rader: ater ? [`Mata ${namn} ${kvar} gång${kvar === 1 ? "" : "er"} till, så växer ${namn} till nästa steg!`] : [],
  };
}

export function djurKort(djur, { sd, namn, bitar = 0, doper = false, nyklackt = false }) {
  const { sort, namn: eget } = djur, dopa = sort !== "agg" && sort !== "drake", mat = matTill(djur, sd, namn);
  const kort = {
    titel: namn, rader: [], steg: null, matare: null, gava: null,
    fraga: !dopa || (eget && !doper) ? null : eget ? `Vad ska ${namn} heta i stället?` : "Vad ska ditt djur heta?",
    mat: mat.knappar.map(({ nyckel, namn: n, bild, antal, favorit = false }) => ({ nyckel, namn: n, bild, antal, favorit })),
    matRader: mat.rader,
    plocka: sort === "husdjur" ? bitar : 0,
    kan: { klappa: dopa, dopa: dopa && !!eget && !doper, lada: true },
  };
  if (sort === "agg") Object.assign(kort, aggKort(djur, sd));
  if (sort === "gard" && djur.post) Object.assign(kort, gardKort(djur, namn));
  if (sort === "husdjur" && djur.post) {
    Object.assign(kort, vaxande(djur, namn, hungrig(djur)));
    const art = getSpecies(djur.art)?.name;
    if (nyklackt) {
      kort.titel = "Ägget har kläckts! 🎉";
      kort.rader.unshift(`Ur ägget kom en ${art ?? "varelse"}!`);
    } else if (art && eget) kort.rader.unshift(`Art: ${art}`);
  }
  return kort;
}
