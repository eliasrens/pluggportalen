// ============================================================================
// Havshoppet (#968): tangenterna. Testas i Node (test/hopp-inmatning.test.js).
//
//   vänster/höger, A/D          flytta markeringen
//   mellanslag, Enter, pil upp  hoppa till det markerade blocket
//   1–4                         hoppa direkt, räknat från vänster
//
// Bara ett NYTT tryck räknas. En tangent som hålls kvar gör ingenting förrän den har
// släppts och tryckts igen, och ett tryck medan svaren är låsta sparas inte till sedan.
// Spelets tangenter skrollar aldrig sidan. Esc rörs inte: den lämnar bara helskärmen.
// Klick och pekningar går till knapparna i hopp-panel.js.
// ============================================================================

const HOPPA = new Set([" ", "Enter", "ArrowUp"]);

function tolka(key) {
  if (HOPPA.has(key)) return { hoppa: true };
  const k = key.toLowerCase();
  if (k === "arrowleft" || k === "a") return { steg: -1 };
  if (k === "arrowright" || k === "d") return { steg: 1 };
  if (/^[1-9]$/.test(k)) return { nummer: Number(k) - 1 };
  return null;
}

/** Markeringen efter ett steg. Från ingen (null) till det av mittblocken som ligger åt det hållet. */
export function flyttaMarkering(nu, steg, antal) {
  if (nu === null) return steg < 0 ? Math.ceil((antal - 1) / 2) - 1 : Math.floor((antal - 1) / 2) + 1;
  return Math.min(antal - 1, Math.max(0, nu + steg));
}

/**
 * @param {object} o
 * @param {() => boolean} o.oppen       går det att svara just nu?
 * @param {(steg:number) => void} o.flytta
 * @param {() => void} o.hoppa          till det markerade blocket (om det finns något)
 * @param {(i:number) => void} o.valj   direkt till block i
 * @returns {() => void} sluta lyssna
 */
export function lyssnaTangenter({ oppen, flytta, hoppa, valj }) {
  const nere = new Set();
  const id = (e) => e.code || e.key;

  function ner(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const vad = tolka(e.key);
    const i = e.target?.closest?.("button, a, input, select, textarea");
    if (!vad || (i && /^(INPUT|SELECT|TEXTAREA)$/.test(i.tagName))) return;
    // Mellanslag och Enter på en annan knapp (Sluta, helskärm) gäller den knappen.
    if (i && vad.hoppa && e.key !== "ArrowUp" && !i.hasAttribute("data-svar")) return;
    e.preventDefault(); // ingen skroll, och en svarsknapp i fokus trycks inte en gång till
    const hallen = e.repeat || nere.has(id(e));
    nere.add(id(e));
    if (hallen || !oppen()) return;
    if (vad.steg) flytta(vad.steg);
    else if (vad.hoppa) hoppa();
    else valj(vad.nummer);
  }
  function upp(e) {
    nere.delete(id(e));
    if (e.key === " " && e.target?.closest?.("[data-svar]")) e.preventDefault(); // annars klickar släppet
  }
  const tom = () => nere.clear(); // släpptes tangenten i ett annat fönster får vi aldrig veta det

  window.addEventListener("keydown", ner);
  window.addEventListener("keyup", upp);
  window.addEventListener("blur", tom);
  return () => {
    window.removeEventListener("keydown", ner);
    window.removeEventListener("keyup", upp);
    window.removeEventListener("blur", tom);
  };
}
