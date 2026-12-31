// ============================================================================
// En hållen tangent svarar inte: nytt-tryck.js  (#963, utbruten ur äventyren i #966)
// ----------------------------------------------------------------------------
// Frågan öppnas med mellanslag, Enter eller E och får fokus direkt. Hålls tangenten kvar
// skulle den annars svara: Enter trycker på en knapp när den upprepas, mellanslag när den
// släpps, och i ett svarsfält skriver de. Därför gör en tangent som redan var nere när
// frågan öppnades ingenting förrän den har släppts och tryckts igen. En hållen Enter
// upprepas aldrig, så den hoppar inte heller förbi rättningen.
// ============================================================================

/** Börja vakta. Anropas när frågan öppnas. @returns {() => void} sluta vakta */
export function nyttTryck() {
  const nya = new Set(); // tangenter som tryckts ner efter att frågan öppnades
  const id = (e) => e.code || e.key; // code är samma med och utan skift
  function ner(e) {
    if (!e.repeat) nya.add(id(e));
    else if (e.key === "Enter" || !nya.has(id(e))) e.preventDefault();
  }
  function upp(e) {
    if (!nya.delete(id(e))) e.preventDefault();
  }
  document.addEventListener("keydown", ner, true);
  document.addEventListener("keyup", upp, true);
  return () => {
    document.removeEventListener("keydown", ner, true);
    document.removeEventListener("keyup", upp, true);
  };
}
