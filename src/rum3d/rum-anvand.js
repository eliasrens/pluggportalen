// ============================================================================
// Rummet i 3D (#1012): registret över det som går att använda med E. Sak eller djur → vad som händer.
//
// En ny del lägger till sitt utan att ändra här:
//
//   import { registrera } from "./rum-anvand.js";
//   registrera({
//     id: "klappa",
//     passar: (sak) => sak.nyckel.startsWith("djur:"),
//     text: (sak, v) => "klappa",              visas som "Tryck E: klappa". null = går inte att använda just nu
//                                              "för att klappa" visas som "Tryck E för att klappa", och som "klappa" på en pekskärm
//     gor: (sak, v) => { v.sag("Mjau!"); },
//   });
//
// Den som registreras sist frågas först, så en ny del kan ersätta en gammal. Samma id ersätter helt.
// `registrera` svarar med en funktion som tar bort raden igen.
//
//   sak  { nyckel, id, recept, plats: { x, z, r }, ruta, pa, till? }
//          nyckel som i rum-mobler.js: "soffa#2", "djur:<id>", "dorr" eller "dorr-nasta"
//          ruta = [x0, z0, x1, z1] på golvet. pa = möbeln den står på. till = rummet dörren leder till
//   v    det en rad får göra:
//          v.sitt(sak)            figuren sätter sig, enligt receptets `sitt`
//          v.sov(sak)             figuren lägger sig, enligt receptets `sov`
//          v.arTand(nyckel), v.tand(nyckel, pa)
//          v.gaTill(rum)          till ett annat rum, genom rätt dörr
//          v.sag(text)            ett besked som försvinner av sig självt
//          v.rum                  rummet ur lasRum3d, och v.p = var figuren står
//          v.spar, v.visa()       spara en ändring (rum-spara.js), och rita om rummet efteråt
// ============================================================================

import { RACKVIDD } from "./rum-tal.js";

const rader = [];

export function registrera(rad) {
  const gammal = rader.findIndex((r) => r.id === rad.id);
  if (gammal >= 0) rader.splice(gammal, 1);
  rader.unshift(rad);
  return () => {
    const i = rader.indexOf(rad);
    if (i >= 0) rader.splice(i, 1);
  };
}

registrera({ id: "sova", passar: (s) => !!s.recept.sov, text: () => "för att sova", gor: (s, v) => v.sov(s) });
registrera({ id: "sitta", passar: (s) => !!s.recept.sitt, text: () => "sätt dig", gor: (s, v) => v.sitt(s) });

const tandare = (id, passar, pa, av) => registrera({
  id, passar,
  text: (s, v) => (v.arTand(s.nyckel) ? av : pa),
  gor: (s, v) => v.tand(s.nyckel, !v.arTand(s.nyckel)),
});
tandare("lampa", (s) => !!s.recept.lyser, "tänd lampan", "släck lampan");
tandare("tv", (s) => s.id === "tv", "sätt på TV:n", "stäng av TV:n");

registrera({ id: "dorr", passar: (s) => Number.isInteger(s.till), text: (s) => `gå till rum ${s.till + 1}`, gor: (s, v) => v.gaTill(s.till) });

/** Raden som gäller för saken just nu, eller null. */
export function anvandningFor(sak, v) {
  for (const rad of rader) {
    if (!rad.passar(sak)) continue;
    const text = rad.text(sak, v);
    if (text) return { sak, text, gor: () => rad.gor(sak, v) };
  }
  return null;
}

const avstand = ([x0, z0, x1, z1], { x, z }) => Math.hypot(Math.max(0, x0 - x, x - x1), Math.max(0, z0 - z, z - z1));

/**
 * Det eleven står vid. Når hen flera saker gäller den som är närmast och mest rakt fram.
 * En sak på ett bord nås när bordet nås.
 */
export function narmastAnvandbar(saker, v, riktning) {
  let bast = null, lagst = Infinity;
  for (const sak of saker) {
    const under = sak.pa && saker.find((s) => s.nyckel === sak.pa);
    if (Math.min(avstand(sak.ruta, v.p), under ? avstand(under.ruta, v.p) : Infinity) > RACKVIDD) continue;
    const at = Math.atan2(sak.plats.z - v.p.z, sak.plats.x - v.p.x);
    const poang = avstand(sak.ruta, v.p) + 1 - Math.cos(at - riktning); // lampan bredvid soffan går att välja: titta på den
    if (poang >= lagst) continue;
    const rad = anvandningFor(sak, v);
    if (rad) [bast, lagst] = [rad, poang];
  }
  return bast;
}
