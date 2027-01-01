// ============================================================================
// Rummet i 3D (#1010): byggdelarna och färgerna till recepten. Ren data, inget three här.
//
// Ett recept i en gruppfil (vardagsrum.js, kok.js …) ser ut så här, med mått i meter:
//
//   soffa: {
//     yta: [2.5, 1],      bredd och djup på golvet, i steg om 0,5. Väggsak: [bredd, 0]
//     hojd: 1.1,
//     sort: "matta" | "vagg" | "smasak"   utelämnad = står på golvet
//     bord: 0.8,          småsaker får stå på den, på den höjden
//     rundSkiva: true,    skivan är rund eller oval: ingen småsak får ställas i ytans hörn, där det är luft
//     lyser: 1.55,        en lampa: så högt upp sitter ljuset
//     sitt: [0.62, 0.1],  går att sitta på: höjden, och hur långt fram från mitten. Fötterna ska nå ut över sitsens kant: 0,36 meter
//                         Ett tredje tal: så långt fram sitter den som har mantel, så att manteln hänger utanpå ett smalt ryggstöd
//     sov: {              en säng: går att sova i, och har då inget `sitt`
//       hojd: 0.72,         figurens rygg, lite över madrassen så att huvudet vilar på kudden
//       huvud: -0.8,        kuddens mitt längs sängen, från mitten. Huvudet ligger åt −z
//       fran: -1.08, till: 1.08   gaveln och fotändan: där emellan ska figuren och täcket få plats
//       bredd: 1.38, tacke: [färg, vikens färg],   täcket som läggs över figuren
//       langs: "x",         huvudet åt −x i stället (hängmattan)
//       stang: [0.585, 0.82],   något vid fötterna som täcket läggs över: var längs sängen, och hur högt
//     },
//     delar: [ lada(…), cyl(…), kula(…), ...ben(…) ],
//   }
//
// Saknas `delar` saknar saken recept och visas som en platt bild av 2D-konsten (rum-bild.js).
// Fyll då i delar, och sitt, sov och lyser enligt docs/rum-3d/INVENTERING-SAKER.md. Måtten får ändras.
//
// En sak på golvet står på y = 0 med framsidan mot +z. En väggsak har mitten i origo och
// baksidan mot väggen på z = 0.
//
// Varje del: mått, färg "#rrggbb", mittpunkt [x, y, z] och val:
//   runda   lådans hörn (0,06; 0 = raka)       sidor   cylinderns antal sidor (18)
//   vrid    [x, y, z] i radianer               skala   [x, y, z]
//   kant    konturens tjocklek (0,028; 0 = ingen, för tunna detaljer ovanpå en annan del)
//   glod    delen lyser själv: skärm, lampskärm
//
// Alla delar slås ihop till ett enda ritanrop, med konturen (rum-bygg.js).
// ============================================================================

export const INK = "#3b3350"; // konturen, samma som art-style.js
export const TRA = "#b0805a";
export const TRAM = "#8f6242"; // mörkt trä
export const TRAL = "#d3a678"; // ljust trä
export const GRON = "#58c6a9";
export const GRONM = "#3fae92";
export const GRONL = "#c9f0e2";
export const GUL = "#f7c948";
export const ROSA = "#f890b7";
export const BLA = "#7fc7e8";
export const KRAM = "#fff4dd";
export const ROD = "#ef6f6c";
export const LILA = "#b79be0";
export const GRA = "#8a8296";

/** Låda med rundade hörn. matt = [bredd, höjd, djup] */
export const lada = (matt, farg, pos, val = {}) => ({ form: "lada", matt, farg, pos, ...val });

/** Cylinder eller kon. matt = [radie upptill, radie nertill, höjd] */
export const cyl = (matt, farg, pos, val = {}) => ({ form: "cyl", matt, farg, pos, ...val });

/** Kula. Med `skala` blir den ett ägg eller en rund platta. */
export const kula = (radie, farg, pos, val = {}) => ({ form: "kula", matt: [radie], farg, pos, ...val });

/** Fyra ben, x och z från mitten. */
export const ben = (x, z, hojd, farg, radie = 0.05) =>
  [[-x, -z], [-x, z], [x, -z], [x, z]].map(([px, pz]) => cyl([radie, radie * 0.75, hojd], farg, [px, hojd / 2, pz], { sidor: 8 }));
