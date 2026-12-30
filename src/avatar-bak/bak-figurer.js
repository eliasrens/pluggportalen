// ============================================================================
// Pluggporten – HANDRITADE BAKSIDOR: figurerna (#956, epic #953, uppdraget §7.3)
// ----------------------------------------------------------------------------
// Tre förebilder – räven, tigern och roboten. Övriga figurer får den
// automatiska baksidan (bak-auto.js) tills de ritas här (etapp 2, §7.4).
//
// Rita så här: stilguiden och ankargriddet i art-style.js, viewBox "0 0 100 120",
// SOM DET SER UT BAKIFRÅN – figurens högra hand (den lyfta) är alltså till
// VÄNSTER, vid (21,77). Kropp och huvud har samma mått som framsidan, annars
// sitter kläderna fel och figuren hoppar när den vänder sig om. Svansen ritas
// sist: den är närmast den som tittar. Samma färger som framsidan.
// ============================================================================

import { O, LINE, THIN, limb, feet, head, pointyEar, roundEar } from "../art-style.js";

/**
 * Standardkroppen bakifrån: måtten ur stdBody (art-style.js) spegelvända, ingen
 * mage. `monster` (ränder, fläckar) ritas på ryggen men under armarna.
 */
function rygg(farg, monster = "") {
  return (
    feet(farg) +
    `<path d="M35 62 C29 82 29 104 50 104 C71 104 71 82 65 62 Q50 55 35 62 Z" fill="${farg}" ${LINE}/>` +
    monster +
    limb("M37 66 Q25 68 22 75", farg) +
    `<circle cx="21" cy="77" r="5.3" fill="${farg}" ${THIN}/>` +
    limb("M63 66 Q71 72 72 80", farg) +
    `<circle cx="72" cy="81" r="5.3" fill="${farg}" ${THIN}/>`
  );
}

function ravBak() {
  const fur = "#F49E4C", mork = "#8A6242", skugga = "#E08A3C";
  // Mörk örontipp – rävens öron är mörka på baksidan.
  const tipp = (dir) => {
    const x = 50 + dir * 14;
    return `<path d="M ${x + dir * 0.5} 10.5 L ${x + dir * 4} 3 L ${x + dir * 7.5} 10.5 Q ${x + dir * 4} 13.5 ${x + dir * 0.5} 10.5 Z" fill="${mork}" ${THIN}/>`;
  };
  return (
    rygg(fur) +
    pointyEar(-1, fur, fur) + pointyEar(1, fur, fur) + tipp(-1) + tipp(1) +
    head(fur) +
    // päls i nacken
    `<path d="M40 50 L43.5 54 L47 50.5 L50 55 L53 50.5 L56.5 54 L60 50" fill="none" stroke="${skugga}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>` +
    // stor yvig svans med vit tipp
    `<path d="M56 88 C48 84 41 91 33 92 C23 93 16 88 13 79 C4 87 3 101 14 107.5 C29 115.5 52 110 58 98 Q60 92 56 88 Z" fill="${fur}" ${LINE}/>` +
    `<path d="M13 79 C4 87 3 98 9 104 Q11 98.5 15 100 Q16 94.5 21 95 Q19.5 90.5 21.5 89.6 C17 87.4 14.4 83.6 13 79 Z" fill="#fff" ${LINE}/>` +
    `<path d="M30 101 Q39 102 46 97" fill="none" stroke="${skugga}" stroke-width="2.6" stroke-linecap="round"/>`
  );
}

