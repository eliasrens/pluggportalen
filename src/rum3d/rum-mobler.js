// ============================================================================
// Rummet i 3D (#1011): möbleringen. Vad som är valt, vad som hålls i, ångra och vilket rum
// som visas. Ingen DOM och inget three: sidan (rum-sida.js) ritar det som står här.
//
//   const m = skapaMoblering({ spar, djuren })      spar = rumSparning(…) i rum-spara.js, djuren = skapaDjurgang(…)
//     m.rum, m.antalRum, m.bytRum(i)        rummet som visas, ur lasRum3d
//     m.vald, m.valj(nyckel | null)         nyckel ur rummet, `djur:<id>` eller `fonster`
//     m.taUr(id), m.lyft(nyckel)            börja hålla i en sak ur lådan, eller i en som står framme
//     m.hall                                { nyckel, id, punkt, plats, ok } | null
//     m.till(punkt), m.steg(dx, dz)         flytta det som hålls i. steg: rutor, på en vägg i sidled och ner
//     m.slapp(), m.avbryt()                 ställ ner (på rött: tillbaka) eller ångra lyftet
//     m.laggUt(id), m.vrid(), m.iLadan()    utan att dra: ställ på en ledig plats, vrid, lägg i lådan
//     m.kanVrida, m.kanVridaHall            det valda, och det som hålls i
//     m.golv(id), m.farg(id), m.fonster(pa)
//     m.angra(), m.kanAngra
//     m.punkt(nyckel)                       var saken är. Ett djur kan ha gått en bit från platsen som är sparad
//     m.syns()                              { saker, fonster } att rita: rummet med det som hålls i på sin plats
//
// Allt som kan nekas svarar { ok, text? }. Rummet ändras först när något ställs ner, så att det
// som hålls i aldrig sparas halvvägs och aldrig finns på två ställen.
// ============================================================================

import { ANGRA_STEG, MAX_DJUR, MAX_SAKER, VAGG_STEG } from "./rum-tal.js";
import { aterstall, djurILada, djurUt, flytta, laggILada, stallFonster, stallUt, valjGolv } from "./rum-andra.js";
import { lasRum3d } from "./rum-data.js";
import { FONSTER, arDjur, arVaggsak, djurId, djurNyckel, ledigPlats, prova, punktFor, receptAv, vriden } from "./rum-ledigt.js";
import { fonsterPlats, platsIRum, vaggLangd } from "./rum-plats.js";

const NY = "#ny"; // nyckeln på det som är på väg ur lådan
const TEXT = {
  trangt: "Det är för trångt att vrida den här.",
  fullt: "Det finns ingen ledig plats för den i rummet.",
  rott: "Den får inte plats där. Den är tillbaka där den var.",
  rottLada: "Den får inte plats där. Den ligger kvar i lådan.",
  vagg: "Det som hänger på väggen går inte att vrida.",
  djur: "Djur går inte att vrida.",
  borta: "Den ligger inte framme längre.",
};
const nej = (text) => ({ ok: false, text });
const JA = { ok: true };
// Varven runt väggarna åt höger, sett inifrån rummet.
const TILL_HOGER = [3, 0, 1, 2];

