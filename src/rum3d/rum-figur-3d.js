// ============================================================================
// Rummet i 3D (#1029): figuren i 3D (src/figur3d/) i rummet. Gränssnittet står i rum-figur.js.
//
// Figuren själv gör rörelsen: benen, hoppet, hur den sitter och ligger. Här flyttas och vrids den, och när den sätter sig,
// lägger sig eller reser sig glider den i en liten båge mellan golvet och möbeln. Med prefers-reduced-motion är den där direkt.
// ============================================================================

import { vinkelDiff } from "../tre/vinkel.js";
import { BILD_KVALL, HOPP } from "./rum-tal.js";

const RESA = 0.4; // sekunder till eller från möbeln
const BAGE = { sitta: 0.1, sova: 0.25 }; // så högt lyfter den på vägen
const KLIV = 0.4; // meter i sekunden upp på och ner från en matta
const VAR = 5; // vart femte hörn räcker för att mäta figuren
const SJUNK = 0.1; // så djupt ligger kroppen i madrassen, så att täcket blir lågt
const SANG = { sjunk: SJUNK, tacke: 0.04 }; // det figuren bär sjunker inte ner: det ligger på madrassen, eller på täcket som är så här tjockt bredvid
const LUFT = 0.03, SVANG = 0.06; // runt det den bär: åt sidan, och fram och bak när armen svänger

const mjuk = (k) => k * k * (3 - 2 * k);

