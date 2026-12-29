// ============================================================================
// Pluggporten – äventyret i 3D: styrning.js  (#958)
// ----------------------------------------------------------------------------
// Översätter input.dir() till en riktning i VÄRLDEN (uppdragets §5). Ren matte.
//   upp    = gå framåt, bort från kameran
//   vänster/höger = sväng
//   ner    = vänd om EN gång per tryck och gå åt andra hållet så länge den hålls
//   finger = gå mot fingret, räknat från kamerans håll
// ============================================================================

export const SVANG_FART = 2.4; // rad/s

const STILLA = { x: 0, y: 0 };

/**
 * @param {object} o
 * @param {() => number} o.yaw  hållet kameran tittar åt (kamera.js)
 * @param {number} [o.riktning]  figurens riktning från start
 */
export function skapaStyrning({ yaw, riktning = 0 }) {
  let nere = false; // pil ner hölls redan förra gången
  const framat = () => ({ x: Math.cos(riktning), y: Math.sin(riktning) });
  return {
    get riktning() { return riktning; },
    /** @param {boolean} pekar  dir kommer från fingret, inte från tangenterna */
    styr(dir, dt, pekar = false) {
      if (pekar) {
        nere = false;
        if (!dir.x && !dir.y) return STILLA;
        riktning = yaw() + Math.atan2(dir.x, -dir.y);
        return framat();
      }
      riktning += dir.x * SVANG_FART * dt;
      const ner = dir.y > 0;
      if (ner && !nere) riktning += Math.PI;
      nere = ner;
      if (!dir.y) return STILLA;
      // Framåt är alltid bort från kameran: har figuren nyss vänt sig om väntar den det
      // ögonblick kameran behöver för att komma runt.
      if (!ner && Math.cos(riktning - yaw()) <= 0) return STILLA;
      return framat();
    },
  };
}
