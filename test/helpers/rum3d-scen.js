// Rigg för 3D-rummets scen i node (#1010): sidan ur aventyr-rig.js, den riktiga three.js och en renderare
// som räknar ritanropen på samma sätt som WebGLRenderer gör.
//   const rigg = await skapaRumRigg();
//   const { scen, ritat } = rigg.starta({ antal: 40 });   …   rigg.stada();
import { duk, renderare } from "./tre-rig.js";
import { skapaRigg } from "./aventyr-rig.js";
import { exempelRum } from "../../preview/rum-3d-exempel.js";

export const YTOR = {
  dator: { bredd: 1366, hojd: 768, topp: 60, lada: 160 },
  platta: { bredd: 820, hojd: 1180, topp: 60, lada: 200 },
  mobil: { bredd: 390, hojd: 844, topp: 60, lada: 220 },
};

/** Allt som blir ett ritanrop: synligt, med hörn, och inom synfältet. */
export function ritanrop(T, scen, kamera) {
  scen.updateMatrixWorld();
  kamera.updateMatrixWorld();
  const synfalt = new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(kamera.projectionMatrix, kamera.matrixWorldInverse));
  let antal = 0;
  scen.traverseVisible((o) => {
    if (!(o.isMesh || o.isSprite) || !o.geometry.attributes.position?.count) return;
    if (o.frustumCulled && !synfalt.intersectsObject(o)) return;
    // Three ritar baksidan och framsidan var för sig när ett genomskinligt material syns från båda håll (de platta bilderna).
    for (const m of [o.material].flat()) antal += m.transparent && m.side === T.DoubleSide && !m.forceSinglePass ? 2 : 1;
  });
  return antal;
}

export async function skapaRumRigg() {
  const rig = await skapaRigg();
  duk(rig.doc);
  const forra = globalThis.Image;
  const laddade = [];
  globalThis.Image = class { set src(v) { laddade.push(v); queueMicrotask(() => this.onload()); } };
  const T = await (await import("../../src/tre/tre-ladda.js")).laddaThree();
  await (await import("../../src/art-items.js")).loadCollectionArt();
  const { skapaRumScen } = await import("../../src/rum3d/rum-scen.js");
  let scener = [];
  function stangAlla() {
    for (const s of scener) s.stada();
    scener = [];
  }
  return {
    T, rig, laddade,
    /** o = valen till exempelRum, och yta, kvall, niva, rum och det som skapaRumScen tar. */
    starta({ yta = YTOR.dator, rum, kvall = false, niva = 2, litet, antal, blandat, ...o } = {}) {
      const ritat = { bilder: 0, slappt: 0, skuggor: 0 };
      const skapaRenderare = () => {
        const r = renderare(ritat), rita = r.render;
        return Object.assign(r, {
          shadowMap: {},
          getContext: () => null,
          render(...a) {
            if (r.shadowMap.needsUpdate) ritat.skuggor++;
            r.shadowMap.needsUpdate = false; // som WebGLShadowMap
            rita(...a);
          },
        });
      };
      const scen = skapaRumScen({ T, fastNiva: niva, skapaRenderare, ...o });
      scener.push(scen);
      scen.satKvall(kvall);
      scen.visaRum(rum ?? exempelRum({ litet, antal, blandat }));
      scen.storlek(yta);
      scen.ruta(0, 0);
      return { scen, ritat };
    },
    stang(scen) {
      scener = scener.filter((s) => s !== scen);
      scen.stada();
    },
    stangAlla,
    stada() {
      stangAlla();
      rig.stada();
      if (forra) globalThis.Image = forra;
      else delete globalThis.Image;
    },
  };
}
