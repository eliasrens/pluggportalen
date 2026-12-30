// ============================================================================
// Havshoppet (#967): blockens rörelse som ren funktion av tid, biom och varv.
// Ingen DOM, ingen three; testas i Node (test/hopp-rorelse.test.js).
//
//   blockLagen(tid, { biom, varv, antal?, stilla? }) → [{ x, y, dx }] från vänster
//     tid    sekunder sedan blocken lade sig till rätta
//     biom   0-baserat (biomNr), varv 1, 2 …, antal block 2–4
//     stilla true vid prefers-reduced-motion → ingen rörelse alls
//     x      blockets mitt, raden är centrerad kring 0
//     y      gungningen kring vattenytan
//     dx     bara glidet, för en scen som lägger blocken två och två
//
// Måtten är världens enheter. Varje block glider högst GLID från sin plats och
// luckan mellan två platser är större än två fulla glid: därför kan blocken
// aldrig krocka, byta plats eller lämna raden (±radHalvbredd), oavsett tid och fart.
// Varven höjer bara farten, aldrig utslaget, och farten har ett tak.
// ============================================================================

export const BLOCK_BREDD = 2;
export const BLOCK_AVSTAND = 2.8; // mitt till mitt
export const GUNG = 0.08;
/** Glidets utslag per biom: Ishavet står still i sidled, sedan lite och lite mer. */
export const GLID = Object.freeze([0, 0.18, 0.32]);
export const FART_TAK = 1.6;

const FART_PER_VARV = 0.15;
const GUNG_TAKT = 1.4; // radianer per sekund på varv 1
const GLID_TAKT = 0.8;
const FASSTEG = 1.7;   // blocken rör sig inte i takt

/** Fartökningen: 1 på varv 1, lite mer för varje varv upp till taket. */
export const fart = (varv) => Math.min(FART_TAK, 1 + FART_PER_VARV * (Math.max(1, varv) - 1));

/** Halva bredden som raden någonsin tar – det kameran måste få med. */
export const radHalvbredd = (antal = 4) => ((antal - 1) * BLOCK_AVSTAND + BLOCK_BREDD) / 2 + Math.max(...GLID);

export function blockLagen(tid, { biom, varv, antal = 4, stilla = false }) {
  const t = stilla ? 0 : tid * fart(varv);
  const glid = stilla ? 0 : GLID[Math.min(biom, GLID.length - 1)];
  const gung = stilla ? 0 : GUNG;
  return Array.from({ length: antal }, (_, i) => {
    const dx = glid * Math.sin(t * GLID_TAKT + i * FASSTEG);
    return {
      x: (i - (antal - 1) / 2) * BLOCK_AVSTAND + dx,
      y: gung * Math.sin(t * GUNG_TAKT + i * FASSTEG),
      dx,
    };
  });
}
