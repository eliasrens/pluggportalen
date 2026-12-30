// ============================================================================
// Bilderna till figur.js: figur-bild.js  (#958, utbruten ur Gruvan i #966)
// ----------------------------------------------------------------------------
// Ritar bilderna som figur.js visar: elevens avatar med kläder framifrån och
// bakifrån, och spelets verktyg om det har något (pickhackan). Bär eleven en sak i handen ritas figuren
// både med och utan den (#963). Görs en gång innan spelet startar.
//
// Måttet skickas med som `bredd`, och luften och verktyget följer med i samma skala. 3D-spelen
// använder FIGUR_BREDD (#978): på en stor skärm är figuren över 300 bildpunkter bred.
// ============================================================================

import { avatarKonstKlar, DEFAULT_AVATAR } from "../avatars.js";
import { loadCollectionArt } from "../art-items.js";
import { getItem } from "../shop-items.js";
import { BILD_BREDD, BILD_HOJD, laddaBild, platshallare, ritaAvatar, ritaMarkup } from "./avatar-bild.js";

export const FIGUR_BREDD = 512; // 3D-spelens mått. Dubbla standardmåttet: räcker till ungefär 400 bildpunkter
export const LUFT = 24; // px runt figuren vid BILD_BREDD: hattar sticker upp ovanför dess ruta
const VERKTYG_PX = 192; // också vid BILD_BREDD
const LADDA_DEL = 2 / 3; // så stor del av tidsgränsen får filerna, resten är till för att rita

function nyDuk(bredd, hojd) {
  const c = document.createElement("canvas");
  c.width = bredd;
  c.height = hojd;
  return c;
}

/** Verktygets SVG som egen bild, med 10 % luft runt om: hackans spets når ut till kanten. */
export function verktygSvg(svg, px = VERKTYG_PX) {
  return svg
    .replace('viewBox="0 0 100 100"', 'viewBox="-10 -10 120 120"')
    .replace("<svg ", `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" `);
}

async function ritaVerktyg(svg, px) {
  const duk = nyDuk(px, px);
  duk.getContext("2d").drawImage(await laddaBild(verktygSvg(svg, px)), 0, 0, px, px);
  return duk;
}

/**
 * Som Promise.all, men väntar högst `ms`. Det som inte är klart då, eller har gått fel, blir null.
 * Det som blir klart senare ändrar inget i svaret.
 */
function hogst(ms, loften) {
  const svar = loften.map(() => null);
  const alla = Promise.all(loften.map((l, i) => Promise.resolve(l).then(
    (v) => { svar[i] = v; },
    (err) => console.warn("Figuren: en del kunde inte laddas", err),
  )));
  let klocka;
  const grans = new Promise((los) => { klocka = setTimeout(los, ms); });
  return Promise.race([alla, grans]).then(() => { clearTimeout(klocka); return [...svar]; });
}

/** Fram och bak ihop. Saknas den ena sidan används den andra till båda, saknas båda blir det null. */
function ihop(fram, bak) {
  if (!fram && !bak) return null;
  const [f, b] = [fram || bak, bak || fram];
  return { fram: f.duk, bak: b.duk, klader: f.klader && b.klader };
}

/** Ingen sida hann ritas: en ljus silhuett, så att spelet ändå går att starta. */
function silhuett(duk) {
  platshallare(duk.getContext("2d"), duk.width, duk.height);
  return { fram: duk, bak: duk };
}

/**
 * @param {object} o
 * @param {string} [o.avatarId]
 * @param {string[]} [o.avatarItems]  burna klädsaker
 * @param {number} [o.bredd]          figurens bredd i bilden, px. Luften kommer utanpå
 * @param {string|null} [o.verktyg]   SVG för verktyget i handen (resolveHandTool)
 * @param {number|null} [o.gransMs]   längsta väntan sammanlagt. Då löses löftet alltid, med den bästa figur
 *   som går att rita av det som hunnit laddas, och fram och bak kan vara samma canvas. null = ingen gräns
 * @param {Function} [o.laddaBak]     de tre laddningarna, utbytbara i testerna
 * @param {Function} [o.figurkonst]
 * @param {Function} [o.samlingskonst]
 * @returns {Promise<{fram:HTMLCanvasElement, bak:HTMLCanvasElement, verktyg:HTMLCanvasElement|null,
 *   handsak:{fram:HTMLCanvasElement, bak:HTMLCanvasElement}|null}>}  handsak = samma figur med saken i
 *   handen. Då är fram och bak utan den, så att verktyget får plats. null = ingen sak, eller inget verktyg.
 */
export async function laddaFigurBilder({
  avatarId = DEFAULT_AVATAR, avatarItems = [], bredd = BILD_BREDD, verktyg = null, gransMs = null,
  laddaBak = () => import("../avatar-bak/avatar-bak.js"), figurkonst = avatarKonstKlar, samlingskonst = loadCollectionArt,
} = {}) {
  const start = performance.now();
  const skala = bredd / BILD_BREDD, luft = Math.round(LUFT * skala);
  const nySida = () => nyDuk(bredd + 2 * luft, Math.round(BILD_HOJD * skala) + 2 * luft);
  const vanta = (del, loften) =>
    gransMs === null ? Promise.all(loften) : hogst(Math.max(0, start + gransMs * del - performance.now()), loften);

  // Utan konsten blir säsongsfigurer en grå siluett och säsongsplagg saknas.
  const [bak] = await vanta(LADDA_DEL, [laddaBak(), figurkonst(), samlingskonst()]);
  // Varje sida har en egen canvas som bara lämnas ut färdigritad: den som blir klar för sent syns aldrig.
  const sida = async (rita) => {
    const duk = nySida();
    return { duk, klader: (await rita(duk)) === "klader" };
  };
  // Hela figuren ritas om i stället för att saken får ett eget lager: bakifrån ligger manteln över den.
  const ritaSidor = (plagg) => [
    sida((duk) => ritaAvatar(duk, { avatarId, avatarItems: plagg, luft })),
    bak && sida((duk) => ritaMarkup(duk, bak.avatarBakMarkup(avatarId, plagg), bak.avatarBakSvg(avatarId), luft)),
  ];
  const tomHand = verktyg ? avatarItems.filter((id) => getItem(id)?.slot !== "hand") : avatarItems;
  const [verktygDuk, fram, bakat, medFram, medBak] = await vanta(1, [
    verktyg ? ritaVerktyg(verktyg, Math.round(VERKTYG_PX * skala)) : null,
    ...ritaSidor(tomHand),
    ...(tomHand.length < avatarItems.length ? ritaSidor(avatarItems) : []),
  ]);
  const sidor = ihop(fram, bakat), med = ihop(medFram, medBak);
  // Hann verktyget eller den tomma handen inte ritas syns elevens sak hela tiden, som utan verktyg.
  if (med && (!verktygDuk || !sidor)) return { fram: med.fram, bak: med.bak, verktyg: null, handsak: null };
  // Kan webbläsaren inte rita kläder syns ingen sak i handen: då är verktyget framme hela tiden.
  const handsak = med && med.klader ? { fram: med.fram, bak: med.bak } : null;
  const { fram: f, bak: b } = sidor || silhuett(nySida());
  return { fram: f, bak: b, verktyg: verktygDuk, handsak };
}
