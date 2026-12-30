// ============================================================================
// Vad en bild kostar att rita: kostnad.js  (#980)
// ----------------------------------------------------------------------------
// Takten på skärmen säger inte hur mycket grafikkortet har kvar: ett svagt och ett starkt kort ger båda
// 60 bilder/s på en liten bild. Därför ritas samma bild några gånger direkt efter varandra, och efter varje
// läses en enda bildpunkt tillbaka. Då måste kortet bli klart, och tiden går att mäta.
//
//   const kostar = skapaKostnad({ gl: () => gl, faktor: () => 1, stall(faktor) {}, rita() {} });
//   kostar(faktor)  → ms för en bild, eller NaN när det inte går att mäta
//
// Bara kända, starka och egna grafikkort mäts: STARKA nedan. På alla andra är kostar null, och skärpan går i steg.
// På ett inbyggt kort tog mätningen upp till 194 ms och hackade, och kortet byter fart så ofta att svaret inte håller.
//
// Duken lämnas i den uppmätta storleken: den som frågar ställer om den och ritar i samma bildruta.
// ============================================================================

const GANGER = 3; // i en ny storlek. Den mellersta räknas
const GANGER_NU = 2; // på dagens storlek, så att en långsam dator inte väntar länge. Den snabbaste räknas

const STARKA = /\b(GeForce|Quadro|RTX|GTX)\b|\bRadeon(\(TM\)| \(TM\))? RX\b(?! Vega \d+ Graphics)/i; // "RX Vega 10 Graphics" är inbyggt

/** Är det namnet på ett känt, starkt kort? Okänt, dolt och tomt är nej. */
export const starktNamn = (namn) => STARKA.test(namn ?? "");

function starktKort(gl) {
  try {
    const g = gl(), info = g.getExtension("WEBGL_debug_renderer_info");
    return starktNamn(g.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : g.RENDERER));
  } catch {
    return false;
  }
}

/** faktor = dukens faktor nu, stall = byt till en annan, rita = rita spelets bild en gång till */
export function skapaKostnad({ gl, faktor, stall, rita }) {
  if (!starktKort(gl)) return null;
  const punkt = new Uint8Array(4);
  function mat(ny) {
    const g = gl(), klar = () => g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, punkt);
    const byte = ny !== faktor();
    if (byte) {
      stall(ny);
      rita(); // den första bilden i en ny storlek väntar också på minnet
    }
    klar(); // det som redan var på väg räknas inte
    const tider = [];
    for (let i = 0; i < (byte ? GANGER : GANGER_NU); i++) {
      const start = performance.now();
      rita();
      klar();
      tider.push(performance.now() - start);
    }
    return tider.sort((a, b) => a - b)[byte ? 1 : 0] || NaN; // 0 = klockan är för grov
  }
  return (ny) => {
    try {
      return mat(ny);
    } catch {
      return NaN;
    }
  };
}
