// ============================================================================
// Vad en bild kostar att rita: kostnad.js  (#980)
// ----------------------------------------------------------------------------
// Takten på skärmen säger inte hur mycket grafikkortet har kvar: ett svagt och ett starkt kort ger båda
// 60 bilder/s på en liten bild. Därför tas tiden på spelets egna bilder. När en är ritad läses en enda
// bildpunkt tillbaka. Då måste kortet bli klart, och tiden går att mäta.
//
//   const kostnad = skapaKostnad({ gl: () => gl, vill: () => 1 });
//   kostnad.rita(() => renderer.render(scen, kamera));   spelets bild, en gång per bildruta
//   kostnad.ms()  → ms för den bilden, eller NaN när den inte mättes
//
// Säger vill() 3 ritas samma bild tre gånger, och ms() är för alla ihop: ett prov på en större bild. Duken byter
// aldrig storlek för mätningens skull. Det tar upp till 90 ms på ett inbyggt kort, och hackar (#980).
// ============================================================================

/** vill = hur många gånger nästa bild ska ritas när den mäts. 0 = mät inte */
export function skapaKostnad({ gl, vill }) {
  const punkt = new Uint8Array(4);
  let ms = NaN;
  function klar() {
    try {
      const g = gl();
      g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, punkt);
      return true;
    } catch {
      return false;
    }
  }
  return {
    rita(rita) {
      ms = NaN;
      const ganger = vill();
      if (!ganger || !klar()) { // det som redan var på väg räknas inte
        rita();
        return;
      }
      const start = performance.now();
      for (let i = 0; i < ganger; i++) rita();
      if (klar()) ms = performance.now() - start || NaN; // 0 = klockan är för grov
    },
    ms: () => ms,
  };
}
