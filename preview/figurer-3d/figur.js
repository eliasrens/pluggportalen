// ============================================================================
// Prov: figurerna i 3D (#1030). Från recept till ett skinn med leder i three. T = three-modulen.
//
//   byggFigur(T, recept) → { grupp, kla(id, pa), rita(rorelse, tid), trianglar(), slapp() }
//
// Hela figuren med konturen är EN geometri och ett ritanrop, som möblerna i rummet (src/rum3d/rum-bygg.js på
// 3D-epicens gren): konturen är formen lite större, med trianglarna vända så att bara insidan syns. Varje plagg
// är ett ritanrop till, och skuggan ett.
// ============================================================================

import { ritaSken } from "../../src/tre/sken.js";
import { KLADER } from "./klader.js";
import { BLACK } from "./kropp.js";
import { mjuk, normaler } from "./nat.js";
import { blanda, stallning } from "./rorelser.js";

const GOLV = 116; // bildens golv: y uppåt räknas härifrån
const EGET = 0.5; // så mycket lyser hela figuren själv, så att färgerna håller sig nära bildens platta färger
const OVERGANG = 0.3; // sekunder mellan två rörelser
const rum = ([x, y, z]) => [x - 50, GOLV - y, z];

/** Alla delar i en geometri: färg, glod och högst två leder per hörn. */
function byggGeo(T, delar, nummer) {
  const pos = [], norm = [], farger = [], glod = [], led = [], vikt = [], index = [];
  const farg = new T.Color();
  const lagg = (d, nat, n, farghex, lyser, ut, vand) => {
    const start = pos.length / 3;
    farg.set(farghex);
    nat.pos.forEach((p, i) => {
      const q = p.map((v, k) => v + n[i][k] * ut + (vand && k === 2 ? d.fram ?? 0 : 0)), [x, y, z] = rum(q);
      pos.push(x, y, z);
      norm.push(n[i][0], -n[i][1], n[i][2]);
      farger.push(farg.r, farg.g, farg.b);
      glod.push(Math.max(EGET, lyser));
      const v = typeof d.led === "function" ? d.led(p[1]) : [[d.led, 1]];
      for (let k = 0; k < 4; k++) { led.push(v[k] ? nummer[v[k][0]] : 0); vikt.push(v[k] ? v[k][1] : 0); }
    });
    // y byter håll från bilden till rummet, och då byter trianglarna också håll.
    for (const [a, b, c] of nat.tri) index.push(...(vand ? [a, b, c] : [a, c, b]).map((i) => start + i));
  };
  for (const d of delar) {
    const n = normaler(d.nat);
    lagg(d, d.nat, n, d.farg, d.glod, 0, false);
    if (d.kant) lagg(d, d.nat, n, BLACK, 2, d.kant, true);
  }
  const geo = new T.BufferGeometry();
  const satt = (namn, lista, antal) => geo.setAttribute(namn, new T.Float32BufferAttribute(lista, antal));
  satt("position", pos, 3);
  satt("normal", norm, 3);
  satt("color", farger, 3);
  satt("glod", glod, 1);
  geo.setAttribute("skinIndex", new T.Uint16BufferAttribute(led, 4));
  satt("skinWeight", vikt, 4);
  geo.setIndex(index);
  return geo;
}

/** Möblernas matta material, där bläck och ögonvitor har samma färg i allt ljus. */
export function byggMaterial(T) {
  const mat = new T.MeshLambertMaterial({ vertexColors: true });
  mat.onBeforeCompile = (program) => {
    program.vertexShader = program.vertexShader
      .replace("#include <common>", "#include <common>\nattribute float glod;\nvarying float vGlod;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvGlod = glod;");
    program.fragmentShader = program.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vGlod;")
      .replace("#include <emissivemap_fragment>", `float lyser = min( vGlod, 1.0 );
        totalEmissiveRadiance += diffuseColor.rgb * lyser;
        diffuseColor.rgb *= 1.0 - lyser;`);
  };
  return mat;
}

function byggSkugga(T) {
  const duk = document.createElement("canvas");
  ritaSken(duk);
  const mat = new T.MeshBasicMaterial({ map: new T.CanvasTexture(duk), color: 0x3b3350, transparent: true, opacity: 0.4, depthWrite: false });
  const skugga = new T.Mesh(new T.PlaneGeometry(74, 46).rotateX(-Math.PI / 2), mat);
  skugga.position.set(0, 0.4, 2);
  return skugga;
}

