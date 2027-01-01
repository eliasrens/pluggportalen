// ============================================================================
// Figurerna i 3D (#1032): lederna i three, och hur en ställning (rorelser.js) sätts på dem. T = three-modulen.
//
//   ledNummer(matt) → { led: ledens nummer i skelettet }, till raknaGeo i bygg.js
//   byggSkelett(T, matt) → { rot, skelett, stall(p), satLigger(v), satLage(v), punkt(led, [x, y, z]), slapp() }
//     rot     leden som allt hänger i. Läggs i figurens grupp
//     satLigger  så mycket det som bärs lutar bakåt i sängen, i radianer
//     satLage    hur det på ryggen läggs platt i sängen (ligglage i ryggsaker.js)
//     punkt   en punkt på en led i vila, räknad i gruppens meter så som lederna står nu
// ============================================================================

import { tillMeter } from "./bygg.js";
import { PER_METER } from "./delar.js";
import { mjuk } from "./nat.js";

const G = Math.PI / 180;
const UTAT = 8 * G;
const DOLT = 0.001; // skalan på det som inte syns. Noll ger trasiga normaler

export const ledNummer = (matt) => Object.fromEntries(Object.keys(matt.leder).map((led, i) => [led, i]));

export function byggSkelett(T, matt) {
  const namn = Object.keys(matt.leder), leder = {}, rum = tillMeter(matt.golv);
  namn.forEach((n) => {
    const { i: far, vid } = matt.leder[n], ben = (leder[n] = new T.Bone()), hem = new T.Vector3(...rum(vid));
    if (far) hem.sub(new T.Vector3(...rum(matt.leder[far].vid)));
    ben.name = n;
    ben.position.copy(hem);
    if (far) leder[far].add(ben);
  });
  leder.rot.updateMatrixWorld(true);
  const skelett = new T.Skeleton(namn.map((n) => leder[n]));
  const hemma = { rot: leder.rot.position.y, benY: leder.benV.position.y, benZ: leder.benV.position.z, ryggX: leder.rygg.position.x, ryggY: leder.rygg.position.y, ryggZ: leder.rygg.position.z };

  let ligger = 0, lage = { platt: 1, fram: 0, upp: 0, lut: 0, vik: 0, sida: 0, bred: [1, 1] };
  const vrid = new T.Quaternion(), euler = new T.Euler();
  return {
    rot: leder.rot, skelett,
    satLigger(v) { ligger = v; },
    satLage(v) { lage = v; },
    stall(p) {
      const { rot, bal, huvud, ogon, blund, armV, armH, handV, handH, benV, benH, lagV, lagH, svans, rygg, ryggV, ryggH, ryggN, ryggF, ryggL } = leder;
      rot.position.set(0, hemma.rot + p.lyft / PER_METER, p.bak / PER_METER);
      rot.rotation.set(p.lut, 0, p.rull);
      rot.scale.set(p.bred, p.hog, p.bred);
      bal.rotation.set(...p.bal);
      huvud.rotation.set(...p.huvud);
      // Armen är byggd som i bilden (vila). Först ut åt sidan, sedan framåt.
      armV.rotation.set(-p.armV.fram, 0, matt.vila.armV * G - p.armV.ut);
      armH.rotation.set(-p.armH.fram, 0, p.armH.ut - matt.vila.armH * G);
      // Det som bärs i handen hålls upprätt när armen svänger.
      handV.quaternion.copy(armV.quaternion).invert();
      handH.quaternion.copy(armH.quaternion).invert();
      // I sängen lutar det bakåt runt handen, ner mot madrassen, och lite ut från huvudet.
      if (p.ligg) handH.quaternion.multiply(vrid.setFromEuler(euler.set(-ligger * p.ligg, 0, -UTAT * p.ligg)));
      for (const [ben, upp] of [[benV, p.fotV], [benH, p.fotH]]) {
        ben.position.y = hemma.benY + upp / PER_METER;
        ben.position.z = hemma.benZ + p.benFram / PER_METER;
      }
      benV.rotation.x = p.benV;
      benH.rotation.x = p.benH;
      for (const [lag, vinkel] of [[lagV, p.benV], [lagH, p.benH]]) lag.scale.setScalar(Math.max(DOLT, mjuk(0.35, 0.9, Math.abs(vinkel))));
      svans.rotation.set(...p.svans);
      svans.scale.setScalar(p.svansLangd);
      // Det på ryggen: platt på madrassen i sängen. Vingarna slår bakåt, bort från kroppen, och tyget nertill följer med svansen.
      rygg.position.set(hemma.ryggX + (p.platt * lage.sida) / PER_METER, hemma.ryggY + (p.platt * lage.upp) / PER_METER, hemma.ryggZ + (p.platt * lage.fram) / PER_METER);
      const [topp, nere] = lage.bred.map((v) => 1 + (v - 1) * p.platt);
      rygg.scale.set(topp, 1, 1 + (lage.platt - 1) * p.platt);
      ryggN.scale.x = nere / topp;
      rygg.rotation.x = lage.lut * p.platt;
      ryggV.rotation.set(0, -p.flax, -lage.vik * p.platt);
      ryggH.rotation.set(0, p.flax, lage.vik * p.platt);
      ryggN.rotation.set(...p.fall);
      ryggF.scale.setScalar(Math.max(DOLT, 1 - p.platt));
      ryggL.scale.setScalar(Math.max(DOLT, p.platt));
      const slutna = p.blund > 0.7;
      ogon.scale.set(1, slutna ? DOLT : 1 - p.blund, slutna ? DOLT : 1);
      blund.scale.setScalar(slutna ? 1 : DOLT);
    },
    punkt(led, p) {
      const v = new T.Vector3(...rum(p)).sub(new T.Vector3(...rum(matt.leder[led].vid)));
      for (let ben = leder[led]; ben?.isBone; ben = ben.parent) {
        ben.updateMatrix();
        v.applyMatrix4(ben.matrix);
      }
      return { x: v.x, y: v.y, z: v.z };
    },
    slapp() {
      skelett.dispose();
      leder.rot.removeFromParent();
    },
  };
}
