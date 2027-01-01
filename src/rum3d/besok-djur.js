// ============================================================================
// Rummet i 3D (#1020): djuren när man hälsar på hos en klasskamrat. De syns och går omkring, och inget mer.
//
//   const djur = skapaBesokDjur({ sd, lugnt, rummet })     sd = kamratens studentData, rummet() → { scen, m, gang, bilder }
//   djur.gang            djur-gang.js, till skapaMoblering
//   djur.visa()          rummet har ritats om: efter scen.visaSaker()
//   djur.ruta(dt, nu)    en bildruta, före scen.ruta()
//   djur.slappScen()     scenen försvinner
//   besokSkylt(djur, bilder) → texten på namnskylten
//
// Filen använder med flit inte djur-sida.js: den kläcker ägg, matar, döper och hämtar gåvor. Här finns ingen rad i
// E-registret, så det går inte att göra något med djuren.
// ============================================================================

import { kannDjur } from "./djur-agg.js";
import { djurMed } from "./djur-data.js";
import { skapaDjurgang } from "./djur-gang.js";
import { skapaDjurliv } from "./djur-liv.js";

const LAG_MS = 50; // som i djur-sida.js: på nivå Låg ritas djurens steg högst 20 gånger i sekunden
const STILLA = { bredd: 0.75, gar: false };

/**
 * Samma namn som besökaren alltid har sett: mysterydjurens och drakens egna namn, men arten för vanliga djur och
 * gårdsdjur. Hur djuret mår och om det har en gåva hör bara till ägaren.
 */
export function besokSkylt(djur, bilder) {
  if (djur.sort === "agg") return "ruvar…";
  return bilder.namn(djur.sort === "djur" || djur.sort === "gard" ? { ...djur, namn: null } : djur);
}

export function skapaBesokDjur({ sd, lugnt, rummet }) {
  const alla = new Map(djurMed(sd).map((d) => [d.nyckel, d])), djuret = (nyckel) => alla.get(nyckel);
  const gang = skapaDjurgang({ lugnt, matten: (nyckel) => djuret(nyckel)?.matt ?? STILLA });
  let liv = null, livets = null, ritad = -Infinity, vantar = false;
  kannDjur([...alla.values()]);

  function slappScen() {
    liv?.slapp();
    liv = livets = null;
  }

  return {
    gang, slappScen,
    visa() {
      const { scen, m, bilder } = rummet();
      if (livets !== scen) {
        slappScen();
        if (scen) liv = skapaDjurliv({ scen, m, gang, djuret, skylt: (d) => besokSkylt(d, bilder), rang: () => 1 });
        livets = scen;
      }
      liv?.visa();
    },
    ruta(dt, nu) {
      const { scen, gang: besokaren } = rummet();
      if (!liv || livets !== scen) return;
      const { niva } = scen.tre;
      gang.stega(dt, { niva, figur: besokaren.inne?.plats ?? null });
      if (liv.stega(dt)) vantar = true;
      if (!vantar || (niva === 0 && nu - ritad < LAG_MS)) return;
      vantar = false;
      ritad = nu;
      scen.andrat({ skugga: false }); // platta bilder kastar ingen skugga
    },
  };
}
