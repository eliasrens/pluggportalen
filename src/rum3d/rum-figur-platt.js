// ============================================================================
// Rummet i 3D (#1012, #1029): den platta figuren, för den som har en figur eller ett plagg som inte finns i 3D.
// Gränssnittet står i rum-figur.js. Själva bilden ritas av tre/figur.js, som delas med Gruvan.
// ============================================================================

import { HOPP_TID, byggFigur } from "../tre/figur.js";
import { slappAllt } from "../tre/geometri.js";
import { BILD_KVALL, HOPP } from "./rum-tal.js";

const LUTNING = 0.05; // kameran sitter lågt, så bilden behöver knappt luta
const NER = -0.08; // figur.js ställer figuren en bit över marken, för Gruvans räls
const SKUGGA = 0.65;
const SJUNK = 0.3; // sittande: benen är nere i sitsen
// Liggande: bilden ligger på rygg i sängen, lite uppåt mot kudden. HUVUD = från bildens fötter till huvudets mitt.
const HUVUD = 0.95, LIGGER = -Math.PI / 2 + 0.22;
const MATT = {
  topp: 0.52, fot: 1, vanster: 0.4, hoger: 0.48, sjunk: 0,
  kropp: [0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9].flatMap((langs) => [-0.3, -0.2, -0.1, 0, 0.1, 0.2, 0.3].map((sida) => [sida, langs, 0.03 + 0.22 * (HUVUD - langs)])),
};

export function skapaPlattFigur(T, bilder, { lugnt }) {
  const figur = byggFigur(T, { bilder, lugnt, lutning: LUTNING });
  const { grupp, kropp, sidor, handsak, skugga } = figur, skyltar = [sidor, handsak].filter(Boolean).flatMap(Object.values);
  let luft = 0;

  function lagg({ hojd, huvud, rot }) {
    kropp.rotation.set(LIGGER, rot, 0);
    kropp.position.set(huvud.x + Math.sin(rot) * HUVUD, hojd, huvud.z + Math.cos(rot) * HUVUD);
    for (const sida of [sidor, handsak]) if (sida) [sida.fram.visible, sida.bak.visible] = [sida.fram.visible || sida.bak.visible, false];
  }

  return {
    grupp, kropp,
    get vy() { return figur.vy; },
    matt: () => MATT,
    utanpa: () => 0,
    satIntill() {},
    hoppa() {
      if (luft <= 0) luft = HOPP_TID;
      figur.hoppa({ hojd: HOPP.hojd });
    },
    flytta() {}, // den platta är alltid på plats direkt
    satKvall(pa) {
      for (const s of skyltar) s.material.color.setHex(pa ? BILD_KVALL : 0xffffff);
    },
    stega({ p, riktning, kam, dt, gar, vila }) {
      const sover = vila?.sort === "sova";
      figur.satGar(gar);
      grupp.position.y = vila?.sort === "sitta" ? NER + vila.hojd - SJUNK : NER;
      figur.stega(vila ?? p, vila ? vila.riktning : riktning, kam, dt);
      if (sover) {
        grupp.position.y = 0;
        lagg(vila);
      }
      skugga.visible = !vila;
      skugga.scale.multiplyScalar(SKUGGA); // ljust rum: mindre och ljusare än i gruvan
      skugga.material.opacity *= SKUGGA;
      // Det som skymmer är dolt, så figuren ritas ovanpå resten: annars skär möbeln intill av armen. I soffan döljer sitsen benen.
      for (const s of skyltar) s.material.depthTest = !!vila;
      const iLuften = luft > 0;
      luft = Math.max(0, luft - dt);
      return iLuften;
    },
    slapp: () => slappAllt(grupp),
  };
}
