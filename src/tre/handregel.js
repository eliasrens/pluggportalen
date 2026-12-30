// ============================================================================
// En sak i taget i handen: handregel.js  (#963, #964, flyttad från äventyret i #973)
// ----------------------------------------------------------------------------
// Bär eleven en sak i handen syns den i gång, och temats verktyg vid en kristall eller
// målet och i svingen. Samma regel i 3D (figur.js) och på äventyrens vanliga karta
// (adventure/hand-tool.js). Ren logik, ingen DOM.
// ============================================================================

/** Så länge är verktyget minst framme (sekunder) efter svingen eller när figuren lämnat räckhåll. */
export const HACKA_KVAR = 0.4;

/** @param {boolean} [framme]  är verktyget framme från början? Ligger kvar bara om något är nästan inom räckhåll. */
export function skapaHandregel(framme = false) {
  let nara = false, nastan = false, kvar = 0;
  return {
    /**
     * nara: en kristall eller målet är inom räckhåll, ta fram verktyget. nastan: inom räckhåll med
     * marginal, låt det vara framme. Då hinner handsaken alltid synas en stund innan den byts igen.
     */
    satNara(n, m = n) { nara = n; nastan = m; },
    /** En bildruta. @returns {boolean} true = verktyget är framme, false = handsaken */
    stega(dt, svingar) {
      kvar = nara || svingar ? HACKA_KVAR : Math.max(0, kvar - dt);
      framme = kvar > 0 || (framme && nastan);
      return framme;
    },
  };
}
