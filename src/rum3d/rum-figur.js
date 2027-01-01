// ============================================================================
// Rummet i 3D (#1029): elevens figur i rummet. Här, och bara här, väljs om den visas i 3D eller som platt bild.
//
//   const utseende = await laddaUtseende({ T, lugnt, avatarId, avatarItems, bredd, gransMs })
//       { figur3d }                 figuren i 3D, laddad och påklädd. Den används en gång: utseende.slapp() när den inte behövs
//       { fram, bak, …, reserv }    bilderna ur tre/figur-bild.js. reserv: figuren finns i 3D men gick inte att ladda nu
//   const figur = byggRumsfigur(T, utseende, { lugnt })
//
// Finns figuren eller ett enda plagg inte i 3D, eller går laddningen fel, är hela figuren platt: rummet är aldrig tomt.
//
// De två sorterna (rum-figur-3d.js och rum-figur-platt.js) ser likadana ut för rum-inne.js:
//   figur.grupp                 läggs i scenen
//   figur.stega({ p, golv, riktning, kam, dt, gar, fart, vila }) → har den rört sig?
//       p, riktning   där den står och hållet den är vänd åt      golv = mattans höjd      kam = kamerans plats
//       fart          meter i sekunden, minus = baklänges         vila = platsen den sitter eller ligger på (rum-vila.js)
//   figur.hoppa(), figur.satKvall(pa), figur.slapp()
//   figur.flytta()              eleven är i ett nytt rum: nästa steg ställer figuren där direkt, utan att den glider
//   figur.matt()                måtten när den ligger på rygg, till sovplats() i rum-vila.js
//   figur.sak                   lådan runt det den bär, till rum-undan.js. null = inget, och alltid på den platta
//   figur.utanpa()              0–1: så mycket av det på ryggen ska hänga utanpå en stols ryggstöd, till sittplats()
// ============================================================================

import { laddaFigurBilder } from "../tre/figur-bild.js";
import { skapaFigur3d } from "./rum-figur-3d.js";
import { skapaPlattFigur } from "./rum-figur-platt.js";

/** Löftet, men högst `ms`: sedan avvisas det. */
function hogst(ms, lofte) {
  let klocka;
  const grans = new Promise((_, nej) => { klocka = setTimeout(() => nej(new Error(`inte klar på ${ms} ms`)), ms); });
  return Promise.race([lofte, grans]).finally(() => clearTimeout(klocka));
}

/** @returns {Promise<{saknas:boolean, figur?:object}>}  saknas = något finns inte i 3D, och då är den platta bilden rätt svar */
async function prova3d({ T, lugnt, avatarId, avatarItems, gransMs, register, modul }) {
  let figur = null, sen = false;
  const ladda = async () => {
    if ((await register()).saknasI3d(avatarId, avatarItems).length) return { saknas: true };
    const { skapaFigur, GANGFART } = await modul();
    if (sen) return null;
    // andas: false, annars ritar rummet i full fart också när figuren står still.
    figur = skapaFigur(T, { avatarId, avatarItems, lugnt, andas: false });
    const { visas, saknas } = await figur.klar;
    if (!visas) throw new Error(`saknas: ${saknas.join(", ")}`);
    return { saknas: false, figur, GANGFART };
  };
  try {
    return await hogst(gransMs, ladda());
  } catch (err) {
    sen = true;
    figur?.slapp();
    throw err;
  }
}

/** Laddningarna går att byta ut i testerna. */
export async function laddaUtseende({
  T, lugnt = false, avatarId, avatarItems = [], bredd, gransMs = 4000,
  platt = laddaFigurBilder, register = () => import("../figur3d/register.js"), modul = () => import("../figur3d/figur3d.js"),
}) {
  let reserv = false;
  try {
    const { saknas, figur, GANGFART } = await prova3d({ T, lugnt, avatarId, avatarItems, gransMs, register, modul });
    if (!saknas) return { figur3d: figur, gangfart: GANGFART, slapp: figur.slapp };
  } catch (err) {
    console.warn("Rummet i 3D: figuren visas som platt bild", err);
    reserv = true;
  }
  return { ...(await platt({ avatarId, avatarItems, bredd, gransMs })), reserv };
}

export const byggRumsfigur = (T, utseende, o) => (utseende.figur3d ? skapaFigur3d : skapaPlattFigur)(T, utseende, o);