export function skapaFigur3d(T, { figur3d: figur, gangfart }, { lugnt }) {
  const { grupp } = figur;
  let matten = null;
  let nu = null; // { x, y, z, rot } där gruppen är. null = har inte visats än
  let vilar = null, resa = null; // resa = { fran, t, bage }

  /** Gruppen ställs så att figuren hamnar rätt. I sängen är det huvudets plats som gäller. */
  function plats(vila) {
    if (vila.sort === "sitta") return { x: vila.x, y: 0, z: vila.z, rot: Math.PI / 2 - vila.riktning };
    const { x, z } = figur.huvud(), [s, c] = [Math.sin(vila.rot), Math.cos(vila.rot)];
    return { x: vila.huvud.x - x * c - z * s, y: 0, z: vila.huvud.z + x * s - z * c, rot: vila.rot };
  }

  /** Lägger figuren ner ett ögonblick och mäter den från huvudets mitt. Inget hinner ritas. */
  function mat() {
    figur.satRorelse("sova", { hojd: SJUNK, ...SANG });
    for (let i = 0; i < 2; i++) figur.stega(1); // ett hopp görs klart först
    const h = figur.huvud(), m = { topp: 0, fot: 0, vanster: 0, hoger: 0, sjunk: SJUNK, kropp: [], sak: [] }, p = new T.Vector3(), armen = [];
    grupp.updateMatrixWorld(true);
    grupp.traverseVisible((o) => {
      if (!o.isSkinnedMesh) return;
      const { skinIndex, skinWeight } = o.geometry.attributes, [huvud, arm, hand] = ["huvud", "armH", "handH"].map((namn) => o.skeleton.bones.findIndex((ben) => ben.name === namn));
      const foljer = (i, led) => [0, 1, 2, 3].some((k) => skinIndex.getComponent(i, k) === led && skinWeight.getComponent(i, k) > 0.5), klader = o.name !== "kropp";
      for (let i = 0; i < o.geometry.attributes.position.count; i += VAR) {
        o.getVertexPosition(i, p);
        const langs = p.z - h.z;
        m.topp = Math.max(m.topp, -langs);
        m.fot = Math.max(m.fot, langs);
        // Huvudet är inte under täcket. Elefantens snabel ligger ovanpå.
        if (foljer(i, huvud)) continue;
        const punkt = [p.x - h.x, langs, p.y];
        if (klader && foljer(i, hand)) { m.sak.push(punkt); continue; }
        if (foljer(i, arm) || foljer(i, hand)) { armen.push(punkt); continue; }
        if (langs < 0.25) continue;
        m.vanster = Math.max(m.vanster, h.x - p.x);
        m.hoger = Math.max(m.hoger, p.x - h.x);
        m.kropp.push(punkt);
      }
    });
    // Armen som bär något ligger på täcket. Annars är den under det.
    if (m.sak.length) m.sak.push(...armen);
    else for (const punkt of armen) if (punkt[1] >= 0.25) { m.hoger = Math.max(m.hoger, punkt[0]); m.kropp.push(punkt); }
    figur.satRorelse("sta");
    figur.stega(1);
    return m;
  }

  /** Lådan runt det den bär när den står och går, från figurens mitt. null = inget. Mäts innan figuren har visats. */
  function matSak() {
    const m = { x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity, y0: Infinity }, p = new T.Vector3();
    grupp.updateMatrixWorld(true);
    grupp.traverseVisible((o) => {
      if (!o.isSkinnedMesh || o.name === "kropp") return;
      const { skinIndex, position } = o.geometry.attributes, hand = o.skeleton.bones.findIndex((ben) => ben.name === "handH");
      for (let i = 0; i < position.count; i++) {
        if (skinIndex.getX(i) !== hand) continue;
        o.getVertexPosition(i, p);
        Object.assign(m, { x0: Math.min(m.x0, p.x - LUFT), x1: Math.max(m.x1, p.x + LUFT), z0: Math.min(m.z0, p.z - SVANG), z1: Math.max(m.z1, p.z + SVANG), y0: Math.min(m.y0, p.y) });
      }
    });
    return m.y0 < Infinity ? m : null;
  }
  const sak = matSak();

  return {
    grupp, sak,
    get rorelse() { return figur.rorelse; },
    matt: () => (matten ??= mat()),
    utanpa: figur.utanpa,
    hoppa: () => figur.satRorelse("hoppa", HOPP),
    flytta() { nu = vilar = resa = null; },
    satKvall: (pa) => figur.satEgenljus(pa ? BILD_KVALL : 0xffffff),
    stega({ p, golv = 0, riktning, dt, gar, fart, vila }) {
      if (vila) figur.satRorelse(vila.sort, { hojd: vila.hojd, ...(vila.sort === "sova" ? SANG : {}) });
      else if (gar) figur.satRorelse("ga", { tempo: fart / gangfart });
      else figur.satRorelse("sta");
      figur.satAndas(vila?.sort === "sova");

      const forsta = !nu;
      // Är figuren i luften landar den först. Annars hade den stått i möbeln.
      const ny = figur.rorelse === "hoppa" ? vilar : vila;
      if (ny !== vilar) {
        resa = lugnt || forsta ? null : { fran: nu, t: 0, bage: BAGE[(ny ?? vilar).sort] };
        vilar = ny;
      }
      const mal = vilar ? plats(vilar) : { x: p.x, y: golv, z: p.z, rot: Math.PI / 2 - riktning };
      let ror = forsta;
      if (resa) {
        const k = mjuk(Math.min(1, (resa.t += dt) / RESA)), { fran, bage } = resa, mellan = (a) => fran[a] + (mal[a] - fran[a]) * k;
        nu = { x: mellan("x"), y: mellan("y") + bage * 4 * k * (1 - k), z: mellan("z"), rot: fran.rot + vinkelDiff(mal.rot, fran.rot) * k };
        if (resa.t >= RESA) resa = null;
        ror = true;
      } else {
        if (!forsta && !vilar && !lugnt) {
          mal.y = nu.y + Math.max(-KLIV * dt, Math.min(KLIV * dt, mal.y - nu.y));
          ror = mal.y !== nu.y;
        }
        nu = mal;
      }
      grupp.position.set(nu.x, nu.y, nu.z);
      grupp.rotation.y = nu.rot;
      // En figur som bytt kläder i soffan sitter redan: då glider den inte ner igen.
      return figur.stega(forsta ? 1 : dt) || ror;
    },
    slapp: figur.slapp,
  };
}
