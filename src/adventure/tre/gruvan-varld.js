// ============================================================================
// Pluggporten – äventyret i 3D: gruvan-varld.js  (#957)
// ----------------------------------------------------------------------------
// Bygger det som står still i Gruvan: berg, golv, räls, stöttor, lyktor, svampar
// och småsten. VAR sakerna står räknas ut i gruvan-plan.js; här blir de three-objekt.
// Allt av samma sort är ett InstancedMesh → få ritanrop. Inga riktiga skuggor:
// lyktornas sken är målat i golvet och i bergets färg.
// ============================================================================

import { WORLD, grottDjup } from "../themes/gruvan-map.js";
import { rng } from "../themes/gruvan-scen-svg.js";
import { enheter, till3d } from "./skala.js";
import { SLIPER_BREDD, lyktor, rals, stenblock, stottor, svampar } from "./gruvan-plan.js";
import { instanser, slaIhop } from "../../tre/geometri.js";
import { ritaGolv } from "./gruvan-yta.js";

const TRA = 0x9a6a42;
const TRA_LJUS = 0xb98556;
const JARN = 0x9b95a8;
const LYKTA = 0xffce73;
const BERG = [0.13, 0.094, 0.135]; // linjära färger: varm grålila sten
const BERG_LYKTA = [0.36, 0.17, 0.06]; // läggs till nära en lykta

const MITT_HOJD = 0.42; // blockens mitt, som andel av höjden: foten går ner under golvet

