// ============================================================================
// Rummet i 3D (#1019): de två molnen i fönstret. De driver åt höger lika fort som i 2D (src/art-room.js).
//
//   const moln = skapaMoln(T, { lugnt });   moln.mesh läggs i fönstrets grupp. Ett ritanrop
//   moln.satKvall(pa)                       mörkare, och nedanför månen
//   moln.ruta(nu)                           flyttar dem. Med lugnt står de stilla
//   moln.stada()
//
// ruta() säger aldrig till scenen att rita: molnen flyttas i de bilder som ändå ritas, två i sekunden när allt vilar.
// Hörnen kläms vid rutans kant, så att ett moln försvinner in bakom bågen utan klippning på grafikkortet.
// ============================================================================

import { MOLN, molnDelar } from "./recept/rummet.js";
import { byggSak, glodMaterial } from "./rum-bygg.js";

const KANT = 0.605; // rutans halva bredd
const UTE = 1; // så långt från mitten börjar och slutar färden
const KVALL = "#8d93ab";

export function skapaMoln(T, { lugnt = false } = {}) {
  const geo = byggSak(T, molnDelar()), plats = geo.attributes.position, form = plats.array.slice();
  const mesh = new T.Mesh(geo, glodMaterial(T)), per = plats.count / MOLN.length;
  geo.boundingSphere = new T.Sphere(new T.Vector3(), 1); // rutan, var molnen än är
  mesh.name = "moln";
  let kvall = false;

  function stall(nu) {
    MOLN.forEach(({ tid, fas, y }, nr) => {
      const x = (((lugnt ? 0 : nu / tid) + fas) % 1) * 2 * UTE - UTE, hojd = y[kvall ? 1 : 0];
      for (let i = nr * per; i < (nr + 1) * per; i++) {
        plats.setXY(i, Math.max(-KANT, Math.min(KANT, form[i * 3] + x)), form[i * 3 + 1] + hojd);
      }
    });
    plats.needsUpdate = true;
  }
  let senast = 0;
  stall(senast);

  return {
    mesh,
    satKvall(pa) {
      kvall = pa;
      mesh.material.color.set(pa ? KVALL : "#ffffff");
      stall(senast);
    },
    ruta(nu) {
      if (lugnt) return;
      stall(senast = nu);
    },
    stada() {
      geo.dispose();
      mesh.material.dispose();
    },
  };
}
