// ============================================================================
// Rummet i 3D (#1011): bilderna på elevens egna djur, och på kartans pokaler.
//
//   const bilder = skapaEgnaBilder({ hamtaSd, hamtaPokaler });
//   bilder.iScenen(id)     → SVG | { form, ladda } | null   `bildFor` i rum-scen.js (id = `djur:<id>` eller en pokal)
//   bilder.iLadan(djur)    → HTML, för en rad ur agdaDjur
//   bilder.namn(djur), bilder.namnPa(nyckel)   → namnet eleven ser, nyckel som i rum-mobler.js
//
// Djuren står stilla här. Promenader, klapp och mat hör till del C och Djur.
// ============================================================================

import { itemSvg } from "../art-items.js";
import { eggSvg } from "../art-pets.js";
import { creatureSvg, getSpecies } from "../art-pets-creatures.js";
import { spriteDelar, spriteRigHtml } from "../art-pet-sprites.js";
import { drakeSvg } from "../brakresan/art-drake.js";
import { kartmastareSvg } from "../hitta-ratt/hr-pokal-art.js";
import { petsFromData } from "../klass-membership.js";
import { getItem, itemIdFromKey } from "../shop-items.js";
import { agdaDjur } from "./rum-agda.js";
import { FONSTER, arDjur, djurId } from "./rum-ledigt.js";

const STANDARDNAMN = { drake: "Bråkdraken", agg: "Ägg" };

const laddaFil = (src) => new Promise((klar, fel) => {
  const img = new Image();
  img.onload = () => klar(img);
  img.onerror = () => fel(new Error(`bilden finns inte: ${src}`));
  img.src = src;
});

/** Djuren som är sammansatta av flera bilder, ritade som en. */
async function ritaDelar(art, steg) {
  const plan = await spriteDelar(art, steg);
  if (!plan) throw new Error(`delarna till ${art} gick inte att läsa`);
  const bilder = await Promise.all(plan.delar.map((d) => laddaFil(d.src)));
  const duk = document.createElement("canvas");
  duk.width = plan.bredd;
  duk.height = plan.hojd;
  const g = duk.getContext("2d");
  plan.delar.forEach((d, i) => g.drawImage(bilder[i], d.x, d.y, d.w, (d.w * bilder[i].naturalHeight) / bilder[i].naturalWidth));
  return duk;
}

export function skapaEgnaBilder({ hamtaSd, hamtaPokaler }) {
  const steg = (id) => petsFromData(hamtaSd() || {}, "aldre-husdjur").find((p) => p?.id === id)?.stage || 1;
  const arSprite = (art) => getSpecies(art)?.kind === "sprite";

  function svg({ id, sort, art }) {
    if (sort === "drake") return drakeSvg(hamtaSd()?.brakdrake?.level || 0, { hus: true });
    if (sort === "agg") return eggSvg(getSpecies(art)?.egg);
    if (sort === "husdjur") return creatureSvg(art, "", steg(id));
    return itemSvg(art);
  }

  const namn = ({ namn: eget, sort, art }) => eget || STANDARDNAMN[sort] || getSpecies(art)?.name || getItem(art)?.name || "Djur";

  return {
    namn,
    namnPa(nyckel) {
      if (nyckel === FONSTER) return "Fönstret";
      if (arDjur(nyckel)) return namn(agdaDjur(hamtaSd()).find((d) => d.id === djurId(nyckel)) ?? {});
      const id = itemIdFromKey(nyckel);
      return getItem(id)?.name ?? hamtaPokaler()?.find((p) => p.nyckel === id)?.namn ?? "Hemlig sak";
    },
    iScenen(id) {
      if (!arDjur(id)) {
        const pokal = hamtaPokaler()?.find((p) => p.nyckel === id);
        return pokal ? (pokal.ritning ? pokal.ritning({}) : kartmastareSvg(pokal)) : null;
      }
      const djur = agdaDjur(hamtaSd()).find((d) => d.id === djurId(id));
      if (!djur) return null;
      if (djur.sort === "husdjur" && arSprite(djur.art)) return { form: 340 / 360, ladda: () => ritaDelar(djur.art, steg(djur.id)) };
      return svg(djur);
    },
    iLadan(djur) {
      if (djur.sort === "husdjur" && arSprite(djur.art)) return `<span class="rum3d-sprite">${spriteRigHtml(djur.art, steg(djur.id), "") || "🐾"}</span>`;
      return svg(djur) || "🐾";
    },
  };
}
