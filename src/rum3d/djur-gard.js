// ============================================================================
// Rummet i 3D (#1018): hästen, kon och grisen. Trivseln, favoritmaten och dagens gåva, med gårdens egna regler.
//
//   gardKort(djur, namn) → { matare, rader, gava }   det som står i panelen
//   hamtaGava(djur, namn, meId) → Promise<{ ok, text, fira }>
// ============================================================================

import { CROPS } from "../art-garden.js";
import { claimFarmAnimalGift, feedFarmAnimal, feedFarmAnimalHay } from "../data-farm.js";
import { FARM_GIFT_COINS, FEED_TRIVSEL, FODER_FOR, GIFT_MIN_TRIVSEL, giftReadyIn, trivselNow } from "../farm-core.js";
import { GARDEN_SYNS } from "../gard-syns.js";
import { MYNT_DAG_TAK_TEXT } from "../mynt-dag.js";
import { humor } from "./djur-data.js";
import { registreraMat, skorden } from "./djur-mat.js";

// Är gården gömd går det inte att odla. Då äter alla tre hö, som är gratis och ger samma sak (#1027).
const HO = { name: "Hö", emoji: "🌾" };
const favorit = ({ art }) => (GARDEN_SYNS ? CROPS[FODER_FOR[art]] : HO);
const matnamn = (m) => (m ? `${m.name.toLowerCase()} ${m.emoji}` : "sin favoritmat");

export function gardKort(djur, namn) {
  const { post } = djur, trivsel = trivselNow(post), redo = giftReadyIn(post), fav = favorit(djur);
  return {
    matare: { andel: trivsel / 100, text: `${humor(post)} Trivsel ${trivsel} av 100` },
    gava: redo ? `🎁 Hämta dagens gåva (+${FARM_GIFT_COINS} mynt)` : null,
    rader: [
      fav && `${namn} älskar ${matnamn(fav)}. ${GARDEN_SYNS ? "En" : "Lite"} om dagen håller humöret på topp!`,
      !redo && (trivsel >= GIFT_MIN_TRIVSEL ? `🎁 Dagens gåva är hämtad. ${namn} har säkert en ny i morgon!` : `💚 Mata ${namn} med ${matnamn(fav)}, så blir det snart gåvor!`),
    ].filter(Boolean),
  };
}

export async function hamtaGava(djur, namn, meId) {
  const res = await claimFarmAnimalGift(djur.id, meId);
  if (!res.ok) return { ok: false, text: "Gåvan gick inte att hämta just nu." };
  return res.tak ? { ok: true, text: MYNT_DAG_TAK_TEXT } : { ok: true, fira: true, text: `🎁 ${namn} ger dig en gåva: +${res.coins} mynt! 💰` };
}

registreraMat({
  id: "foder",
  passar: (djur) => djur.sort === "gard",
  mat: (sd, djur) => (GARDEN_SYNS
    ? skorden(sd).map((m) => ({ ...m, favorit: m.id === FODER_FOR[djur.art] }))
    : [{ id: "ho", namn: HO.name, bild: HO.emoji, favorit: true }]),
  tom: () => "Förrådet är tomt. Så och skörda grödor i odlingsbädden på gården! 🌱",
  async ge({ djur, mat, namn, meId }) {
    const res = await (GARDEN_SYNS ? feedFarmAnimal(djur.id, mat.id, meId) : feedFarmAnimalHay(djur.id, meId));
    if (res.ok) {
      return {
        ok: true, hjarta: true,
        text: res.gavTrivsel ? `${namn} mumsar ${mat.namn.toLowerCase()} ${mat.bild} +${FEED_TRIVSEL} trivsel! 💚` : `${namn} mumsar glatt! 💚 Ny trivsel i morgon, magen är nöjd för i dag.`,
      };
    }
    return { ok: false, text: res.error === "fel gröda" ? `${namn} nosar lite, men vill helst ha ${matnamn(favorit(djur))}!` : "Det gick inte att mata just nu." };
  },
});
