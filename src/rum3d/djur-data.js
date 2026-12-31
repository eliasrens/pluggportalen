// ============================================================================
// Rummet i 3D (#1018): det 3D-rummet behöver veta om varje djur. Ren logik ur studentData.
//
//   djurMed(sd) → [{ id, sort, art, namn, nyckel, post, matt, bild }]    raderna ur agdaDjur, med
//     nyckel   djurets nyckel i scenen
//     post     djurets egen post: ur pets, farm.animals eller brakdrake. null för vanliga djur
//     matt     { hojd, bredd, gar } i meter, och om djuret går omkring
//     bild     en text som är en annan när djuret ser annorlunda ut (kläckt, vuxit, ny nivå)
//   skylten(djur, namn) → texten på namnskylten
//   humor(post)         → tecknet för hur ett gårdsdjur trivs
//   lampan(sd)          → har eleven värmelampan?
// ============================================================================

import { itemSize } from "../art-items.js";
import { drakeMatt } from "../brakresan/art-drake.js";
import { LAMP_ITEM_ID } from "../data-pet.js";
import { farmFromData, giftReadyIn, moodForTrivsel, trivselNow } from "../farm-core.js";
import { petsFromData } from "../klass-membership.js";
import { aggHojd } from "./djur-agg.js";
import { agdaDjur } from "./rum-agda.js";
import { djurNyckel } from "./rum-ledigt.js";

const MIN = { glad: "😊", nojd: "🙂", less: "🙁" }; // gårdsdjurens humör
const METER = 0.21; // av 2D-rummets längdmått (rem): en hund blir 0,75 meter hög
const HUSDJUR = [0.67, 0.92, 1.2]; // höjden i steg 1–3, samma förhållande som i 2D-rummet
const AGG = 0.5; // bredden
// Draken växer med varje nivå, men långsammare än i 2D: på nivå 15 ska den få plats i ett litet rum.
const DRAKE = 0.00515, DRAKE_VAXER = 0.55;

export const drakNiva = (post) => Math.max(1, Math.min(15, Math.floor(Number(post?.level)) || 1));

function matten({ sort, art }, post) {
  if (sort === "agg") return { hojd: aggHojd(art), bredd: AGG, gar: false };
  if (sort === "husdjur") {
    const hojd = HUSDJUR[(post?.stage || 1) - 1] ?? HUSDJUR[2];
    return { hojd, bredd: hojd * 0.95, gar: true };
  }
  if (sort === "drake") {
    const { vb: [, , b, h], faktor } = drakeMatt(drakNiva(post)), k = DRAKE * faktor ** DRAKE_VAXER;
    return { hojd: h * k, bredd: b * k, gar: false };
  }
  const { w, h } = itemSize(art);
  return { hojd: h * METER, bredd: w * METER, gar: true };
}

export function djurMed(sd) {
  const poster = new Map([
    ...petsFromData(sd || {}, "aldre-husdjur").filter(Boolean).map((p) => [`pet ${p.id}`, p]),
    ...farmFromData(sd).animals.map((a) => [`gard ${a.uid}`, a]),
  ]);
  return agdaDjur(sd).map((d) => {
    const post = d.sort === "drake" ? sd.brakdrake : poster.get(`${d.sort === "gard" ? "gard" : "pet"} ${d.id}`) ?? null;
    const ny = { ...d, nyckel: djurNyckel(d.id), post: d.sort === "djur" ? null : post };
    const steg = d.sort === "husdjur" ? post?.stage || 1 : d.sort === "drake" ? drakNiva(post) : 0;
    return Object.assign(ny, { matt: matten(ny, ny.post), bild: [d.sort, d.art, steg].join() });
  });
}

export const humor = (post, nu = Date.now()) => MIN[moodForTrivsel(trivselNow(post, nu))];
export const lampan = (sd) => (sd?.ownedItems || []).includes(LAMP_ITEM_ID);

export function skylten({ sort, namn: eget, post }, namn, nu = Date.now()) {
  if (sort === "agg") return "ruvar…";
  if (sort === "gard" && post) return `${giftReadyIn(post, nu) ? "🎁" : ""}${humor(post, nu)} ${namn}${eget ? "" : " ✏️"}`;
  return eget || sort === "drake" ? namn : `${namn} ✏️`;
}
