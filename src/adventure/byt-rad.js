// ============================================================================
// Pluggporten – äventyrsmotorn: byt-rad.js  (#959)
// ----------------------------------------------------------------------------
// Den lugna raden när spelet byter från 3D till den vanliga kartan. Motorn räknar ner
// tiden i sin loop och pausar den bakom en öppen fråga, så att eleven hinner läsa.
// ============================================================================

export const BYT_TEXT = "Vi byter till den vanliga kartan så att det flyter bättre.";
const VISAS_S = 8;

/** @returns {{stega:(dt:number)=>void}} */
export function visaBytRad(stage) {
  const el = document.createElement("div");
  el.className = "adv-byt-rad";
  el.setAttribute("role", "status");
  stage.append(el);
  el.textContent = BYT_TEXT; // efter append: då läser skärmläsaren upp den
  let kvar = VISAS_S;
  return {
    stega(dt) {
      if (kvar <= 0) return;
      kvar -= dt;
      if (kvar <= 0) el.remove();
    },
  };
}
