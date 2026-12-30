// ============================================================================
// Pluggporten – äventyret i 3D: hinder.js  (#957)
// ----------------------------------------------------------------------------
// Man går inte rakt igenom en kristall i 3D. Ren matte i världspixlar, ovanpå
// världens vanliga kollision. Radien är vald så att det alltid finns en fri väg
// förbi i gångarna (test/adventure-tre-varld.test.js går till alla 18 platserna).
// ============================================================================

export const VAGG_MARGINAL = 16; // figuren har bredd: den stannar så här långt från väggen
export const KRISTALL_RADIE = 34;
export const JATTE_RADIE = 46; // mindre än räckvidden (60 px), så målet går att aktivera

/**
 * @param {object} o
 * @param {(x:number,y:number)=>boolean} o.blockedAt  världens kollision (berget)
 * @param {() => {x:number,y:number}} o.pos  var figuren står nu
 * @param {() => Array<{x:number,y:number,r:number}>} o.hinder  det som står i vägen nu
 */
export function skapaHinder({ blockedAt, pos, hinder }) {
  return (x, y) => {
    if (blockedAt(x, y)) return true;
    const p = pos();
    return hinder().some((h) => {
      const d = Math.hypot(x - h.x, y - h.y);
      // Bara steg INÅT stoppas: den som redan står nära kommer alltid därifrån.
      return d < h.r && d < Math.hypot(p.x - h.x, p.y - h.y);
    });
  };
}
