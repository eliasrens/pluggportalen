// ============================================================================
// Pluggporten – äventyret i 3D: figur-bild.js  (#958)
// ----------------------------------------------------------------------------
// Ritar bilderna som figur.js visar: elevens avatar med kläder framifrån och
// bakifrån, och temats verktyg (pickhackan). Görs en gång innan spelet startar.
// ============================================================================

import { avatarKonstKlar, DEFAULT_AVATAR } from "../../avatars.js";
import { loadCollectionArt } from "../../art-items.js";
import { BILD_BREDD, BILD_HOJD, laddaBild, ritaAvatar, ritaMarkup } from "../../tre/avatar-bild.js";

export const LUFT = 24; // px runt figuren: hattar sticker upp ovanför dess ruta
const VERKTYG_PX = 192;

function nyDuk(bredd, hojd) {
  const c = document.createElement("canvas");
  c.width = bredd;
  c.height = hojd;
  return c;
}

/** Verktygets SVG som egen bild, med 10 % luft runt om: hackans spets når ut till kanten. */
export function verktygSvg(svg) {
  return svg
    .replace('viewBox="0 0 100 100"', 'viewBox="-10 -10 120 120"')
    .replace("<svg ", `<svg xmlns="http://www.w3.org/2000/svg" width="${VERKTYG_PX}" height="${VERKTYG_PX}" `);
}

async function ritaVerktyg(svg) {
  const duk = nyDuk(VERKTYG_PX, VERKTYG_PX);
  duk.getContext("2d").drawImage(await laddaBild(verktygSvg(svg)), 0, 0, VERKTYG_PX, VERKTYG_PX);
  return duk;
}

/**
 * @param {object} o
 * @param {string} [o.avatarId]
 * @param {string[]} [o.avatarItems]  burna klädsaker
 * @param {string|null} [o.verktyg]   SVG för verktyget i handen (resolveHandTool)
 * @returns {Promise<{fram:HTMLCanvasElement, bak:HTMLCanvasElement, verktyg:HTMLCanvasElement|null}>}
 */
export async function laddaFigurBilder({ avatarId = DEFAULT_AVATAR, avatarItems = [], verktyg = null } = {}) {
  // Utan konsten blir säsongsfigurer en grå siluett och säsongsplagg saknas.
  const [bak] = await Promise.all([import("../../avatar-bak/avatar-bak.js"), avatarKonstKlar(), loadCollectionArt()]);
  const [framDuk, bakDuk] = [0, 1].map(() => nyDuk(BILD_BREDD + 2 * LUFT, BILD_HOJD + 2 * LUFT));
  const [verktygDuk] = await Promise.all([
    verktyg ? ritaVerktyg(verktyg) : null,
    ritaAvatar(framDuk, { avatarId, avatarItems, luft: LUFT }),
    ritaMarkup(bakDuk, bak.avatarBakMarkup(avatarId, avatarItems), bak.avatarBakSvg(avatarId), LUFT),
  ]);
  return { fram: framDuk, bak: bakDuk, verktyg: verktygDuk };
}