export function byggGruva(T) {
  const grupp = new T.Group();
  const flat = (o = {}) => new T.MeshLambertMaterial({ flatShading: true, ...o });
  const ljus = lyktor();

  // --- Berget. frustumCulled = false: figur-delen (E) flyttar block mellan mesharna, och
  // en gammal omslutande sfär får aldrig släcka hela berget. ---
  const stenar = stenblock().map((b) => {
    const p = till3d(b), r = enheter(b.r), h = enheter(b.h);
    const varm = Math.max(0, ...ljus.map((l) => 1 - Math.hypot(l.x - b.x, l.y - b.y) / 150)) ** 1.4;
    return {
      ...p, r, h,
      pos: [p.x, h * MITT_HOJD, p.z],
      skala: [r, h * (1 - MITT_HOJD), r],
      vrid: b.vrid,
      farg: BERG.map((c, i) => c * b.ton + BERG_LYKTA[i] * varm),
    };
  });
  const berg = instanser(T, new T.DodecahedronGeometry(1, 0), flat(), stenar);
  berg.frustumCulled = false;
  grupp.add(berg);

  // --- Golvet -----------------------------------------------------------------
  const canvas = document.createElement("canvas");
  ritaGolv(canvas);
  const karta = new T.CanvasTexture(canvas);
  karta.colorSpace = T.SRGBColorSpace;
  karta.anisotropy = 4;
  const golvGeo = new T.PlaneGeometry(enheter(WORLD.w), enheter(WORLD.h)).rotateX(-Math.PI / 2);
  const golv = new T.Mesh(golvGeo, new T.MeshLambertMaterial({ map: karta }));
  golv.position.set(enheter(WORLD.w) / 2, 0, enheter(WORLD.h) / 2);
  grupp.add(golv);

  // --- Räls: korta skenbitar och slipers längs samma linje ----------------------
  const spar = rals();
  const spv = enheter(SLIPER_BREDD) * 0.32; // halva spårvidden
  const skenor = spar.flatMap((s) => {
    const p = till3d(s);
    return [-1, 1].map((sida) => ({
      pos: [p.x - Math.sin(s.vinkel) * sida * spv, 0.09, p.z + Math.cos(s.vinkel) * sida * spv],
      vrid: -s.vinkel,
    }));
  });
  grupp.add(instanser(T, new T.BoxGeometry(0.42, 0.07, 0.07), flat({ color: JARN }), skenor));
  const slipers = spar.filter((_, i) => i % 2 === 0).map((s) => {
    const p = till3d(s);
    return { pos: [p.x, 0.03, p.z], vrid: -s.vinkel };
  });
  grupp.add(instanser(T, new T.BoxGeometry(0.17, 0.06, enheter(SLIPER_BREDD)), flat({ color: TRA }), slipers));

  // --- Stöttor: en mesh med eget material var, så att kameran kan tona dem en och en ---
  const stod = stottor().map((s) => {
    const b = enheter(s.bredd);
    const geo = slaIhop(T, [
      { geo: new T.BoxGeometry(0.24, 2.7, 0.24), farg: TRA, pos: [0, 1.35, -b / 2] },
      { geo: new T.BoxGeometry(0.24, 2.7, 0.24), farg: TRA, pos: [0, 1.35, b / 2] },
      { geo: new T.BoxGeometry(0.28, 0.26, b + 0.7), farg: TRA_LJUS, pos: [0, 2.75, 0] },
      { geo: new T.BoxGeometry(0.16, 0.7, 0.16), farg: TRA, pos: [0, 2.45, -b / 2 + 0.24], vrid: [Math.PI / 4, 0, 0] },
      { geo: new T.BoxGeometry(0.16, 0.7, 0.16), farg: TRA, pos: [0, 2.45, b / 2 - 0.24], vrid: [-Math.PI / 4, 0, 0] },
    ]);
    const mesh = new T.Mesh(geo, flat({ vertexColors: true }));
    const p = till3d(s);
    mesh.position.set(p.x, 0, p.z);
    mesh.rotation.y = -s.vinkel;
    grupp.add(mesh);
    return { ...p, bredd: b, mesh };
  });

  // --- Lyktor: stolpe + tak i en form, glaset för sig (det lyser av sig självt) ---
  const stolpar = slaIhop(T, [
    { geo: new T.BoxGeometry(0.12, 1.3, 0.12), farg: TRA, pos: [0, 0.65, 0] },
    { geo: new T.BoxGeometry(0.4, 0.08, 0.4), farg: 0x5a5470, pos: [0, 1.32, 0] },
    { geo: new T.ConeGeometry(0.32, 0.24, 4), farg: 0x5a5470, pos: [0, 1.88, 0], vrid: [0, Math.PI / 4, 0] },
  ]);
  const lyktLagen = ljus.map((l) => ({ pos: [enheter(l.x), 0, enheter(l.y)] }));
  const lyktStolpar = instanser(T, stolpar, flat({ vertexColors: true }), lyktLagen);
  const glas = new T.BoxGeometry(0.28, 0.4, 0.28).translate(0, 1.56, 0);
  const lyktGlas = instanser(T, glas, new T.MeshBasicMaterial({ color: LYKTA, fog: false }), lyktLagen);
  grupp.add(lyktStolpar, lyktGlas);

  // --- Svampar och småsten: pynt i en egen grupp, som släcks på nivån Låg ----------
  const pynt = new T.Group();
  grupp.add(pynt);
  const svamp = slaIhop(T, [
    { geo: new T.CylinderGeometry(0.07, 0.1, 0.36, 7), farg: 0xf1e4d2, pos: [0, 0.18, 0] },
    { geo: new T.SphereGeometry(0.3, 9, 5, 0, Math.PI * 2, 0, Math.PI / 2), farg: 0xe88fa8, pos: [0, 0.32, 0], skala: [1, 0.8, 1] },
    { geo: new T.SphereGeometry(0.06, 5, 4), farg: 0xffe3ea, pos: [0.12, 0.54, 0.08] },
    { geo: new T.SphereGeometry(0.05, 5, 4), farg: 0xffe3ea, pos: [-0.14, 0.51, 0.04] },
  ]);
  const svampLista = svampar();
  const svampLagen = svampLista.map((s) => ({ pos: [enheter(s.x), 0, enheter(s.y)], vrid: s.vrid, skala: [s.s, s.s, s.s] }));
  const svampMesh = instanser(T, svamp, flat({ vertexColors: true, emissive: 0x4a1c28 }), svampLagen);
  pynt.add(svampMesh);
  const smaLista = smasten();
  const smaMesh = instanser(T, new T.DodecahedronGeometry(1, 0), flat({ color: 0x8d7a6c }), smaLista);
  pynt.add(smaMesh);

  return {
    grupp, pynt, stenar, berg, stottor: stod,
    lyktor: { lagen: ljus.map((l) => ({ ...till3d(l), r: 0.35 })), meshar: [lyktStolpar, lyktGlas] },
    svampar: { lagen: svampLista.map((s) => ({ ...till3d(s), r: 0.32 * s.s, y: 0.6 * s.s })), meshar: [svampMesh] },
    smasten: { lagen: smaLista.map(({ pos: [x, , z], skala: [r, h] }) => ({ x, z, r, y: 1.4 * h })), meshar: [smaMesh] },
  };
}

/** Små stenar längs väggarna, bara pynt. Ligger vid kanten så att vägen är ren. */
function smasten() {
  const slump = rng(41);
  const ut = [];
  while (ut.length < 130) {
    const x = slump() * WORLD.w, y = slump() * WORLD.h, d = grottDjup(x, y);
    if (d < 2 || d > 13) continue;
    const r = 0.05 + slump() * 0.1;
    ut.push({ pos: [enheter(x), r * 0.4, enheter(y)], vrid: slump() * 6, skala: [r * 1.3, r, r] });
  }
  return ut;
}
