// Rigg för att gå i 3D-rummet i node (#1012): den riktiga scenen, möbleringen och styrningen, med tangenter på fönstret.
//   const rigg = await skapaInneRigg();
//   const g = await rigg.gaIn({ rum: [{ soffa: { x: 0, z: 0, r: 0 } }, {}], litet: [1] });
//   klocka: () => ms när testet stegar scenen själv. Annars följer performance.now den tid som g.steg har gått.
//   utseende = det som laddaUtseende svarar (rum-figur.js). Utan det är figuren platt.
//   g.ner("w"); g.steg(20); g.upp("w");   …   rigg.efterVarje();   rigg.stada();
import { bilder } from "./tre-rig.js";
import { Handelse } from "./prov-mini-dom.js";
import { YTOR, skapaRumRigg } from "./rum3d-scen.js";
import { ROOM_UPGRADE_IDS, getItem, itemIdFromKey } from "../../src/shop-items.js";

const STORA = ROOM_UPGRADE_IDS.filter((id) => !getItem(id).litet), SMA = ROOM_UPGRADE_IDS.filter((id) => getItem(id).litet);

/** rum = [{ nyckel: plats }], litet = index på de små rummen (aldrig 0). */
export function elevMed({ rum = [{}], litet = [], djur = [] }) {
  const ownedCounts = {}, ownedItems = [], tre = rum.map((saker, i) => ({ v: 1, saker, djur: djur[i] ?? {} }));
  for (const nyckel of rum.flatMap(Object.keys)) ownedCounts[itemIdFromKey(nyckel)] = (ownedCounts[itemIdFromKey(nyckel)] ?? 0) + 1;
  const [stora, sma] = [[...STORA], [...SMA]];
  for (let i = 1; i < rum.length; i++) ownedItems.push(litet.includes(i) ? sma.shift() : stora.shift());
  return {
    ownedItems: [...ownedItems, ...Object.keys(ownedCounts)], ownedCounts, room: { tre: tre[0] },
    extraRooms: Object.fromEntries(tre.slice(1).map((t, i) => [i, { tre: t }])),
    roomAnimals: djur.flatMap(Object.keys).map((uid) => ({ uid, id: "hund", name: null, pos: { x: 1, y: 80 } })),
  };
}

export async function skapaInneRigg() {
  const rigg = await skapaRumRigg();
  const { fonster } = rigg.rig;
  const { skapaInne, harPlats } = await import("../../src/rum3d/rum-inne.js");
  const { skapaMoblering } = await import("../../src/rum3d/rum-mobler.js");
  const { matSteg } = await import("../../src/data-room.js");
  let oppna = [];
  // scen.vakna() läser performance.now. I appen är det samma klocka som ruta() får, så den måste följa testets också här:
  // annars är scenen vaken hela testet när processen har varit igång länge.
  let riktig = null;
  function satKlocka(klocka) {
    riktig ??= performance.now;
    performance.now = klocka;
  }
  function slappKlocka() {
    if (riktig) performance.now = riktig;
    riktig = null;
  }
  const tangent = (typ, key, o = {}) => {
    const e = Object.assign(new Handelse(typ, { key }), o);
    fonster.dispatchEvent(e);
    return e;
  };

  return {
    ...rigg, harPlats, fonster,
    gaIn({ sd, utseende = { ...bilder(), verktyg: null, handsak: null }, lugnt = false, start = 0, plats = null, spar: extra = {}, klocka = null, ...o }) {
      let nu = 100;
      satKlocka(klocka ?? (() => nu));
      const spar = { sd: sd ?? elevMed(o), pokaler: null, ...extra };
      const m = skapaMoblering({ spar });
      if (start) m.bytRum(start);
      const ritas = () => ({ ...m.rum, ...m.syns() }); // som visa() i rum-sida.js
      const slackta = new Set(), logg = { tips: null, sagt: [], ut: 0, byten: [] };
      const { scen, ritat } = rigg.starta({ rum: ritas(), lugnt, slackta, stegFor: (id) => matSteg(spar.sd, id) });
      const yta = globalThis.document.createElement("div");
      globalThis.document.body.append(yta);
      const inne = skapaInne({
        scen, utseende, lugnt, yta, rum: m.rum, plats,
        vid: {
          tips: (t) => { logg.tips = t; }, sag: (t) => logg.sagt.push(t), ut: () => { logg.ut++; }, spar,
          visa() { // som visa() i rum-sida.js
            inne.satRum(m.rum);
            scen.visaSaker(m.syns().saker);
          },
          arTand: (n) => !slackta.has(n), tand: (n, pa) => scen.tand(n, pa),
          gaTill(i) { // som bytRum i rum-sida.js
            const fran = m.rum.index;
            if (!harPlats(m.rumLista[i]) || !m.bytRum(i)) return;
            logg.byten.push(i);
            inne.satRum(m.rum, { fran });
            scen.visaRum(ritas());
          },
        },
      });
      oppna.push(inne);
      const g = {
        m, scen, ritat, ritas, inne, logg, yta, spar, slackta,
        ner: (key, x) => tangent("keydown", key, x), upp: (key, x) => tangent("keyup", key, x),
        tryck(key) { tangent("keydown", key); tangent("keyup", key); g.steg(); },
        steg(antal = 1, dt = 0.04) { for (let i = 0; i < antal; i++) scen.ruta(dt, (nu += dt * 1000)); },
        /** Vänder figuren mot vinkeln med piltangenterna, som eleven gör. */
        vand(mal) {
          for (let i = 0; i < 200; i++) {
            const d = Math.atan2(Math.sin(mal - inne.plats.riktning), Math.cos(mal - inne.plats.riktning));
            if (Math.abs(d) < 0.03) return;
            const key = d > 0 ? "d" : "a";
            tangent("keydown", key);
            g.steg(1, Math.min(0.04, Math.abs(d) / 2.4));
            tangent("keyup", key);
          }
          throw new Error("vände sig aldrig dit");
        },
        stang() {
          oppna = oppna.filter((i) => i !== inne);
          inne.stada();
          yta.remove();
          rigg.stang(scen);
          if (!oppna.length) slappKlocka();
        },
      };
      g.steg();
      return g;
    },
    efterVarje() {
      for (const i of oppna) i.stada();
      oppna = [];
      slappKlocka();
      rigg.stangAlla();
    },
    YTOR,
  };
}
