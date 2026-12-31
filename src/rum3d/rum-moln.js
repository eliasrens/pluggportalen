// ============================================================================
// Rummet i 3D (#1019): de två molnen i fönstret. De driver åt höger lika fort som i 2D (src/art-room.js).
//
//   const moln = skapaMoln(T, { lugnt });   moln.mesh läggs i fönstrets grupp. Ett ritanrop
//   moln.satKvall(pa)                       mörkare, och nedanför månen
//   moln.glid(dt)                           dt sekunder framåt. Med lugnt står de stilla
//   moln.stada()
//
// Molnen har en egen klocka som bara går medan rummet ändå ritas i ett svep (rum-scen.js). När rummet vilar står de
// stilla, för två bilder i sekunden hade sett hackigt ut, och de fortsätter sedan där de var.
// Hörnen kläms vid rutans kant, så att ett moln försvinner in bakom bågen utan klippning på grafikkortet.
// ============================================================================

import { MOLN, molnDelar } from "./recept/rummet.js";
import { byggSak, glodMaterial } from "./rum-bygg.js";

const KANT = 0.605; // rutans halva bredd
const UTE = 1; // så långt från mitten börjar och slutar färden
const STEG_MAX = 0.1; // sekunder: efter ett stopp hoppar de inte ikapp
const KVALL = "#8d93ab";

export function skapaMoln(T, { lugnt = false } = {}) {
  const geo = byggSak(T, molnDelar()), plats = geo.attributes.position, form = plats.array.slice();
  const mesh = new T.Mesh(geo, glodMaterial(T)), per = plats.count / MOLN.length;
  geo.boundingSphere = new T.Sphere(new T.Vector3(), 1); // rutan, var molnen än är
  mesh.name = "moln";
  let kvall = false;

  let tid = 0; // ms
  function stall() {
    MOLN.forEach(({ tid: fard, fas, y }, nr) => {
      const x = ((tid / fard + fas) % 1) * 2 * UTE - UTE, hojd = y[kvall ? 1 : 0];
      for (let i = nr * per; i < (nr + 1) * per; i++) {
        plats.setXY(i, Math.max(-KANT, Math.min(KANT, form[i * 3] + x)), form[i * 3 + 1] + hojd);
      }
    });
    plats.needsUpdate = true;
  }
  stall();

  return {
    mesh,
    satKvall(pa) {
      kvall = pa;
      mesh.material.color.set(pa ? KVALL : "#ffffff");
      stall();
    },
    glid(dt) {
      if (lugnt) return;
      tid += Math.min(dt, STEG_MAX) * 1000;
      stall();
    },
    stada() {
      geo.dispose();
      mesh.material.dispose();
    },
  };
}
