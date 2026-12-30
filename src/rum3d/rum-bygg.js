// ============================================================================
// Rummet i 3D (#1010): från recept till geometri. T = three-modulen.
//
//   byggForm(T, delar) → { kropp, kant }   två geometrier, alltså två ritanrop
//   byggMaterial(T)    → materialen som alla saker delar
//   skapaFormer(T)     → { for(id), stada(behall?), antal() }   lika saker delar geometri
//
// Det som lyser (skärmar, lampskärmar) ligger i samma geometri som resten. Varje hörn bär `glod`, 0 eller 1,
// och materialet låter de hörnen lysa själva. Annars hade varje lampa blivit ett ritanrop till.
// ============================================================================

import { slaIhop } from "../tre/geometri.js";
import { INK } from "./recept/delar.js";
import { receptFor } from "./recept.js";

const RUNDA = 0.06;
const KANT = 0.028;
const SIDOR = 18;
const tal = (farg) => Number.parseInt(farg.slice(1), 16);

/** Låda med avfasade hörn: en utdragen åttahörning, avfasad också fram och bak. */
function rundLada(T, [b, h, d], runda) {
  const r = Math.min(runda, b / 2.05, h / 2.05, d / 2.05), k = r * 0.55; // k = det som avfasningen lägger till
  const x = b / 2 - k, y = h / 2 - k, xi = b / 2 - r, yi = h / 2 - r;
  const s = new T.Shape([[-xi, -y], [xi, -y], [x, -yi], [x, yi], [xi, y], [-xi, y], [-x, yi], [-x, -yi]].map((p) => new T.Vector2(...p)));
  const djup = d - 2 * k;
  return new T.ExtrudeGeometry(s, { depth: djup, bevelEnabled: true, bevelThickness: k, bevelSize: k, bevelSegments: 2, curveSegments: 1 })
    .translate(0, 0, -djup / 2);
}

function delGeo(T, { form, matt, runda = RUNDA, sidor = SIDOR }) {
  if (form === "cyl") return new T.CylinderGeometry(...matt, sidor);
  if (form === "kula") return new T.SphereGeometry(matt[0], 16, 12);
  return runda ? rundLada(T, matt, runda) : new T.BoxGeometry(...matt);
}

/** Samma del, `tjock` större åt alla håll. Sedd inifrån blir den en mörk kant runt delen. */
function kantGeo(T, geo, tjock, skala = [1, 1, 1]) {
  const g = geo.clone();
  g.computeBoundingBox();
  const mitt = g.boundingBox.getCenter(new T.Vector3()), storlek = g.boundingBox.getSize(new T.Vector3());
  const k = ["x", "y", "z"].map((a, i) => 1 + (2 * tjock) / skala[i] / Math.max(storlek[a], 0.02));
  return g.translate(-mitt.x, -mitt.y, -mitt.z).scale(...k).translate(mitt.x, mitt.y, mitt.z);
}

const hornAntal = (geo) => (geo.index ?? geo.attributes.position).count;

export function byggForm(T, delar) {
  const kropp = [], kant = [], glod = [];
  for (const del of delar) {
    const geo = delGeo(T, del), lage = { pos: del.pos, vrid: del.vrid, skala: del.skala, farg: tal(del.farg) };
    const tjock = del.kant ?? KANT;
    if (tjock) kant.push({ ...lage, geo: kantGeo(T, geo, tjock, del.skala) });
    glod.push([hornAntal(geo), del.glod ? 1 : 0]);
    kropp.push({ ...lage, geo });
  }
  const form = { kropp: slaIhop(T, kropp), kant: slaIhop(T, kant) };
  const lyser = new Float32Array(form.kropp.attributes.position.count);
  let i = 0;
  for (const [antal, v] of glod) lyser.fill(v, i, (i += antal));
  form.kropp.setAttribute("glod", new T.BufferAttribute(lyser, 1));
  for (const namn of ["color", "normal"]) form.kant.deleteAttribute(namn); // konturen har en enda färg
  return form;
}

const SLACKT = 0.7; // så ljus är en släckt lampskärm mot en tänd

/** Vanligt matt material där hörn med glod = 1 lyser själva. styrka 0 = släckt. */
export function glodMaterial(T, { styrka = 1, ...val } = {}) {
  const mat = new T.MeshLambertMaterial({ vertexColors: true, ...val });
  mat.onBeforeCompile = (program) => {
    program.uniforms.glodStyrka = { value: styrka };
    program.vertexShader = program.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float glod;\nvarying float vGlod;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvGlod = glod;");
    program.fragmentShader = program.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float glodStyrka;\nvarying float vGlod;")
      .replace("#include <emissivemap_fragment>", `totalEmissiveRadiance += diffuseColor.rgb * vGlod * glodStyrka;
        diffuseColor.rgb *= 1.0 - vGlod * mix( ${(1 - SLACKT).toFixed(2)}, 1.0, glodStyrka );`);
  };
  return mat;
}

export function byggMaterial(T) {
  return {
    kropp: glodMaterial(T),
    slackt: glodMaterial(T, { styrka: 0 }),
    kant: new T.MeshBasicMaterial({ color: tal(INK), side: T.BackSide }),
  };
}

/** Formerna per sak-id. De byggs första gången de behövs. */
export function skapaFormer(T) {
  const former = new Map();
  return {
    for(id) {
      if (!former.has(id)) former.set(id, byggForm(T, receptFor(id).delar));
      return former.get(id);
    },
    /** Släpper alla former utom dem i `behall`. */
    stada(behall = new Set()) {
      for (const [id, { kropp, kant }] of former) {
        if (behall.has(id)) continue;
        kropp.dispose();
        kant.dispose();
        former.delete(id);
      }
    },
    antal: () => former.size,
  };
}
