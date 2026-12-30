// ============================================================================
// Rummet i 3D (#1010): ljuset. Dag och kväll, och högst tre lampor som lyser på riktigt.
// Solen kastar skugga. Skuggan räknas om bara när scenen säger till (shadowMap.needsUpdate).
// ============================================================================

import { MAX_TANDA_LAMPOR } from "./rum-tal.js";

// Talen är valda så att färgerna blir som i skissen, som räknade ljuset på ett äldre sätt.
const DAG = { himmel: 0xffffff, golv: 0xddcbb5, styrka: 2.36, solen: 2.83, bakgrund: 0xbfe3f3, bild: 0xffffff };
const KVALL = { himmel: 0x8d98e8, golv: 0xc9b6c8, styrka: 0.74, solen: 0.3, bakgrund: 0x2c2b55, bild: 0xa9a4d2 };
const LAMPA = { farg: 0xffc46b, styrka: 3.8, rackvidd: 9, avtar: 1 };
const SKUGGA = 6.2; // meter från mitten: hela rummet

export function byggLjus(T) {
  const himmel = new T.HemisphereLight();
  const sol = new T.DirectionalLight(0xfff0d2);
  sol.position.set(3.5, 9, 5);
  sol.shadow.mapSize.set(1024, 1024);
  Object.assign(sol.shadow.camera, { left: -SKUGGA, right: SKUGGA, top: SKUGGA, bottom: -SKUGGA, near: 1, far: 20 });
  sol.shadow.bias = -0.002;
  sol.shadow.normalBias = 0.02;
  const lampor = Array.from({ length: MAX_TANDA_LAMPOR }, () => new T.PointLight(LAMPA.farg, 0, LAMPA.rackvidd, LAMPA.avtar));

  return {
    delar: [himmel, sol, ...lampor],
    sol,
    lampor,
    /** @returns {{bakgrund:number, bild:number}} färgen bakom rummet, och tonen på platta bilder */
    satKvall(kvall) {
      const l = kvall ? KVALL : DAG;
      himmel.color.setHex(l.himmel);
      himmel.groundColor.setHex(l.golv);
      himmel.intensity = l.styrka;
      sol.intensity = l.solen;
      // Alla tre finns med hela kvällen, släckta eller tända: ett nytt antal lampor får grafikkortet att stanna upp.
      for (const lampa of lampor) lampa.visible = kvall;
      return l;
    },
    /** platser = de tända lamporna i rummet, de första får lysa. */
    satLampor(platser) {
      lampor.forEach((lampa, i) => {
        const p = platser[i];
        lampa.intensity = p ? LAMPA.styrka : 0;
        if (p) lampa.position.set(p.x, p.y, p.z);
      });
    },
    slapp() {
      sol.dispose(); // också skuggans yta
      for (const lampa of lampor) lampa.dispose();
    },
  };
}
