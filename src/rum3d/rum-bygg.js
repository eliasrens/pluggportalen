// ============================================================================
// Rummet i 3D (#1010): från recept till geometri. T = three-modulen.
//
//   byggForm(T, delar) → { kropp, kant }   två geometrier, alltså två ritanrop
//   byggSak(T, delar)  → geometri          kroppen och konturen tillsammans, alltså ett ritanrop (#1013)
//   visaKontur(geo, pa)                    med eller utan konturen
//   skuggaUtanKontur(mesh)                 bara kroppen kastar skugga
//   byggMaterial(T)    → materialen som alla saker delar
//   skapaFormer(T)     → { for(id, steg?), stada(behall?), antal() }   lika saker delar geometri. behall = nycklar ur formNyckel(id, steg)
//
// Det som lyser (skärmar, lampskärmar) ligger i samma geometri som resten. Varje hörn bär `glod`: 0, 1 för det som
// lyser när saken är tänd, eller KONTUR för konturen, som har samma färg i allt ljus. Annars hade varje lampa och
// varje kontur blivit ett ritanrop till.
// ============================================================================

import { slaIhop } from "../tre/geometri.js";
import { INK } from "./recept/delar.js";
import { receptFor } from "./recept.js";
import { matDelar } from "./recept/mat.js";

const RUNDA = 0.06;
const KANT = 0.028;
const SIDOR = 18;
const KONTUR = 2; // glod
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
  if (form === "egen") return matt(T);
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

/** Konturen är kroppen lite större och sedd inifrån. Här vänds dess trianglar, så att samma material duger till båda. */
export function byggSak(T, delar) {
  const { kropp, kant } = byggForm(T, delar), antal = hornAntal(kropp), extra = hornAntal(kant);
  const vand = new Float32Array(extra * 3), fran = kant.attributes.position.array;
  for (let i = 0; i < extra; i++) {
    const j = (i + [0, 1, -1][i % 3]) * 3;
    vand.set(fran.subarray(j, j + 3), i * 3);
  }
  const ink = new T.Color(tal(INK)).toArray(), till = {
    position: vand,
    normal: new Float32Array(extra * 3).fill(1), // används inte, men får inte vara noll
    color: Float32Array.from({ length: extra * 3 }, (_, i) => ink[i % 3]),
    glod: new Float32Array(extra).fill(KONTUR),
  };
  const geo = new T.BufferGeometry();
  for (const [namn, delen] of Object.entries(till)) {
    const { array, itemSize } = kropp.attributes[namn], hel = new Float32Array(array.length + delen.length);
    hel.set(array);
    hel.set(delen, array.length);
    geo.setAttribute(namn, new T.BufferAttribute(hel, itemSize));
  }
  kropp.dispose();
  kant.dispose();
  Object.assign(geo.userData, { kropp: antal, syns: Infinity });
  return geo;
}

export function visaKontur(geo, pa) {
  geo.userData.syns = pa ? Infinity : geo.userData.kropp;
  geo.setDrawRange(0, geo.userData.syns);
}

export function skuggaUtanKontur(mesh) {
  mesh.onBeforeShadow = (_r, _o, _k, _s, geo) => geo.setDrawRange(0, geo.userData.kropp);
  mesh.onAfterShadow = (_r, _o, _k, _s, geo) => geo.setDrawRange(0, geo.userData.syns);
}

const SLACKT = 0.7; // så ljus är en släckt lampskärm mot en tänd

/** Vanligt matt material där hörn med glod = 1 lyser själva, och konturen alltid. styrka 0 = släckt. kontur = dess T.Color. */
export function glodMaterial(T, { styrka = 1, kontur = new T.Color(tal(INK)), ...val } = {}) {
  const mat = new T.MeshLambertMaterial({ vertexColors: true, ...val });
  mat.onBeforeCompile = (program) => {
    program.uniforms.glodStyrka = { value: styrka };
    program.uniforms.konturFarg = { value: kontur };
    program.vertexShader = program.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float glod;\nvarying float vGlod;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvGlod = glod;");
    program.fragmentShader = program.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float glodStyrka;\nuniform vec3 konturFarg;\nvarying float vGlod;")
      .replace("#include <emissivemap_fragment>", `float glod = min( vGlod, 1.0 ), tand = vGlod > 1.5 ? 1.0 : glodStyrka;
        if ( vGlod > 1.5 ) diffuseColor.rgb = konturFarg;
        totalEmissiveRadiance += diffuseColor.rgb * glod * tand;
        diffuseColor.rgb *= 1.0 - glod * mix( ${(1 - SLACKT).toFixed(2)}, 1.0, tand );`);
  };
  return mat;
}

/** vald och valdSlackt är för den enda sak som är vald eller flyttas. De delar konturfärg: vald.userData.kontur (T.Color). */
export function byggMaterial(T) {
  const kontur = new T.Color();
  return {
    vald: Object.assign(glodMaterial(T, { kontur }), { userData: { kontur } }),
    valdSlackt: glodMaterial(T, { styrka: 0, kontur }),
    kropp: glodMaterial(T),
    slackt: glodMaterial(T, { styrka: 0 }),
    kant: new T.MeshBasicMaterial({ color: tal(INK), side: T.BackSide }),
  };
}

/** En maträtt har en form per tuggsteg (#1019). Allt annat har steg 0. */
export const formNyckel = (id, steg = 0) => (steg ? `${id}:${steg}` : id);

/** Formerna per sak-id och tuggsteg. De byggs första gången de behövs. */
export function skapaFormer(T) {
  const former = new Map();
  return {
    for(id, steg = 0) {
      const nyckel = formNyckel(id, steg);
      if (!former.has(nyckel)) former.set(nyckel, byggSak(T, steg ? matDelar(id, steg) : receptFor(id).delar));
      return former.get(nyckel);
    },
    /** Släpper alla former utom dem i `behall`. */
    stada(behall = new Set()) {
      for (const [nyckel, geo] of former) {
        if (behall.has(nyckel)) continue;
        geo.dispose();
        former.delete(nyckel);
      }
    },
    antal: () => former.size,
  };
}
