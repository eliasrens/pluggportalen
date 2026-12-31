// ============================================================================
// Rummet i 3D (#1018): djuren i appen. Det enda om djuren som rum-sida.js känner till.
//
//   const djur = skapaDjur({ lugnt, rummet })
//     rummet() → { scen, m, spar, hud, markor, gang, bilder }     det som är öppet just nu
//   djur.gang            djur-gang.js, till skapaMoblering
//   djur.visa()          rummet har ritats om: efter scen.visaSaker()
//   djur.ruta(dt, nu)    en bildruta, före scen.ruta()
//   djur.slappScen()     scenen försvinner
//
// När inget djur rör sig ber den aldrig om en ny bild, så då vilar rummet (rum-scen.js).
// ============================================================================

import { djurMed, skylten } from "./djur-data.js";
import { skapaDjurgang } from "./djur-gang.js";
import { skapaDjurliv } from "./djur-liv.js";

const LAG_MS = 50; // på nivå Låg ritas djurens steg högst 20 gånger i sekunden
const STILLA = { bredd: 0.75, gar: false };

export function skapaDjur({ lugnt, rummet }) {
  let last = { sd: null }, liv = null, livets = null, ritad = -Infinity, vantar = false;

  /** Alla djur eleven har, uppslagna på nyckel. */
  function djuren() {
    const { sd } = rummet().spar;
    if (last.sd !== sd) last = { sd, karta: new Map(djurMed(sd).map((d) => [d.nyckel, d])) };
    return last.karta;
  }
  const djuret = (nyckel) => djuren().get(nyckel);
  const gang = skapaDjurgang({ lugnt, matten: (nyckel) => djuret(nyckel)?.matt ?? STILLA });
  const namnet = (d) => rummet().bilder.namn(d);

  function visa() {
    const { scen, m } = rummet();
    if (livets !== scen) {
      liv?.slapp();
      liv = scen && skapaDjurliv({ scen, m, gang, djuret, skylt: (d) => skylten(d, namnet(d)) });
      livets = scen;
    }
    liv?.visa();
  }

  return {
    gang, visa,
    ruta(dt, nu) {
      const { scen, m, markor, gang: eleven } = rummet();
      if (!liv || livets !== scen || !m) return;
      const { niva } = scen.tre, vald = m.hall?.nyckel ?? m.vald;
      gang.stega(dt, { niva, star: (nyckel) => nyckel === vald, figur: eleven.inne?.plats ?? null });
      if (liv.stega(dt)) vantar = true;
      if (!m.hall && vald && markor && gang.plats(vald)) {
        const { x, z } = gang.plats(vald);
        markor.grupp.position.set(x, 0, z);
      }
      if (!vantar || (niva === 0 && nu - ritad < LAG_MS)) return;
      vantar = false;
      ritad = nu;
      scen.andrat({ skugga: false }); // platta bilder kastar ingen skugga
    },
    slappScen() {
      liv?.slapp();
      liv = livets = null;
    },
  };
}
