// ============================================================================
// Rummet i 3D (#1010): sakerna i rummet. Ett ritanrop var, två för en platt bild (three ritar båda
// sidorna för sig), och ett för alla skuggfläckar tillsammans (#1013).
//
//   const saker = skapaSaker(T, { material, bildFor, stegFor, slackta, paAndrad });
//   stegFor(id)                  maträttens tuggsteg 0–3 just nu. visa() byter form när steget är ett annat (#1019)
//   slackta                      Set med nycklarna på det som är släckt. Den som startar scenen äger den, så det som är
//                                släckt förblir släckt när eleven går till ett annat rum och tillbaka
//   saker.visa(karta, matt)      `saker` ur lasRum3d. Bara det som är ändrat byggs om eller flyttas. → ändrades något?
//   saker.objekt(nyckel)         { nyckel, id, recept, grupp, kropp, vagg } | undefined
//   saker.alla()                 alla objekt. grupp.userData.nyckel leder tillbaka från ett klick
//   saker.tand(nyckel, pa)       tänder eller släcker det som lyser
//   saker.markera(nyckel | null)      saken får den valda konturen, alla andra den vanliga. → har den en kontur som syns?
//   saker.byt(nyckel)            bilden är en annan (djuret växte eller kläcktes): nästa visa() bygger om saken
//   saker.lampor()               platserna för de tända lamporna
//   saker.vand(kamera, vaggar, dold)   platta bilder mot kameran, väggsaker med sin vägg. dold(nyckel) → göm saken
// ============================================================================

import { itemIdFromKey } from "../shop-items.js";
import { ritaSken } from "../tre/sken.js";
import { receptFor } from "./recept.js";
import { bildMatt, skapaBilder } from "./rum-bild.js";
import { formNyckel, skapaFormer, skuggaUtanKontur, visaKontur } from "./rum-bygg.js";
import { platsIRum, vaggLage } from "./rum-plats.js";
import { MAX_DJUR, MAX_SAKER } from "./rum-tal.js";

const LUTNING = 0.26; // en platt bild lutar bakåt, så att den inte ser hoptryckt ut snett uppifrån …
const FRAN_VAGG = 0.03;
const FRAN_GOLV = 0.02;

