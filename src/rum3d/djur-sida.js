// ============================================================================
// Rummet i 3D (#1018): djuren i appen. Det enda om djuren som rum-sida.js känner till.
//
//   const djur = skapaDjur({ meId, lugnt, visa, rummet })
//     rummet() → { rot, scen, m, spar, hud, markor, gang, bilder }     det som är öppet just nu
//     visa()               ritar om rummet
//   djur.gang            djur-gang.js, till skapaMoblering
//   djur.el              panelen, läggs i rummet
//   djur.visa()          rummet har ritats om: efter scen.visaSaker()
//   djur.ruta(dt, nu)    en bildruta, före scen.ruta()
//   djur.skot(nyckel)    klappa djuret och öppna panelen
//   djur.losa()          maten på golvet, till E-registret
//   djur.stangOverst()   Escape: stäng panelen, om den är öppen
//   djur.slappScen()     scenen försvinner
//   djur.stada()
//
// När inget djur rör sig ber den aldrig om en ny bild, så då vilar rummet (rum-scen.js).
// ============================================================================

import { giftReadyIn } from "../farm-core.js";
import { kannDjur } from "./djur-agg.js";
import { djurMed, skylten } from "./djur-data.js";
import { skapaDjurgang } from "./djur-gang.js";
import { skapaKlackning } from "./djur-klack.js";
import { skapaLek } from "./djur-lek.js";
import { skapaDjurliv } from "./djur-liv.js";
import { hungrig } from "./djur-mat.js";
import { bitarna, skapaMatbitar } from "./djur-matbitar.js";
import { skapaVard } from "./djur-vard.js";
import { registrera } from "./rum-anvand.js";
import { arDjur } from "./rum-ledigt.js";

const LAG_MS = 50; // på nivå Låg ritas djurens steg högst 20 gånger i sekunden
const STILLA = { bredd: 0.75, gar: false };
const MAT = "mat:";

export function skapaDjur({ meId, lugnt, visa: ritaOm, rummet }) {
  let last = { sd: null }, liv = null, lek = null, matbitar = null, livets = null, ritad = -Infinity, vantar = false, mat = [], kollat = false;

  /** Alla djur eleven har, uppslagna på nyckel. */
  function djuren() {
    const { sd } = rummet().spar;
    if (last.sd !== sd) {
      const alla = djurMed(sd);
      last = { sd, karta: new Map(alla.map((d) => [d.nyckel, d])) };
      kannDjur(alla);
    }
    return last.karta;
  }
  const djuret = (nyckel) => djuren().get(nyckel);
  const gang = skapaDjurgang({ lugnt, matten: (nyckel) => djuret(nyckel)?.matt ?? STILLA });
  const namnet = (d) => rummet().bilder.namn(d);
  const vard = skapaVard({ meId, rummet, visa: ritaOm, djuret, namnet, gang, lek: () => lek, bitar: () => mat });

  function valt() {
    const { m } = rummet();
    return m.hall?.nyckel ?? m.vald ?? vard.nyckel;
  }
  /** Vems namnskylt syns när de trängs? Det valda djuret, sedan de med 🎁 och de hungriga. */
  function rang(nyckel) {
    const d = djuret(nyckel);
    if (nyckel === valt()) return 0;
    return hungrig(d) || (d?.sort === "gard" && d.post && giftReadyIn(d.post)) ? 1 : 2;
  }

  const klackning = skapaKlackning({ hamtaSd: () => rummet().spar?.sd, klack: vard.klack, tick: () => { if (rummet().m) vard.folj(); } });
  const avsluta = [
    klackning.stada,
    registrera({
      id: "djur", passar: (s) => arDjur(s.nyckel),
      text(s) {
        const d = djuret(s.nyckel);
        return d ? `${d.sort === "agg" ? "titta på" : d.sort === "drake" ? "hälsa på" : "klappa"} ${d.sort === "agg" ? "ägget" : namnet(d)}` : null;
      },
      gor: (s) => vard.skot(s.nyckel),
    }),
    registrera({ id: "matbit", passar: (s) => s.nyckel.startsWith(MAT), text: () => "plocka upp maten", gor: (s) => vard.plocka(s.nyckel.slice(MAT.length)) }),
  ];

  function slappScen() {
    vard.stang();
    for (const del of [lek, liv, matbitar]) del?.slapp();
    lek = liv = matbitar = livets = null;
  }

  function visa() {
    const { scen, m, spar } = rummet();
    djuren();
    if (livets !== scen) {
      slappScen();
      if (scen) {
        liv = skapaDjurliv({ scen, m, gang, djuret, skylt: (d) => skylten(d, namnet(d)), rang });
        lek = skapaLek({ lugnt, rad: liv.rad });
        matbitar = skapaMatbitar(scen);
      }
      livets = scen;
    }
    mat = bitarna(spar.sd, m.rum).map((b) => ({ id: b.id, ...gang.naraGolv(b) }));
    liv?.visa();
    if (matbitar?.visa(mat)) vantar = true;
    vard.folj();
    if (!kollat) klackning.kolla();
    kollat = true;
  }

  return {
    gang, visa, slappScen,
    el: vard.el, skot: vard.skot, stangOverst: vard.stang,
    losa: () => mat.map(({ id, x, z }) => ({
      nyckel: MAT + id, id: "mysterymat", recept: { yta: [0.2, 0.2] }, plats: { x, z, r: 0 }, ruta: [x - 0.1, z - 0.1, x + 0.1, z + 0.1],
    })),
    ruta(dt, nu) {
      const { scen, m, markor, gang: eleven } = rummet();
      if (!liv || livets !== scen || !m) return;
      const { niva } = scen.tre, vald = valt(), soker = (n) => hungrig(djuret(n));
      gang.stega(dt, {
        niva, mat, hungrig: soker, framme: vard.at, figur: eleven.inne?.plats ?? null,
        // Det valda djuret väntar på eleven. Är det hungrigt får det gå till maten.
        star: (n) => lek.leker(n) || n === m.hall?.nyckel || (n === vald && !(mat.length && soker(n))),
      });
      if (vard.langtBort()) vard.stang();
      if ([liv.stega(dt), lek.stega(dt)].some(Boolean)) vantar = true;
      if (!m.hall && m.vald && markor && gang.plats(m.vald)) {
        const { x, z } = gang.plats(m.vald);
        markor.grupp.position.set(x, 0, z);
      }
      if (!vantar || (niva === 0 && nu - ritad < LAG_MS)) return;
      vantar = false;
      ritad = nu;
      scen.andrat({ skugga: false }); // platta bilder kastar ingen skugga
    },
    stada() {
      for (const fn of avsluta) fn();
      slappScen();
      vard.slapp();
    },
  };
}
