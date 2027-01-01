// ============================================================================
// Rummet i 3D (#1009): alla tal och fasta namn på ett ställe. Ren, inga importer.
// Måtten är skissens (docs/rum-3d/skiss.html): origo mitt på golvet, x åt höger,
// z mot betraktaren, y uppåt. En enhet = en meter.
// ============================================================================

/** Formen på `tre`. Höj bara när gammal kod inte längre får skriva (rum-andra.js vägrar då). */
export const TRE_VERSION = 1;

// Ett litet rum har samma djup och halva bredden. Storleken kommer alltid från getRoomSize.
export const RUM_MATT = { normal: { b: 8, d: 6, h: 3 }, litet: { b: 4, d: 6, h: 3 } };

/** Dörren sitter på vänster vägg, som i skissen. */
export const DORR = { vagg: 1, u: -2, y: 1 };
/** Dörren till nästa rum sitter mitt emot, på höger vägg. */
export const DORR_NASTA = { vagg: 3, u: 2, y: 1 };

/** Figuren i rummet: meter i sekunden, och luften till möbler och väggar. En ruta bred räcker för att komma igenom. */
export const GANG = { fart: 2.5, luft: 0.1, vagg: 0.2 };
/** Hoppet: meter, och sekunder med sats och landning för figuren i 3D. Den platta har sin egen tid (tre/figur.js). */
export const HOPP = { hojd: 0.55, tid: 0.7 };
/** Tonen på elevens figur på kvällen, samma som på de platta bilderna i rum-ljus.js. */
export const BILD_KVALL = 0xa9a4d2;
/** Så långt bort når eleven det som går att använda. */
export const RACKVIDD = 0.65;

/** Rutnätet på golvet, och steget längs och uppför väggarna. */
export const RUTA = 0.5;
export const VAGG_STEG = 0.25;
/** Så långt från möbelns mitt en småsak på den kan stå (största möbeln är 2,5 bred). */
export const PA_MAX = 1.5;

export const MAX_SAKER = 60;
/** Djur framme per rum. Bråkdraken och ägg räknas som djur. */
export const MAX_DJUR = 5;
export const ANGRA_STEG = 40;
export const MAX_TANDA_LAMPOR = 3;

/** Så länge efter den senaste ändringen sparas rummet. */
export const SPARA_MS = 800;

/** Golven (de första är standard), id:t sparas i `tre.golv`. */
export const GOLV = [
  { id: "tragolv", namn: "Trägolv" },
  { id: "ljust-tra", namn: "Ljust trä" },
  { id: "rutigt", namn: "Rutigt" },
  { id: "mjuk-matta", namn: "Mjuk matta" },
];

/** Bråkdrakens nyckel i `tre.djur` (en elev har högst en). */
export const DRAKE_NYCKEL = "brakdraken";

// Rumstid (del D). Gäller bara när läraren har slagit på det.
export const RUMSTID = { startMin: 5, sekPerMynt: 10, maxMin: 20, snabbSekPerSvar: 10, snabbMaxMin: 5 };
