// ============================================================================
// Rummet i 3D (#1018): maten till djuren. HÄR läggs en ny mat till, och bara här.
//
//   registreraMat({
//     id: "bar",
//     passar: (djur) => …                 vilka djur maten är till (en rad ur djurMed i djur-data.js)
//     mat: (sd, djur) => [{ id, namn, bild, antal, favorit }]     det eleven har att ge just nu, en knapp var.
//                                         Utan antal tar maten aldrig slut
//     tom: (namn, sd) => "…" | null       raden i stället för knappar när eleven inget har
//     ge: ({ djur, mat, namn, meId, laggUt }) => Promise<{ ok, text, hjarta, fira }>
//   });
//     hjarta = djuret får hjärtan. fira = konfetti. laggUt(djur) lägger en bit Mysterymat på golvet bredvid djuret
//
//   matTill(djur, sd, namn) → { knappar: [{ …mat, nyckel, ge }], rader: ["…"] }
//
// Samma id ersätter raden som finns. Alla regler och all sparning är appens egna funktioner: maten drar ur samma förråd
// och ger samma sak som i 2D-rummet.
// ============================================================================

import { CROPS } from "../art-garden.js";
import { BERRY_CROP_ID, feedPetBerry, isHungry } from "../data-pet.js";
import { farmFromData } from "../farm-core.js";
import { GARDEN_SYNS } from "../gard-syns.js";

const rader = [];

export function registreraMat(rad) {
  const i = rader.findIndex((r) => r.id === rad.id);
  if (i >= 0) rader[i] = rad;
  else rader.push(rad);
  return () => {
    const nu = rader.indexOf(rad);
    if (nu >= 0) rader.splice(nu, 1);
  };
}

export function matTill(djur, sd, namn) {
  const knappar = [], texter = [];
  for (const rad of rader) {
    if (!rad.passar(djur)) continue;
    const har = rad.mat(sd, djur);
    knappar.push(...har.map((mat) => ({ ...mat, nyckel: `${rad.id}:${mat.id}`, ge: (o) => rad.ge({ ...o, djur, mat, namn }) })));
    const text = !har.length && rad.tom?.(namn, sd);
    if (text) texter.push(text);
  }
  return { knappar, rader: texter };
}

/** Skörden i förrådet, som mat. */
export const skorden = (sd) => Object.entries(farmFromData(sd).inventoryHarvest).filter(([id, antal]) => CROPS[id] && antal > 0)
  .map(([id, antal]) => ({ id, namn: CROPS[id].name, bild: CROPS[id].emoji, antal }));

export const hungrig = (djur) => djur?.sort === "husdjur" && isHungry(djur.post);
export const vaxte = (namn, { stageUp, pet }) => (stageUp ? `${namn} växte till steg ${pet.stage}! 🎉` : "");

registreraMat({
  id: "mysterymat",
  passar: hungrig,
  mat: (sd) => (sd.appleCount > 0 ? [{ id: "apple", namn: "Mysterymat", bild: "🍎", antal: sd.appleCount }] : []),
  tom: () => "🍎 Du har ingen Mysterymat. Den finns i shoppen.",
  ge: ({ djur, namn, laggUt }) => laggUt(djur).then((ok) => (ok
    ? { ok, text: `Maten ligger på golvet. Snart kommer ${namn} och äter!` }
    : { ok, text: "Du har ingen Mysterymat kvar. Köp mer i shoppen! 🍎" })),
});

registreraMat({
  id: "bar",
  passar: hungrig,
  mat: (sd) => skorden(sd).filter(({ id }) => id === BERRY_CROP_ID).map((m) => ({ ...m, namn: "Magiskt bär" })),
  async ge({ djur, namn, meId }) {
    const res = await feedPetBerry(djur.id, meId);
    if (!res.ok) return { ok: false, text: GARDEN_SYNS ? "Bären är slut. Odla fler magiska bär på gården! 🫐" : "Bären är slut. Ge Mysterymat i stället! 🍎" };
    return { ok: true, hjarta: true, fira: res.stageUp, text: vaxte(namn, res) };
  },
});

const TUGGAR_MS = 8000;
const matade = new Map(); // djurets id → när det senast fick något gott

// Ett vanligt djur växer inte och blir aldrig hungrigt. Det blir bara glatt, och inget dras ur förrådet.
registreraMat({
  id: "gott",
  passar: (djur) => djur.sort === "djur",
  mat: skorden,
  tom: (namn) => (GARDEN_SYNS ? `Skörda grödor i odlingsbädden på gården, så kan du bjuda ${namn} på något gott! 🌱` : null),
  async ge({ djur, mat, namn }) {
    if (Date.now() - (matade.get(djur.id) ?? -Infinity) < TUGGAR_MS) return { ok: true, text: `${namn} tuggar fortfarande. Vänta en liten stund! 😋` };
    matade.set(djur.id, Date.now());
    return { ok: true, hjarta: true, text: `${namn} mumsar glatt på ${mat.namn.toLowerCase()}! ${mat.bild} 💚` };
  },
});
