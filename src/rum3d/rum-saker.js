// ============================================================================
// Rummet i 3D (#1010): sakerna i rummet, var och en högst två ritanrop.
//
//   const saker = skapaSaker(T, { material, bildFor, slackta, paAndrad });
//   slackta                      Set med nycklarna på det som är släckt. Den som startar scenen äger den, så det som är
//                                släckt förblir släckt när eleven går till ett annat rum och tillbaka
//   saker.visa(karta, matt)      `saker` ur lasRum3d. Bara det som är ändrat byggs om eller flyttas
//   saker.objekt(nyckel)         { nyckel, id, recept, grupp, kropp, kant, vagg } | undefined
//   saker.alla()                 alla objekt. grupp.userData.nyckel leder tillbaka från ett klick
//   saker.tand(nyckel, pa)       tänder eller släcker det som lyser
//   saker.lampor()               platserna för de tända lamporna
//   saker.vand(kamera, vaggar, dold)   platta bilder mot kameran, väggsaker med sin vägg. dold(nyckel) → göm saken
// ============================================================================

import { itemIdFromKey } from "../shop-items.js";
import { ritaSken } from "../tre/sken.js";
import { receptFor } from "./recept.js";
import { bildMatt, skapaBilder } from "./rum-bild.js";
import { skapaFormer } from "./rum-bygg.js";
import { platsIRum, vaggLage } from "./rum-plats.js";

const LUTNING = 0.26; // en platt bild lutar bakåt, så att den inte ser hoptryckt ut snett uppifrån …
const FRAN_VAGG = 0.03;
const FRAN_GOLV = 0.02;

export function skapaSaker(T, { material, bildFor, slackta = new Set(), paAndrad = () => {} }) {
  const grupp = new T.Group();
  const finns = new Map();
  const former = skapaFormer(T);
  const bilder = skapaBilder(T, { bildFor, paKlar: paAndrad });
  const ruta = new T.PlaneGeometry(1, 1);
  const staende = new T.PlaneGeometry(1, 1).translate(0, 0.5, 0);
  const liggande = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);

  const flackDuk = document.createElement("canvas");
  ritaSken(flackDuk);
  const flackMat = new T.MeshBasicMaterial({ map: new T.CanvasTexture(flackDuk), color: 0x000000, transparent: true, opacity: 0.4, depthWrite: false });

  let konturer = true; // också på småsaker

  function byggRecept(o) {
    const { kropp, kant } = former.for(o.id);
    o.kropp = new T.Mesh(kropp, material.kropp);
    o.kant = new T.Mesh(kant, material.kant);
    o.kropp.receiveShadow = true;
    o.kropp.castShadow = o.recept.sort === "golv" || o.recept.sort === "smasak";
    o.grupp.add(o.kropp, o.kant);
  }

  function byggBild(o) {
    const { recept, id } = o, bild = bilder.for(id), { b, h } = bildMatt(recept, bild.form);
    const platt = recept.sort === "matta";
    o.kropp = new T.Mesh(platt ? liggande : recept.sort === "vagg" ? ruta : staende, bild.material);
    if (platt) o.kropp.scale.set(b, 1, h);
    else o.kropp.scale.set(b, h, 1);
    o.kropp.position[platt || recept.sort !== "vagg" ? "y" : "z"] = platt ? FRAN_GOLV : recept.sort === "vagg" ? FRAN_VAGG : 0;
    if (platt) o.kropp.renderOrder = -2; // bilderna är genomskinliga: mattan först, sedan skuggfläckarna, sedan resten
    o.grupp.add(o.kropp);
    if (platt || recept.sort === "vagg") return;
    // … men aldrig så mycket att en hög bild når längre bak än saken gör.
    o.vands = new T.Group();
    o.vands.rotation.order = "YXZ";
    o.vands.rotation.x = -Math.min(LUTNING, Math.asin(Math.min(1, Math.min(...recept.yta) / 2 / h)));
    o.vands.add(o.kropp);
    const flack = new T.Mesh(liggande, flackMat);
    flack.scale.set(b * 1.1, 1, Math.min(b, recept.yta[1]));
    flack.position.y = FRAN_GOLV + 0.005;
    flack.renderOrder = -1;
    o.grupp.add(o.vands, flack);
  }

  function ny(nyckel) {
    const id = itemIdFromKey(nyckel), recept = receptFor(id);
    const o = { nyckel, id, recept, grupp: new T.Group(), kropp: null, kant: null, vands: null, vagg: null };
    o.grupp.userData.nyckel = nyckel;
    if (recept.delar) byggRecept(o);
    else byggBild(o);
    satKontur(o);
    satTand(o);
    grupp.add(o.grupp);
    finns.set(nyckel, o);
    return o;
  }

  function satKontur(o) {
    if (o.kant) o.kant.visible = konturer || o.recept.sort !== "smasak";
  }

  function satTand(o) {
    if (o.kant) o.kropp.material = slackta.has(o.nyckel) ? material.slackt : material.kropp;
  }

  function stall(o, plats, karta, matt) {
    const { position: p, rotation } = o.grupp;
    if ("vagg" in plats) {
      const l = vaggLage(matt, plats);
      o.vagg = plats.vagg;
      p.set(l.x, l.y, l.z);
      rotation.y = l.ry;
      return;
    }
    const { x, z, r } = platsIRum(karta, o.nyckel);
    const under = plats.pa ? receptFor(itemIdFromKey(plats.pa)) : null;
    o.vagg = null;
    p.set(x, under ? under.bord ?? under.hojd : 0, z);
    rotation.y = (r * Math.PI) / 2;
  }

  function taBort(o) {
    o.grupp.removeFromParent();
    finns.delete(o.nyckel);
  }

  return {
    grupp,
    objekt: (nyckel) => finns.get(nyckel),
    alla: () => [...finns.values()],
    antal: () => ({ former: former.antal(), bilder: bilder.antal() }),
    visa(karta, matt) {
      for (const o of [...finns.values()]) if (!Object.hasOwn(karta, o.nyckel)) taBort(o);
      for (const nyckel in karta) stall(finns.get(nyckel) ?? ny(nyckel), karta[nyckel], karta, matt);
    },
    /** Släpper former och bilder som inget i rummet använder. */
    stada() {
      const ids = new Set([...finns.values()].map((o) => o.id));
      former.stada(ids);
      bilder.stada(ids);
    },
    tand(nyckel, pa) {
      if (pa) slackta.delete(nyckel);
      else slackta.add(nyckel);
      const o = finns.get(nyckel);
      if (o) satTand(o);
    },
    lampor: () => [...finns.values()].filter((o) => o.recept.lyser && !slackta.has(o.nyckel))
      .map(({ grupp: { position: p }, recept }) => ({ x: p.x, y: p.y + recept.lyser, z: p.z })),
    satKonturer(pa) {
      konturer = pa;
      finns.forEach(satKontur);
    },
    satTon: bilder.satTon,
    vand({ x, z }, vaggar, dold = () => false) {
      for (const o of finns.values()) {
        o.grupp.visible = o.vagg !== null ? vaggar[o.vagg].visible : !dold(o.nyckel);
        if (o.vands) o.vands.rotation.y = Math.atan2(x - o.grupp.position.x, z - o.grupp.position.z) - o.grupp.rotation.y;
      }
    },
    slapp() {
      for (const o of [...finns.values()]) taBort(o);
      former.stada();
      bilder.stada();
      for (const geo of [ruta, staende, liggande]) geo.dispose();
      flackMat.map.dispose();
      flackMat.dispose();
    },
  };
}
