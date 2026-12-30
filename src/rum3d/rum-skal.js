// ============================================================================
// Rummet i 3D (#1010): golvet, bottenplattan och väggarna, och var dörren sitter.
//
// Väggarna ritas efter golvet men före allt annat, och skriver inget djup: de är alltid bakom det som står i rummet.
// En platt bild som vänds mot kameran skärs därför aldrig av väggen den står intill.
// ============================================================================

import { getPalette } from "../room-palettes.js";
import { byggForm, glodMaterial } from "./rum-bygg.js";
import { INK, TRAM, lada } from "./recept/delar.js";
import { vaggLage, vaggLangd, vaggSyns } from "./rum-plats.js";
import { RUM_MATT, RUTA } from "./rum-tal.js";

const LISTFARG = "#fff8ea";
const DORR = { vagg: 1, u: -2, y: 1 }; // som i skissen
const PX = 64; // per ruta på golvet
const FORST = -2, SEDAN = -1; // renderOrder

/** Väggen är lite längre än rummet, annars syns himlen genom hörnen. */
const vaggDelar = (langd, hojd, { wall, wall2 }) => [
  lada([langd + 0.02, hojd, 0.15], wall, [0, hojd / 2, -0.08], { runda: 0, kant: 0 }),
  lada([langd + 0.02, 0.95, 0.02], wall2, [0, 0.48, 0.005], { runda: 0, kant: 0 }),
  lada([langd, 0.05, 0.04], INK, [0, 0.97, 0.01], { runda: 0, kant: 0, glod: true }),
  lada([langd, 0.14, 0.05], LISTFARG, [0, 0.07, 0.02], { runda: 0, kant: 0 }),
  lada([langd + 0.36, 0.07, 0.22], INK, [0, hojd + 0.02, -0.08], { runda: 0, kant: 0, glod: true }),
];

function plankor(g, b, h, tra, skarv) {
  g.fillStyle = tra;
  g.fillRect(0, 0, b, h);
  g.strokeStyle = skarv;
  g.lineWidth = 4;
  g.beginPath();
  for (let rad = 0; rad * PX <= h; rad++) {
    g.moveTo(0, rad * PX);
    g.lineTo(b, rad * PX);
    for (let x = (rad * 137) % 300; x < b; x += 300) {
      g.moveTo(x, rad * PX);
      g.lineTo(x, (rad + 1) * PX);
    }
  }
  g.stroke();
}

const GOLVBILD = {
  tragolv: (g, b, h) => plankor(g, b, h, "#c9986a", "#b98658"),
  "ljust-tra": (g, b, h) => plankor(g, b, h, "#ecd2a8", "#d9bb8c"),
  rutigt(g, b, h) {
    for (let x = 0; x * PX < b; x++) for (let y = 0; y * PX < h; y++) {
      g.fillStyle = (x + y) % 2 ? "#ffffff" : "#8fc9df";
      g.fillRect(x * PX, y * PX, PX, PX);
    }
  },
  "mjuk-matta"(g, b, h) {
    g.fillStyle = "#cbb8ea";
    g.fillRect(0, 0, b, h);
    g.fillStyle = "rgba(255,255,255,.2)";
    for (let i = 0; i < 4500; i++) g.fillRect((i * 397) % b, (i * 211 + (i % 13) * 31) % h, 3, 3);
  },
};

/** @param {object} material  de delade materialen (byggMaterial) */
export function byggSkal(T, { material }) {
  const grupp = new T.Group();
  const tom = new T.BufferGeometry();
  const { b, d } = RUM_MATT.normal;

  const duk = document.createElement("canvas");
  duk.width = (b / RUTA) * PX;
  duk.height = (d / RUTA) * PX;
  const golvbild = new T.CanvasTexture(duk);
  golvbild.colorSpace = T.SRGBColorSpace;
  golvbild.anisotropy = 4;
  const golv = new T.Mesh(tom, new T.MeshLambertMaterial({ map: golvbild }));
  const platta = new T.Mesh(tom, material.kropp), plattaKant = new T.Mesh(tom, material.kant);
  golv.receiveShadow = true;
  golv.renderOrder = platta.renderOrder = plattaKant.renderOrder = FORST;
  grupp.add(golv, platta, plattaKant);

  const vaggMat = glodMaterial(T, { depthWrite: false });
  const vaggar = [0, 1, 2, 3].map(() => {
    const mesh = new T.Mesh(tom, vaggMat);
    mesh.receiveShadow = true;
    mesh.renderOrder = SEDAN;
    grupp.add(mesh);
    return mesh;
  });

  let matt = null, farg = null, golvId = null;
  const byt = (mesh, geo) => {
    if (mesh.geometry !== tom) mesh.geometry.dispose();
    mesh.geometry = geo;
  };

  function satMatt() {
    byt(golv, new T.PlaneGeometry(matt.b, matt.d).rotateX(-Math.PI / 2));
    golvbild.repeat.x = matt.b / b; // ett litet golv visar halva bilden
    const form = byggForm(T, [lada([matt.b + 0.4, 0.3, matt.d + 0.4], TRAM, [0, -0.17, 0], { runda: 0.05 })]);
    byt(platta, form.kropp);
    byt(plattaKant, form.kant);
  }

  function satVaggar(palett) {
    vaggar.forEach((mesh, i) => {
      const form = byggForm(T, vaggDelar(vaggLangd(matt, i), matt.h, palett));
      form.kant.dispose();
      byt(mesh, form.kropp);
      const p = vaggLage(matt, { vagg: i, u: 0, y: 0 });
      mesh.position.set(p.x, p.y, p.z);
      mesh.rotation.y = p.ry;
    });
  }

  return {
    grupp,
    vaggar,
    golv,
    dorr: DORR,
    /** Bygger bara om det som är ändrat. */
    sat({ matt: nyMatt, paletteId, golv: nyttGolv }) {
      const palett = getPalette(paletteId), nyStorlek = nyMatt !== matt;
      matt = nyMatt;
      if (nyStorlek) satMatt();
      if (nyStorlek || palett !== farg) satVaggar((farg = palett));
      if (nyttGolv === golvId) return;
      golvId = nyttGolv;
      (GOLVBILD[golvId] ?? GOLVBILD.tragolv)(duk.getContext("2d"), duk.width, duk.height);
      golvbild.needsUpdate = true;
    },
    /** Väggarna närmast kameran försvinner. */
    visaVaggar(oga) {
      vaggar.forEach((mesh, i) => { mesh.visible = vaggSyns(matt, i, oga); });
    },
    slapp() {
      for (const mesh of [golv, platta, plattaKant, ...vaggar]) mesh.geometry.dispose();
      golvbild.dispose();
      golv.material.dispose();
      vaggMat.dispose();
    },
  };
}