function tigerBak() {
  const fur = "#F08A3C", rand = "#46405C";
  const strimma = (d) => `<path d="${d}" fill="${rand}" stroke="none"/>`;
  // Ett öra: mörkt på baksidan med en ljus fläck, som hos riktiga tigrar.
  const flack = (dir) => `<circle cx="${50 + dir * 15}" cy="15.5" r="2" fill="#fff"/>`;
  return (
    // ryggens ränder: från sidorna in mot ryggraden
    rygg(fur,
      strimma("M34 67.5 Q41 66.5 47 71.5 Q40 73 33 72 Z") + strimma("M66 67.5 Q59 66.5 53 71.5 Q60 73 67 72 Z") +
      strimma("M32.4 77.5 Q40 76.5 47 81.5 Q39 83 32 82 Z") + strimma("M67.6 77.5 Q60 76.5 53 81.5 Q61 83 68 82 Z") +
      strimma("M32.4 87.5 Q40 86.5 47 91.5 Q39 93 33 92 Z") + strimma("M67.6 87.5 Q60 86.5 53 91.5 Q61 93 67 92 Z")) +
    roundEar(-1, fur, rand, 8) + roundEar(1, fur, rand, 8) + flack(-1) + flack(1) +
    head(fur) +
    // huvudets ränder: hjässan som på framsidan, sedan nacken och sidorna
    strimma("M44 15.5 L47 25 L49 16 L50 28 L51 16 L53 25 L56 15.5 Q50 13.4 44 15.5 Z") +
    strimma("M29 29 Q37 28.5 43 33 Q36 34.5 28.8 33.5 Z") + strimma("M71 29 Q63 28.5 57 33 Q64 34.5 71.2 33.5 Z") +
    strimma("M29 39 Q38 38.5 45 43 Q38 44.8 30.4 43.4 Z") + strimma("M71 39 Q62 38.5 55 43 Q62 44.8 69.6 43.4 Z") +
    strimma("M34 48.5 Q42 48 48 52 Q42 53.6 37.4 52.6 Z") + strimma("M66 48.5 Q58 48 52 52 Q58 53.6 62.6 52.6 Z") +
    // lång randig svans med mörk tipp
    limb("M52 95 Q36 107 21 103 Q9 98 13 87", fur, 7.5) +
    `<path d="M41 98.5 L43.6 104.4 M31.5 101 L32 107.6 M21.5 99.8 L19 105.8" fill="none" stroke="${rand}" stroke-width="3.6" stroke-linecap="round"/>` +
    `<path d="M12.4 92 L13 87" fill="none" stroke="${rand}" stroke-width="7.5" stroke-linecap="round"/>`
  );
}

function robotBak() {
  const metal = "#A9C2DE", dark = "#7E97B8", accent = "#F2A93B";
  const skruv = (x, y) => `<circle cx="${x}" cy="${y}" r="1.5" fill="${dark}" stroke="none"/>`;
  return (
    // antenn och larvfötter som på framsidan
    `<line x1="50" y1="14" x2="50" y2="6" ${LINE}/>` +
    `<circle cx="50" cy="4.5" r="3.5" fill="#EF6F6C" ${THIN}/>` +
    `<rect x="31" y="103" width="16" height="9" rx="4.5" fill="${dark}" ${LINE}/>` +
    `<rect x="53" y="103" width="16" height="9" rx="4.5" fill="${dark}" ${LINE}/>` +
    `<rect x="33" y="60" width="34" height="44" rx="10" fill="${metal}" ${LINE}/>` +
    // batterilucka med blixt
    `<rect x="40" y="68" width="20" height="24" rx="4" fill="${dark}" ${THIN}/>` +
    `<path d="M52.5 71 L44.5 81 L49.5 81 L47 89 L55.5 78.5 L50.5 78.5 Z" fill="${accent}" ${THIN}/>` +
    `<path d="M44 98 L56 98" fill="none" stroke="${dark}" stroke-width="2.6" stroke-linecap="round"/>` +
    // armar: den lyfta till vänster
    limb("M35 66 Q24 68 22 75", metal, 7) +
    `<circle cx="21" cy="77" r="5" fill="${dark}" ${THIN}/>` +
    limb("M65 66 Q72 72 72 80", metal, 7) +
    `<circle cx="72" cy="81" r="5" fill="${dark}" ${THIN}/>` +
    // huvud med skruvöron, ventilationsgaller och skruvar i hörnen
    `<rect x="24" y="30" width="5" height="12" rx="2.5" fill="${dark}" ${THIN}/>` +
    `<rect x="71" y="30" width="5" height="12" rx="2.5" fill="${dark}" ${THIN}/>` +
    `<rect x="27" y="15" width="46" height="42" rx="13" fill="${metal}" ${LINE}/>` +
    `<path d="M40 30 L60 30 M40 36 L60 36 M40 42 L60 42" fill="none" stroke="${O}" stroke-width="2.6" stroke-linecap="round"/>` +
    skruv(36, 23) + skruv(64, 23) + skruv(36, 49.5) + skruv(64, 49.5)
  );
}

/** avatar-id → handritad baksida (SVG-innehåll utan <svg>). */
export const BAK_FIGURER = {
  fox: ravBak(),
  tiger: tigerBak(),
  robot: robotBak(),
};

/**
 * Bakhuvudets färg i den automatiska baksidan, för figurer vars huvud inte har
 * kroppens färg. (Utan rad: kroppens färg – det ger vampyren hår i nacken,
 * tomtenissen luva och fåret ull i stället för ett tomt ansikte.)
 */
export const BAK_HUVUD = {
  "hw-av-pumpgubbe": "#F49E4C", // pumpan på en grön kropp
};
