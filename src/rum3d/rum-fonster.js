// ============================================================================
// Rummet i 3D (#1016): fönstrets utsikt. Dag eller kväll, årstiden och julens ljusslinga, som i 2D.
//
//   const fonster = skapaFonster(T, { fast, lugnt, paAndrad });   fast = { grupp, kropp } i scenen
//   fonster.satKvall(pa)
//   fonster.ruta(nu)      före varje bildruta: lamporna blinkar. Med lugnt lyser alla stilla
//   fonster.glid(dt)      bara i bilder som ritas i ett svep: molnen driver
//   fonster.stada()
//
// Läget står på <html> (data-sasong, data-jul), dit season-world.js skriver det: direkt ur minnet och igen när
// servern har svarat. Därför lyssnar vi, och fönstret blir rätt också när svaret kommer efter att rummet öppnats.
// Bara fönstrets form byts, aldrig materialet: det är scenens, och är ett annat när fönstret är valt.
// Molnen (rum-moln.js) är ett eget ritanrop. Julen kostar ett till: lamporna som blinkar.
// ============================================================================

import { BLINKAR, fonsterDelar, harUtsikt } from "./recept/fonster-sasong.js";
import { byggSak, glodMaterial } from "./rum-bygg.js";
import { skapaMoln } from "./rum-moln.js";

const FAS_MS = 1600; // som i 2D (.julv-blink)
const STYRKA = [1, 0.35, 0.75];

/** Vad <html> säger just nu. En okänd årstid är som ingen. */
export function lasSasong(rot = document.documentElement) {
  const { sasong, jul } = rot?.dataset ?? {};
  return { sasong: harUtsikt(sasong) ? sasong : "", jul: !!jul };
}

export function skapaFonster(T, { fast: { grupp, kropp }, lugnt = false, paAndrad }) {
  const former = new Map(); // läge → geometri
  const moln = skapaMoln(T, { lugnt });
  grupp.add(moln.mesh);
  let kvall = false, lage = lasSasong(), blink = null, fas = 0;

  function visa() {
    const { sasong, jul } = lage, nyckel = [sasong, kvall, jul].join();
    if (!former.has(nyckel)) former.set(nyckel, byggSak(T, fonsterDelar({ sasong, kvall, jul })));
    kropp.geometry = former.get(nyckel);
    if (jul && !blink) {
      blink = new T.Mesh(byggSak(T, BLINKAR), glodMaterial(T));
      blink.material.color.setScalar(STYRKA[fas]);
      grupp.add(blink);
    }
    if (blink) blink.visible = jul;
  }

  const rot = document.documentElement;
  const vakt = rot && globalThis.MutationObserver ? new MutationObserver(() => {
    const nytt = lasSasong();
    if (nytt.sasong === lage.sasong && nytt.jul === lage.jul) return;
    lage = nytt;
    visa();
    paAndrad();
  }) : null;
  vakt?.observe(rot, { attributes: true, attributeFilter: ["data-sasong", "data-jul"] });

  return {
    satKvall(pa) {
      kvall = pa;
      moln.satKvall(pa);
      visa();
    },
    ruta(nu) {
      const ny = lugnt || !blink?.visible || !grupp.visible ? fas : Math.floor(nu / FAS_MS) % STYRKA.length;
      if (ny === fas) return;
      fas = ny;
      blink.material.color.setScalar(STYRKA[fas]);
      paAndrad();
    },
    glid(dt) { if (grupp.visible) moln.glid(dt); },
    stada() {
      vakt?.disconnect();
      moln.stada();
      for (const geo of former.values()) geo.dispose();
      blink?.geometry.dispose();
      blink?.material.dispose();
    },
  };
}
