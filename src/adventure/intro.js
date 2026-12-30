// ============================================================================
// Pluggporten – äventyrsmotorn: intro.js
// ----------------------------------------------------------------------------
// Startskärmen (utbruten ur engine.js i #959): temats introtext, hur man styr och
// "Starta!". I 3D beskrivs 3D-styrningen, och temat kan ha en egen text (texter.intro3d).
// Finns valet mellan 3D och den vanliga kartan visas det som en mindre länk under knappen.
// ============================================================================

/** HTML-escape för tema-/lärar-text i intro/hud. */
function esc(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const STYR_2D =
  `Styr med <b>piltangenter</b>/<b>WASD</b> – eller <b>håll fingret</b> på spelytan och gå mot det. ` +
  `Gå fram till en station och tryck <b>E</b>/mellanslag (eller <b>tryck</b> på spelytan) för att svara.`;
const STYR_3D =
  `Styr med <b>piltangenter</b>/<b>WASD</b>: <b>upp</b> går framåt, <b>vänster</b> och <b>höger</b> svänger och ` +
  `<b>ner</b> backar. Eller <b>håll fingret</b> på spelytan och gå mot det. ` +
  `Gå fram till en station och tryck <b>E</b>/mellanslag (eller <b>tryck</b> på spelytan) för att svara. ` +
  `På öppen yta <b>hoppar</b> du med <b>mellanslag</b> eller ett kort <b>tryck</b>.`;

/**
 * @param {object} o
 * @param {object} o.theme
 * @param {string} o.progressIcon
 * @param {boolean} o.tre            "Starta!" öppnar 3D
 * @param {() => void} o.onStart
 * @param {{text:string, onClick:()=>void}|null} [o.lank]  den mindre länken under knappen
 */
export function skapaIntro({ theme, progressIcon, tre, onStart, lank = null }) {
  const texter = theme.texter || {};
  const intro = document.createElement("div");
  intro.className = "adv-intro panel center";
  intro.innerHTML =
    `<div class="big-emoji">${progressIcon}</div>` +
    `<h2>${esc(theme.namn || "Äventyr")}</h2>` +
    `<p>${esc((tre && texter.intro3d) || texter.intro || "Gå runt och svara rätt vid varje station för att nå målet!")}</p>` +
    `<p class="hint">${tre ? STYR_3D : STYR_2D}</p>` +
    `<button class="btn stor gron" id="adv-go">Starta! 🚀</button>` +
    (lank ? `<button type="button" class="adv-val" id="adv-val">${esc(lank.text)}</button>` : "");
  intro.querySelector("#adv-go").addEventListener("click", onStart);
  if (lank) intro.querySelector("#adv-val").addEventListener("click", lank.onClick);
  return intro;
}