export function skapaMoblering({ spar, djuren = null }) {
  let index = 0, vald = null, hall = null;
  let last = { sd: null, pokaler: null, alla: [] };
  const historik = [];

  function alla() {
    if (last.sd !== spar.sd || last.pokaler !== spar.pokaler) {
      last = { sd: spar.sd, pokaler: spar.pokaler, alla: lasRum3d(spar.sd, { pokaler: spar.pokaler }).rum };
    }
    return last.alla;
  }
  const rum = () => alla()[index] ?? alla()[(index = 0)];
  /** Rummet med djuren där de är nu. */
  const nu = () => (djuren ? { ...rum(), djur: djuren.platser(rum()) } : rum());
  const finns = (nyckel) => !!nyckel && !!punktFor(rum(), nyckel);

  /** En ändring som går att ångra. `gor` svarar som funktionerna i rum-andra.js. */
  function andra(gor) {
    const fore = { rum: index, foto: alla(), vald };
    const svar = gor();
    if (!svar.ok) return svar;
    if (!svar.patch || Object.keys(svar.patch).length) {
      historik.push(fore);
      if (historik.length > ANGRA_STEG) historik.shift();
    }
    return svar;
  }

  const stallNer = (nyckel, plats) => {
    if (nyckel === FONSTER) return spar.andra(stallFonster, { rum: index, fonster: plats });
    if (arDjur(nyckel)) return spar.andra(djurUt, { id: djurId(nyckel), rum: index, plats });
    return spar.andra(flytta, { nyckel, rum: index, plats });
  };
  const taFram = (id, plats) => {
    if (id === FONSTER || arDjur(id)) return stallNer(id, plats);
    return spar.andra(stallUt, { id, rum: index, plats });
  };

  const iAnnatRum = (id) => arDjur(id) && alla().some((r) => Object.hasOwn(r.djur, djurId(id)));

  /** Får det plats en till? Svarar innan eleven har börjat dra. */
  function plats(id) {
    if (id === FONSTER) return JA;
    if (arDjur(id)) return Object.keys(rum().djur).length < MAX_DJUR ? JA : nej(`Det får plats ${MAX_DJUR} djur. Lägg tillbaka ett först.`);
    return Object.keys(rum().saker).length < MAX_SAKER ? JA : nej(`Det får plats ${MAX_SAKER} saker i rummet. Lägg tillbaka en först.`);
  }

  function satHall(nyckel, id, punkt, fran) {
    hall = { nyckel, id, fran, ...prova(nu(), id, punkt, fran ? nyckel : null) };
    return JA;
  }

  const m = {
    get rum() { return rum(); },
    get rumLista() { return alla(); },
    get antalRum() { return alla().length; },
    get hall() { return hall; },
    get vald() {
      if (!finns(vald)) vald = null;
      return vald;
    },
    get kanAngra() { return historik.length > 0; },
    get kanVridaHall() { return !!hall && !arVaggsak(hall.id) && !arDjur(hall.id); },
    get kanVrida() { return !!m.vald && !arVaggsak(vald) && !arDjur(vald); },

    valj(nyckel) { vald = finns(nyckel) ? nyckel : null; },
    bytRum(i) {
      if (!alla()[i] || i === index) return false;
      hall = vald = null;
      index = i;
      return true;
    },

    taUr(id) {
      const far = plats(id);
      if (!far.ok) return far;
      vald = null;
      const ledig = ledigPlats(nu(), id);
      const start = ledig?.pa ? platsIRum({ ...rum().saker, prov: ledig }, "prov") : ledig;
      return satHall(id === FONSTER || arDjur(id) ? id : id + NY, id, start ?? (arVaggsak(id) ? { vagg: 0, u: 0, y: 1.5 } : { x: 0, z: 0, r: 0 }), null);
    },
    lyft(nyckel) {
      const punkt = m.punkt(nyckel);
      if (!punkt) return nej(TEXT.borta);
      vald = nyckel;
      return satHall(nyckel, nyckel, punkt, punkt);
    },
    till(punkt) {
      if (hall) satHall(hall.nyckel, hall.id, { r: hall.punkt.r, ...punkt }, hall.fran);
    },
    steg(dx, dz) {
      if (!hall) return;
      const { punkt } = hall;
      if (!("vagg" in punkt)) return m.till({ x: punkt.x + dx / 2, z: punkt.z + dz / 2 });
      const { matt } = rum(), halv = vaggLangd(matt, punkt.vagg) / 2, b = receptAv(hall.id).yta[0] / 2;
      let { vagg } = punkt, u = punkt.u + dx * VAGG_STEG;
      if (Math.abs(u) + b > halv + 1e-6) { // runt hörnet, till nästa vägg
        vagg = dx > 0 ? TILL_HOGER[vagg] : TILL_HOGER.indexOf(vagg);
        u = -Math.sign(dx) * vaggLangd(matt, vagg);
      }
      m.till({ vagg, u, y: punkt.y - dz * VAGG_STEG });
    },
    avbryt() { hall = null; },
    slapp() {
      if (!hall) return JA;
      const { nyckel, id, ok, plats: dit, fran } = hall;
      hall = null;
      if (!ok) return nej(fran || id === FONSTER || iAnnatRum(id) ? TEXT.rott : TEXT.rottLada);
      const svar = andra(() => (fran ? stallNer(nyckel, dit) : taFram(id, dit)));
      if (svar.ok) {
        vald = svar.nyckel ?? nyckel;
        djuren?.stall(nyckel, index, dit);
      }
      return svar;
    },

    laggUt(id) {
      hall = null;
      const far = plats(id);
      if (!far.ok) return far;
      const dit = ledigPlats(nu(), id);
      if (!dit) return nej(TEXT.fullt);
      const svar = andra(() => taFram(id, dit));
      if (svar.ok) vald = svar.nyckel ?? id;
      return svar;
    },
    vrid() {
      const nyckel = hall?.id ?? m.vald;
      if (!nyckel) return JA;
      if (arDjur(nyckel)) return nej(TEXT.djur);
      if (arVaggsak(nyckel)) return nej(TEXT.vagg);
      if (hall) {
        m.till({ ...hall.punkt, r: (hall.punkt.r + 1) % 4 });
        return JA;
      }
      const dit = vriden(rum(), vald);
      return dit ? andra(() => stallNer(vald, dit)) : nej(TEXT.trangt);
    },
    /** Lägger det som hålls i eller är valt i lådan. Fönstret tas bort från väggen. */
    iLadan() {
      const nyckel = hall ? hall.fran && hall.nyckel : m.vald;
      hall = null;
      if (!nyckel) return JA;
      vald = null;
      return andra(() => {
        if (nyckel === FONSTER) return spar.andra(stallFonster, { rum: index, fonster: { borta: true } });
        if (arDjur(nyckel)) return spar.andra(djurILada, { id: djurId(nyckel) });
        return spar.andra(laggILada, { nyckel });
      });
    },

    golv: (golv) => andra(() => spar.andra(valjGolv, { rum: index, golv })),
    farg(paletteId) {
      if (paletteId === rum().paletteId) return JA;
      return andra(() => spar.vagg(index, paletteId));
    },
    fonster(pa) {
      if (!pa) {
        vald = FONSTER;
        return m.iLadan();
      }
      return fonsterPlats(rum()) ? JA : m.laggUt(FONSTER);
    },

    angra() {
      hall = null;
      const fore = historik.pop();
      if (!fore) return JA;
      const svar = spar.andra(aterstall, fore.foto);
      if (!svar.ok) {
        historik.push(fore);
        return svar;
      }
      for (const r of fore.foto) if (alla()[r.index] && alla()[r.index].paletteId !== r.paletteId) spar.vagg(r.index, r.paletteId);
      index = Math.min(fore.rum, alla().length - 1);
      vald = finns(fore.vald) ? fore.vald : null;
      return svar;
    },

    punkt: (nyckel) => punktFor(nu(), nyckel),
    syns() {
      const r = nu(), saker = { ...r.saker };
      for (const [id, p] of Object.entries(r.djur)) saker[djurNyckel(id)] = { ...p, r: 0 };
      let fonster = fonsterPlats(r);
      if (hall?.nyckel === FONSTER) fonster = hall.plats;
      else if (hall) saker[hall.nyckel] = { r: 0, ...hall.plats };
      return { saker, fonster };
    },
  };
  return m;
}
