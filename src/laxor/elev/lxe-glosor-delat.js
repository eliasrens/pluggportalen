// ============================================================================
// Läxor E (#943): det glosövningens steg delar – uppläsningen (🔊 med
// speechSynthesis) och små bitar markup. Stegen: lxe-glosor-lar.js,
// lxe-glosor-para.js, lxe-glosor-skriv.js; skalet: lxe-glosor.js.
//
// Ett steg är (ctx) → städa()   ctx = { yta, g, ritaTal }
//   yta     = elementet steget ritar i
//   g       = glosKort(...) (riktningen som gäller just nu)
//   ritaTal = visa/dölj 🔊 efter vilka röster som finns (efter varje ritning)
// Knappar med data-act="lista" (tillbaka till ordlistan) och
// data-act="nasta-steg" data-till="<steg>" sköts av skalet.
// ============================================================================

import { escHtml } from "../../ui.js";
import { sprakKod } from "./lxe-glosor-logik.js";

export const tal = typeof window !== "undefined" && "speechSynthesis" in window ? window.speechSynthesis : null;

/** Rösten för ett språk ("en-GB"): exakt, annars samma språk ("en-US"), annars null. */
export function rostFor(lang) {
  if (!tal || !lang) return null;
  const roster = tal.getVoices();
  const norm = (l) => String(l || "").replace("_", "-").toLowerCase();
  const exakt = roster.find((v) => norm(v.lang) === lang.toLowerCase());
  return exakt || roster.find((v) => norm(v.lang).split("-")[0] === lang.slice(0, 2)) || null;
}

export function lasUpp(text, lang) {
  const rost = rostFor(lang);
  if (!rost) return;
  tal.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = String(rost.lang || lang).replace("_", "-");
  try {
    u.voice = rost;
  } catch {
    // Ingen riktig SpeechSynthesisVoice (t.ex. en testmiljö) – språket räcker.
  }
  u.rate = 0.9;
  tal.speak(u);
}

/** 🔊-knappen (dold tills ritaTal ser en röst). Inget språk → ingen knapp. */
export const talKnapp = (text, lang, extra = "") =>
  lang ? `<button type="button" class="lxe-glos-tal ${extra}" data-tal="${escHtml(text)}" data-lang="${lang}" aria-label="Läs upp ${escHtml(text)}" title="Läs upp" hidden>🔊</button>` : "";

export const langFran = (g) => sprakKod(g.fran);
export const langTill = (g) => sprakKod(g.till);
/** lang-attributet ("" när språket är okänt). */
export const langAttr = (lang) => `lang="${lang || ""}"`;

export const STANG_KNAPP = `<button type="button" class="lxe-knapp lxe-knapp-liten lxe-knapp-ljus lxe-glos-stang" data-act="lista">← Ordlistan</button>`;

/** Rutan när ett steg är klart: emoji, rubrik (HTML), mer (HTML), knappar (HTML). */
export const klartRuta = ({ emoji, rubrik, mer = "", knappar }) => `
  <div class="lxe-glos-klart">
    <div class="lxe-glos-klart-emoji" aria-hidden="true">${emoji}</div>
    <p class="lxe-glos-klart-rubrik">${rubrik}</p>
    ${mer}
    <div class="lxe-glos-knappar">${knappar}</div>
    ${STANG_KNAPP}
  </div>`;

/** Förloppsstapeln (0–1). */
export const stapel = (andel) =>
  `<div class="lxe-glos-stapel" aria-hidden="true"><i style="width:${Math.round(100 * Math.max(0, Math.min(1, andel)))}%"></i></div>`;
