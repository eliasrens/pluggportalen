// ============================================================================
// Havshoppet (#970): väljer 3D eller 2D-reserven och laddar det som behövs.
//
//   ?2d=1 i adressen             → 2D
//   datorn var för långsam nyss  → 2D (gäller fliken, vakten i tre/vakt.js skriver det)
//   ingen WebGL                  → 2D
//   3D är inte laddat i tid      → 2D
//   annars                       → 3D, med 2D-reserven beredd om datorn inte hinner med
//
// Spelet startar inom ungefär 5 s även om en fil aldrig svarar. Därför importeras
// 2D-reserven direkt härifrån: den finns alltid när spelet finns.
// ============================================================================

import { harWebGL, laddaThree } from "../tre/tre-ladda.js";
import { FIGUR_BREDD, laddaFigurBilder } from "../tre/figur-bild.js";
import { skapaVal, tvingad2d } from "../tre/val.js";
import { skapa2dScen } from "./hopp-scen-2d.js";

export const NIVA_NYCKEL = "pp:havshoppet:niva";
export const SKARP_NYCKEL = "pp:havshoppet:skarpa";
export const LANGSAM_NYCKEL = "pp:havshoppet:langsam";
const { vill2d } = skapaVal({ valNyckel: "pp:havshoppet:val", langsamNyckel: LANGSAM_NYCKEL });

const FIGUR_MS = 3500;
const TRE_MS = 4500;

/** Löftets svar, eller null om det går fel eller tar längre än `ms`. */
function inom(ms, lofte) {
  let klocka;
  const grans = new Promise((los) => { klocka = setTimeout(los, ms, null); });
  const svar = lofte.catch((err) => {
    console.warn("Havshoppet: 3D kunde inte laddas, 2D används", err);
    return null;
  });
  return Promise.race([svar, grans]).finally(() => clearTimeout(klocka));
}

/**
 * @param {{avatarId?:string, avatarItems?:string[]}} figur  elevens avatar. Inget verktyg: elevens egen handsak syns
 * @param {object} [o]  laddningarna, utbytbara i testerna
 * @returns {Promise<{skapaScen:Function, skapaReserv?:Function}>}  till startaSpel. skapaReserv finns när scenen är i 3D
 */
export async function laddaScener({ avatarId, avatarItems } = {}, {
  webgl = harWebGL, three = laddaThree, treScen = () => import("./hopp-scen-tre.js"), figurBilder = laddaFigurBilder,
} = {}) {
  const i3d = !tvingad2d() && !vill2d() && webgl();
  const [bilder, delar] = await Promise.all([
    figurBilder({ avatarId, avatarItems, bredd: FIGUR_BREDD, gransMs: FIGUR_MS }),
    i3d ? inom(TRE_MS, Promise.all([three(), treScen()])) : null,
  ]);
  const skapaReserv = (o) => skapa2dScen({ bilder, ...o });
  if (!delar) return { skapaScen: skapaReserv };
  const [T, { skapaTreScen }] = delar;
  return {
    skapaReserv,
    skapaScen(o) {
      try {
        return skapaTreScen({ T, bilder, ...o });
      } catch (err) {
        console.warn("Havshoppet: 3D kunde inte starta, 2D används", err);
        return skapaReserv(o);
      }
    },
  };
}
