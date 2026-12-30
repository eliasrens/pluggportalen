// ============================================================================
// Pluggporten – äventyret i 3D: styrning.js  (#958)
// ----------------------------------------------------------------------------
// Översätter input.dir() till en riktning i VÄRLDEN (uppdragets §5). Ren matte.
//   upp    = gå framåt, bort från kameran
//   vänster/höger = sväng
//   ner    = backa rakt mot kameran, lite långsammare, utan att vända sig (#960)
//   finger = gå mot fingret, räknat från kamerans håll
// ============================================================================

export const SVANG_FART = 2.4; // rad/s
export const BACK_FART = 0.65; // andel av farten framåt

const STILLA = { x: 0, y: 0 };

/**
 * @param {object} o
 * @param {() => number} o.yaw  hållet kameran tittar åt (kamera.js)
 * @param {number} [o.riktning]  figurens riktning från start
 */
export function skapaStyrning({ yaw, riktning = 0 }) {
  const framat = () => ({ x: Math.cos(riktning), y: Math.sin(riktning) });
  return {
    get riktning() { return riktning; },
    /**
     * @param {object} [o]
     * @param {boolean} [o.pekar]  dir kommer från fingret, inte från tangenterna
     * @returns {{x:number, y:number, fart?:number, backar?:boolean}}  hållet figuren går åt.
     *   När den backar är det motsatt `riktning`, och fart = andelen av den vanliga farten.
     */
    styr(dir, dt, { pekar = false } = {}) {
      if (pekar) {
        if (!dir.x && !dir.y) return STILLA;
        riktning = yaw() + Math.atan2(dir.x, -dir.y);
        return framat();
      }
      riktning += dir.x * SVANG_FART * dt;
      if (!dir.y) return STILLA; // även upp och ner samtidigt
      // Framåt är alltid bort från kameran och bakåt alltid mot den: har fingret nyss vänt
      // figuren mot kameran väntar den det ögonblick kameran behöver för att komma runt.
      if (Math.cos(riktning - yaw()) <= 0) return STILLA;
      const f = framat();
      return dir.y < 0 ? f : { x: -f.x, y: -f.y, fart: BACK_FART, backar: true };
    },
  };
}
