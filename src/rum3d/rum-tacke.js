// ============================================================================
// Rummet i 3D (#1029): täcket över den som sover, och de små "z" som stiger från huvudet.
//
//   const tacke = skapaTacke(T, { material, vila, matt, lugnt })     vila ur sovplats(), matt = figurens mått
//   scen.varld.add(tacke.grupp)
//   tacke.stega(dt, kamera)      täcket läggs på, andas med figuren, och z:na stiger. Med lugnt är allt stilla
//   tacke.slapp()
//
// Två ritanrop: täcket är en form som möblernas (rum-bygg.js), med samma material som sängen, och z:na är en bild i tre storlekar.
// ============================================================================

import { byggSak } from "./rum-bygg.js";
import { INK, lada } from "./recept/delar.js";

const HAKA = 0.36; // från huvudets mitt ner till täckets kant
const TJOCK = 0.05; // luft över magen: plats att andas
const LAGT = 0.2; // sidorna, ner över madrassen
const UNDER = 0.1; // täcket börjar en bit under ryggen, så att det aldrig svävar
const PA_TID = 0.3;
const ANDAS = { takt: 1.3, djup: 0.025 }; // figurens egen takt när den sover
const Z = { antal: 3, tid: 3.6, upp: 0.6, fran: 0.62, storlek: 0.2, sida: 0.16 };

function delar({ langs, at, bredd, sov: { till, tacke: [farg, vik] } }, matt) {
  const fran = langs + HAKA, slut = Math.min(langs + matt.fot + 0.08, till), langd = slut - fran, mitt = (fran + slut) / 2;
  const hojd = matt.hojd + TJOCK + UNDER, smal = Math.min(bredd, 0.96);
  return [
    lada([bredd, LAGT + UNDER, langd], farg, [0, (LAGT + UNDER) / 2, mitt], { runda: 0.1 }),
    lada([smal, hojd, langd - 0.02], farg, [Math.max(at, (smal - bredd) / 2), hojd / 2, mitt], { runda: 0.24 }),
    lada([smal + 0.03, hojd + 0.02, 0.14], vik, [Math.max(at, (smal - bredd) / 2), hojd / 2, fran + 0.05], { runda: 0.07 }),
  ];
}

function zBild(T) {
  const duk = document.createElement("canvas");
  duk.width = duk.height = 64;
  const g = duk.getContext("2d");
  Object.assign(g, { font: "900 60px system-ui, sans-serif", textAlign: "center", textBaseline: "middle", lineJoin: "round", lineWidth: 10, strokeStyle: INK, fillStyle: "#ffffff" });
  g.strokeText("z", 32, 28);
  g.fillText("z", 32, 28);
  const map = new T.CanvasTexture(duk);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}

export function skapaTacke(T, { material, vila, matt, lugnt }) {
  const grupp = new T.Group();
  const tacke = new T.Mesh(byggSak(T, delar(vila, matt)), material);
  tacke.receiveShadow = true;
  // Täcket ligger som sängen: receptets mått räknas från dess mitt.
  const [s, c] = [Math.sin(vila.rot), Math.cos(vila.rot)];
  tacke.position.set(vila.huvud.x - vila.at * c - vila.langs * s, vila.hojd - UNDER, vila.huvud.z + vila.at * s - vila.langs * c);
  tacke.rotation.y = vila.rot;

  const zMat = new T.MeshBasicMaterial({ map: zBild(T), transparent: true, depthWrite: false });
  const zGeo = new T.PlaneGeometry(1, 1), z = new T.InstancedMesh(zGeo, zMat, Z.antal);
  z.frustumCulled = false;
  z.renderOrder = 5; // efter den platta figuren
  grupp.add(tacke, z);

  const lage = new T.Vector3(), storlek = new T.Vector3(), matris = new T.Matrix4(), sida = new T.Vector3();
  let t = 0;
  return {
    grupp,
    stega(dt, kamera) {
      t += dt;
      const pa = lugnt ? 1 : Math.min(1, t / PA_TID);
      tacke.scale.y = pa * (lugnt ? 1 : 1 + ANDAS.djup * Math.sin(t * ANDAS.takt));
      sida.set(1, 0, 0).applyQuaternion(kamera.quaternion);
      for (let i = 0; i < Z.antal; i++) {
        const k = lugnt ? (i + 1) / (Z.antal + 1) : (t / Z.tid + i / Z.antal) % 1;
        const stor = Z.storlek * (0.5 + 0.7 * k) * Math.min(1, 6 * k, 5 * (1 - k)) * pa; // växer på vägen upp, och krymper bort
        lage.set(vila.huvud.x, vila.hojd + Z.fran + Z.upp * k, vila.huvud.z).addScaledVector(sida, 0.12 + Z.sida * (k + 0.4 * Math.sin(k * 7)));
        z.setMatrixAt(i, matris.compose(lage, kamera.quaternion, storlek.setScalar(Math.max(stor, 1e-4))));
      }
      z.instanceMatrix.needsUpdate = true;
    },
    slapp() {
      grupp.removeFromParent();
      tacke.geometry.dispose();
      z.dispose();
      zGeo.dispose();
      zMat.map.dispose();
      zMat.dispose();
    },
  };
}