export function byggFigur(T, { matt, delar }) {
  const grupp = new T.Group(), mat = byggMaterial(T), leder = {}, namn = Object.keys(matt.leder), nummer = {};
  namn.forEach((n, i) => {
    const { i: far, vid } = matt.leder[n], ben = (leder[n] = new T.Bone()), hem = rum(vid);
    nummer[n] = i;
    ben.userData.hem = far ? hem.map((v, k) => v - rum(matt.leder[far].vid)[k]) : hem;
    ben.position.set(...ben.userData.hem);
    if (far) leder[far].add(ben);
  });
  grupp.add(leder.rot);
  grupp.updateMatrixWorld(true);
  const skelett = new T.Skeleton(namn.map((n) => leder[n]));
  const skinn = (lista) => {
    const m = new T.SkinnedMesh(byggGeo(T, lista, nummer), mat);
    m.frustumCulled = false; // ramen följer inte med lederna
    m.bind(skelett, new T.Matrix4());
    grupp.add(m);
    return m;
  };
  const kropp = skinn(delar), skugga = byggSkugga(T), klader = {};
  grupp.add(skugga);

  let nu = null, fran = null, bytt = 0, senast = null;
  function stall(p) {
    const { rot, bal, huvud, ogon, blund, armV, armH, benV, benH, lagV, lagH, svans } = leder;
    rot.position.set(0, p.lyft, p.bak);
    rot.rotation.set(p.lut, 0, p.rull);
    rot.scale.set(p.bred, p.hog, p.bred);
    bal.rotation.set(...p.bal);
    huvud.rotation.set(...p.huvud);
    // Armen är byggd som i bilden (vila). Först ut åt sidan, sedan framåt.
    armV.rotation.set(-p.armV.fram, 0, matt.vila.armV * (Math.PI / 180) - p.armV.ut);
    armH.rotation.set(-p.armH.fram, 0, p.armH.ut - matt.vila.armH * (Math.PI / 180));
    for (const [ben, namn] of [[benV, "benV"], [benH, "benH"]]) ben.position.z = matt.leder[namn].vid[2] + p.benFram;
    benV.rotation.x = p.benV;
    benH.rotation.x = p.benH;
    for (const [lag, vinkel] of [[lagV, p.benV], [lagH, p.benH]]) lag.scale.setScalar(Math.max(0.001, mjuk(0.35, 0.9, Math.abs(vinkel))));
    svans.rotation.set(...p.svans);
    const slutna = p.blund > 0.7;
    ogon.scale.set(1, slutna ? 0.001 : 1 - p.blund, slutna ? 0.001 : 1);
    blund.scale.setScalar(slutna ? 1 : 0.001);
    skugga.visible = p.lut > -0.2;
    skugga.scale.setScalar(1 - Math.min(0.4, p.lyft / 90));
  }

  return {
    grupp, matt,
    kla(id, pa) {
      if (pa && !klader[id]) klader[id] = skinn(KLADER[id](matt).delar);
      if (klader[id]) klader[id].visible = pa;
    },
    /** tid i sekunder. Byts rörelsen glider figuren över i den nya. */
    rita(rorelse, tid) {
      if (rorelse !== nu) { fran = senast; bytt = tid; nu = rorelse; }
      const k = fran ? Math.min(1, (tid - bytt) / OVERGANG) : 1, mal = stallning(rorelse, tid, matt.vila);
      senast = k < 1 ? blanda(fran, mal, k * k * (3 - 2 * k)) : mal;
      stall(senast);
      // På pallen och i sängen ligger skuggan kvar på golvet under möbeln.
      if (rorelse === "sitta" || rorelse === "sova") skugga.visible = false;
    },
    trianglar: () => [kropp, ...Object.values(klader).filter((m) => m.visible)].reduce((s, m) => s + m.geometry.index.count / 3, 0),
    slapp() {
      for (const m of [kropp, ...Object.values(klader), skugga]) m.geometry.dispose();
      skelett.dispose();
      mat.dispose();
      skugga.material.map.dispose();
      skugga.material.dispose();
      grupp.removeFromParent();
    },
  };
}

/** En sak utan leder i samma stil: pallen och sängen. */
export function byggSak(T, delar) {
  const geo = byggGeo(T, delar.map((d) => ({ ...d, led: "rot" })), { rot: 0 });
  return new T.Mesh(geo, byggMaterial(T));
}
