// ============================================================================
// Figurerna i 3D (#1036): det som hattarna delar. En hatt ritas för standardhuvudet, och passaHatt (fasten.js) flyttar den.
//
//   hattrecept(bygg, vila, stick)   receptet. vila = höjden där hatten möter hjässan, till figurer med platt huvud
//   insida, fotstreck, bratte, vulst, kupa, krona, bygel   formerna
//
// Huvudet är en kula. En hatt som är smalare än huvudet når därför inte lika långt ner i pannan som i den platta bilden:
// den står på hjässan, med toppen på bildens höjd.
// ============================================================================

import { black, del, ritat } from "./delar.js";
import { passaHatt } from "./fasten.js";
import { kroppYta } from "./bildform.js";
import { antal, ror, rutnat, slinga, svarvad, utat } from "./nat.js";

/** Konturens tjocklek på hattar: bildens streck blir lite smalare, för hattens bild är förminskad. */
export const STRECK = 2.4;

/**
 * Alla hattar utom kepsen, som är så vid att den går utanpå också en egen luva. hatt.luva = så mycket högre de andra står på en sådan.
 * stick = { ut, upp }: så mycket längre ut och upp hatten når i 3D än i bilden. Horn, öron och antenner flyttas lika mycket, så att
 * de sticker ut genom den som där (genom.js).
 */
export const hattrecept = (bygg, vila, stick) => ({ plats: "hatt", stick, delar: ({ hatt }) => passaHatt(bygg(hatt), { ...hatt, kant: hatt.kant - (hatt.luva ?? 0) }, vila) });

/** Hattens undersida: en skiva på höjden y, vänd neråt. Utan den syns hattens insida som svarta fläckar. */
export const insida = (r, y, farg) => ritat("huvud", rutnat(antal(24, 12), 2, (u, v) => {
  const a = u * 2 * Math.PI;
  return [50 + r * v * Math.cos(a), y, r * v * Math.sin(a)];
}), farg);

/** Kullen: varvad ur profilen [[radie, y] …] uppifrån och ner. Svarar med delen och ytan för det som målas på den. */
export function kupa(profil, farg, { nu = 26, kant = STRECK, led = "huvud" } = {}) {
  return { del: del(led, svarvad(profil, 1, nu), farg, { kant }), yta: kroppYta(profil, 1), profil };
}

/** Ett svart streck runt hatten: punkterna vid(a), a = 0 rakt fram. */
const runt = (vid, tjock) => { const n = antal(32, 16); return black("huvud", slinga(Array.from({ length: n + 1 }, (_, i) => vid((i / n) * 2 * Math.PI)), tjock, 6)); };
/** Strecket där en hatt med radien r står på hjässan. Hattens egen kontur ligger inne i huvudet där och syns inte. */
export const fotstreck = (r, tjock = 1.1) => runt((a) => {
  const [x, z] = [r * Math.sin(a), r * Math.cos(a)];
  return [50 + x, 36 - 21 * Math.sqrt(1 - (x / 20.5) ** 2 - (z / 19.5) ** 2), z];
}, tjock);

/**
 * Brättet: en platt skiva med rund kant, hel också under hatten. fram och sida = hur mycket lägre kanten är fram och bak och
 * vid sidorna. Strecket under kanten är en egen ring, för konturen ligger inne i pannan.
 */
export const bratte = (y, r, farg, { tjock = 1.3, fram = 2.2, sida = 0, djup = r, kant = STRECK } = {}) => [
  del("huvud", utat(rutnat(antal(32, 16), antal(10, 6), (u, v) => {
    const a = u * 2 * Math.PI, b = v * Math.PI, k = Math.sin(b) ** 0.6, x = k * Math.cos(a), z = k * Math.sin(a);
    return [50 + r * x, y - tjock * Math.cos(b) + fram * z * z + sida * x * x, djup * z];
  })), farg, { kant }),
  runt((a) => [50 + (r - 0.9) * Math.sin(a), y + tjock + 0.5 + fram * Math.cos(a) ** 2 + sida * Math.sin(a) ** 2, (djup - 0.9) * Math.cos(a)], 1),
];

/** En rund list runt hatten: mitten av listen har radien r och höjden y(a), a = 0 rakt fram. halv = [halva höjden, halva tjockleken] */
export const vulst = (r, y, [hog, tjock], farg, { nu = 32, nv = 8, kant = STRECK, led = "huvud", ...val } = {}) => {
  const hojd = typeof y === "function" ? y : () => y;
  return del(led, utat(rutnat(antal(nu, 16), antal(nv, 5), (u, v) => {
    const a = u * 2 * Math.PI, b = v * 2 * Math.PI, R = r + tjock * Math.cos(b);
    return [50 + R * Math.sin(a), hojd(a) + hog * Math.sin(b), R * Math.cos(a)];
  })), farg, { kant, ...val });
};

/** En kunglig krona: en vägg med lika många uddar runt om. uppe(t) = väggens överkant, t = 0 mitt på en udde och 1 mellan två. */
export function krona(r, nere, uppe, farg, { uddar = 6, tjock = 1.1, ut = 1 } = {}) {
  const per = 8, n = antal(uddar * per);
  const kant = Array.from({ length: n + 1 }, (_, i) => { const w = ((i / n) * uddar) % 1, a = (i / n) * 2 * Math.PI, R = r + ut - tjock / 2; return [50 + R * Math.sin(a), uppe(Math.min(1, 2 * Math.min(w, 1 - w))), R * Math.cos(a)]; });
  // Uddarna är tunna, och en vanlig kontur blir platt i spetsen. Strecket längs kanten gör dem spetsiga från alla håll, och
  // konturen smalnar av till ingenting dit upp.
  const vagg = del("huvud", utat(rutnat(n, 4, (u, _v, _i, j) => {
    const a = u * 2 * Math.PI, w = (u * uddar) % 1, t = Math.min(1, 2 * Math.min(w, 1 - w) + 1e-9), topp = j === 1 || j === 2, R = r + (topp ? ut : 0) - (j === 2 || j === 3 ? tjock : 0);
    return [50 + R * Math.sin(a), topp ? uppe(t) : nere, R * Math.cos(a)];
  })), farg, { kant: STRECK });
  vagg.kanter = vagg.nat.pos.map(([, y]) => (y < nere - 0.01 ? 0 : STRECK));
  return [vagg, black("huvud", slinga(kant, 1.15, 6))];
}

/**
 * En bygel över hjässan, från öra till öra, tätt mot huvudet. r = radien i bilden, vinkel = grader ner åt varje sida.
 * bredd = strecket i bilden. hatt = figurens mått: på ett platt huvud slutar bygeln inne i det, annars sticker ändarna ut i sidan.
 */
export const bygel = (farg, hatt, { r = 21.6, vinkel = hatt.platt ? 45 : 70, bredd = 2.4, kant = 1.6, platt = [1, 1.3] } = {}) =>
  del("huvud", ror(Array.from({ length: 13 }, (_, i) => { const a = ((i / 6 - 1) * vinkel * Math.PI) / 180; return [50 + r * Math.sin(a), 36 - r * Math.cos(a), 0]; }), bredd, { nu: 8, nv: 18, platt }), farg, { kant });

/** Samma sak på framsidan och baksidan av en hatt. f(sida) = lista av delar. */
export const framOchBak = (f) => [1, -1].flatMap(f);