export function skapaSaker(T, { material, bildFor, stegFor = () => 0, slackta = new Set(), paAndrad = () => {} }) {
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
  const flackar = new T.InstancedMesh(liggande, flackMat, MAX_SAKER + MAX_DJUR + 1); // en till på väg ur lådan
  flackar.renderOrder = -1;
  flackar.frustumCulled = flackar.visible = false;
  const flackMatris = new T.Matrix4();
  let flackLage = "";
  grupp.add(flackar);

  let konturer = true; // också på småsaker
  let markerad = null; // nyckeln på saken med den valda konturen

  function byggRecept(o) {
    o.kropp = new T.Mesh(former.for(o.id, o.steg), material.kropp);
    o.kropp.receiveShadow = true;
    o.kropp.castShadow = o.recept.sort === "golv" || o.recept.sort === "smasak";
    skuggaUtanKontur(o.kropp);
    o.grupp.add(o.kropp);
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
    o.flack = new T.Vector3(b * 1.1, 1, Math.min(b, recept.yta[1]));
    o.grupp.add(o.vands);
  }

  function ny(nyckel) {
    const id = itemIdFromKey(nyckel), recept = receptFor(id);
    const o = { nyckel, id, recept, steg: stegFor(id), grupp: new T.Group(), kropp: null, vands: null, flack: null, vagg: null };
    o.grupp.userData.nyckel = nyckel;
    if (recept.delar) byggRecept(o);
    else byggBild(o);
    satKontur(o);
    satTand(o);
    grupp.add(o.grupp);
    finns.set(nyckel, o);
    return o;
  }

  const harKontur = ({ recept }) => !!recept.delar && (konturer || recept.sort !== "smasak");
  function satKontur(o) {
    if (o.recept.delar) visaKontur(o.kropp.geometry, harKontur(o));
  }

  function satTand(o) {
    if (!o.recept.delar) return;
    const slackt = slackta.has(o.nyckel);
    if (o.nyckel === markerad) o.kropp.material = slackt ? material.valdSlackt : material.vald;
    else o.kropp.material = slackt ? material.slackt : material.kropp;
  }

  /**
   * En pokal får ett nytt recept när listan över kartorna har kommit, och en maträtt en ny form efter varje tugga.
   * Saken är kvar, bara formen byts. Den gamla formen släpps.
   */
  function bytForm() {
    for (const o of [...finns.values()]) if (!o.recept.delar !== !receptFor(o.id).delar) taBort(o); // ett ägg har kläckts: byggs om som bild
    const nya = [...finns.values()].filter((o) => o.recept !== receptFor(o.id) || (o.recept.delar && o.steg !== stegFor(o.id))), ids = new Set(nya.map((o) => o.id));
    if (!nya.length) return false;
    former.stada(new Set([...finns.values()].filter((o) => !ids.has(o.id)).map((o) => formNyckel(o.id, o.steg))));
    for (const o of nya) {
      o.recept = receptFor(o.id);
      o.steg = stegFor(o.id);
      o.kropp.geometry = former.for(o.id, o.steg);
      satKontur(o);
    }
    return true;
  }

  /** @returns {boolean} flyttades eller vreds den? */
  function stall(o, plats, karta, matt) {
    const { position: p, rotation } = o.grupp, fore = [p.x, p.y, p.z, rotation.y];
    if ("vagg" in plats) {
      const l = vaggLage(matt, plats);
      o.vagg = plats.vagg;
      p.set(l.x, l.y, l.z);
      rotation.y = l.ry;
    } else {
      const { x, z, r } = platsIRum(karta, o.nyckel);
      const under = plats.pa ? receptFor(itemIdFromKey(plats.pa)) : null;
      o.vagg = null;
      p.set(x, under ? under.bord ?? under.hojd : 0, z);
      rotation.y = (r * Math.PI) / 2;
    }
    return [p.x, p.y, p.z, rotation.y].some((v, i) => v !== fore[i]);
  }

  /** Skuggfläckarna under de platta bilderna som syns, alla i ett ritanrop. En bild som laddas har ingen än. */
  function stallFlackar() {
    const med = [...finns.values()].filter((o) => o.flack && o.grupp.visible && o.kropp.material.visible);
    const lage = med.map(({ nyckel, grupp: { position: p, rotation } }) => [nyckel, p.x, p.y, p.z, rotation.y]).join();
    if (lage === flackLage) return;
    flackLage = lage;
    med.forEach(({ grupp: { position: p, quaternion }, flack }, i) => {
      flackar.setMatrixAt(i, flackMatris.compose({ x: p.x, y: p.y + FRAN_GOLV + 0.005, z: p.z }, quaternion, flack));
    });
    flackar.count = med.length;
    flackar.visible = med.length > 0;
    flackar.instanceMatrix.needsUpdate = true;
  }

  function taBort(o) {
    o.grupp.removeFromParent();
    finns.delete(o.nyckel);
  }

  const saker = {
    grupp,
    objekt: (nyckel) => finns.get(nyckel),
    alla: () => [...finns.values()],
    antal: () => ({ former: former.antal(), bilder: bilder.antal() }),
    visa(karta, matt) {
      let andrad = bytForm();
      for (const o of [...finns.values()]) if (!Object.hasOwn(karta, o.nyckel)) {
        taBort(o);
        andrad = true;
      }
      for (const nyckel in karta) {
        const fanns = finns.has(nyckel);
        if (stall(finns.get(nyckel) ?? ny(nyckel), karta[nyckel], karta, matt) || !fanns) andrad = true;
      }
      return andrad;
    },
    /** Släpper former och bilder som inget i rummet använder. */
    stada() {
      const alla = [...finns.values()];
      former.stada(new Set(alla.map((o) => formNyckel(o.id, o.steg))));
      bilder.stada(new Set(alla.map((o) => o.id)));
    },
    byt(nyckel) {
      if (finns.has(nyckel)) taBort(finns.get(nyckel));
      saker.stada();
    },
    tand(nyckel, pa) {
      if (pa) slackta.delete(nyckel);
      else slackta.add(nyckel);
      const o = finns.get(nyckel);
      if (o) satTand(o);
    },
    markera(nyckel) {
      const fore = finns.get(markerad), o = finns.get(nyckel);
      markerad = nyckel;
      if (fore) satTand(fore);
      if (o) satTand(o);
      return !!o && harKontur(o);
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
      stallFlackar();
    },
    slapp() {
      for (const o of [...finns.values()]) taBort(o);
      former.stada();
      bilder.stada();
      for (const geo of [ruta, staende, liggande]) geo.dispose();
      flackar.dispose();
      flackMat.map.dispose();
      flackMat.dispose();
    },
  };
  return saker;
}
