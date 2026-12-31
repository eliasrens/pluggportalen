// ============================================================================
// Dukens storlek i 3D-spelen: duk.js  (#980)
// ----------------------------------------------------------------------------
// Är skärmen förstorad (täthet 1,25 eller 1,5) blir ytan sällan ett helt antal bildpunkter på skärmen. Då skalas
// duken med en bråkdel av en bildpunkt, och hela rader blir mjuka fast faktorn är full. Därför får duken nästa
// hela antal. Den sticker ut högst en bildpunkt till höger och nedåt, där spelytan klipper.
// ============================================================================

const NARA = 0.01; // bildpunkter

/** bredd och hojd = ytan i CSS-bildpunkter, faktor = ritade bildpunkter per CSS-bildpunkt */
export function satDuk(renderer, canvas, bredd, hojd, faktor) {
  const tathet = window.devicePixelRatio || 1;
  const hel = (matt) => {
    const punkter = matt * tathet;
    return Math.abs(punkter - Math.round(punkter)) < NARA ? null : Math.ceil(punkter) / tathet;
  };
  const b = hel(bredd), h = hel(hojd);
  canvas.style.width = b ? `${b}px` : "";
  canvas.style.height = h ? `${h}px` : "";
  // three avrundar nedåt: lite till, så att ett helt antal förblir det.
  renderer.setDrawingBufferSize(b ? b + NARA / 10 : bredd, h ? h + NARA / 10 : hojd, faktor);
}
