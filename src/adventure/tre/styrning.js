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
  let vandningar = 0; // tryck på pil ner som inte är utförda än
  const framat = () => ({ x: Math.cos(riktning), y: Math.sin(riktning) });
  return {
    get riktning() { return riktning; },
    /**
     * @param {object} [o]
     * @param {boolean} [o.pekar]  dir kommer från fingret, inte från tangenterna
     * @param {number} [o.ner]     nya tryck på pil ner. Räknas av input.js, inte ur dir: ett
     *   kort tryck kan vara släppt före bildrutan, och upp + ner samtidigt tar ut varandra.
     */
    styr(dir, dt, { pekar = false, ner = 0 } = {}) {
      vandningar += ner;
      if (pekar) {
        if (!dir.x && !dir.y) return STILLA;
        riktning = yaw() + Math.atan2(dir.x, -dir.y);
        return framat();
      }
      riktning += dir.x * SVANG_FART * dt + vandningar * Math.PI;
      vandningar = 0;
      if (!dir.y) return STILLA;
      // Framåt är alltid bort från kameran: har figuren nyss vänt sig om väntar den det
      // ögonblick kameran behöver för att komma runt.
      if (dir.y < 0 && Math.cos(riktning - yaw()) <= 0) return STILLA;
      return framat();
    },
  };
}
