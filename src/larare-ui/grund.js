// ============================================================================
// Pluggporten – lärarsidans byggstenar: grunden (src/larare-ui/grund.js, #993)
// ----------------------------------------------------------------------------
// h() bygger element (text läggs alltid in som text, aldrig som HTML), ikon()
// ritar lärarsidans linje-ikoner och laddaLarareUi() hämtar stilarna en gång.
// Stilarna ligger utanför styles.css och laddas först när en lärarsida behöver
// dem (#271). Allt gäller bara inuti ett element med klassen .larare-ui; ljust
// läge är data-tema="ljus" på samma element.
// ============================================================================

import { icon } from "../teacher-shared.js";

/** Element med attribut, lyssnare (on: { click }) och barn. null och false hoppas över. */
export function h(tag, attr = {}, ...barn) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attr)) {
    if (v == null || v === false) continue;
    if (k === "on") for (const [typ, fn] of Object.entries(v)) e.addEventListener(typ, fn);
    else if (k === "hidden" || k === "disabled") e[k] = true;
    else e.setAttribute(k, v === true ? "" : String(v));
  }
  e.append(...barn.flat().filter((b) => b != null && b !== false));
  return e;
}

/** Ikonerna som teacher-shared.js saknar. Samma linjer som i skissen M2. */
const EGNA = {
  dots: '<path d="M5.5 12h.01M12 12h.01M18.5 12h.01" stroke-width="2.6"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  chev: '<path d="M7 10l5 5 5-5"/>',
};
const svg = (inre, px) =>
  `<svg width="${px}" height="${px}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${inre}</svg>`;

/** Linje-ikon som element. Namnen är de i teacher-shared.js, plus dots, menu och chev. */
export function ikon(namn, px = 18, cls = "") {
  const e = h("span", { class: `lu-ikon ${cls}`.trim(), "aria-hidden": "true" });
  e.innerHTML = EGNA[namn] ? svg(EGNA[namn], px) : icon(namn, px);
  return e;
}

let nr = 0;
/** Unikt id, för aria-controls och aria-labelledby. */
export const nyttId = (namn) => `lu-${namn}-${++nr}`;

/** Pilarna, Home och End flyttar fokus i en rad av knappar. Svarar den som fick fokus, annars null. */
export function pilfokus(e, alla, { fram = "ArrowDown", bak = "ArrowUp" } = {}) {
  const i = alla.indexOf(document.activeElement);
  const till = { [fram]: (i + 1) % alla.length, [bak]: (i - 1 + alla.length) % alla.length, Home: 0, End: alla.length - 1 }[e.key];
  if (i < 0 || till === undefined) return null;
  e.preventDefault();
  alla[till].focus();
  return alla[till];
}

const RUBRIKER = ".lu-detaljrubrik, .lu-underrubrik, .lu-avsnitt, .lu-sidrubrik, .lu-tomtrubrik";
/** Står fokus på något som finns kvar på sidan? Tas elementet bort hamnar fokus på body. */
export const harFokus = () => { const a = document.activeElement; return !!a && a !== document.body && a.isConnected; };

/**
 * Fokus till närmaste rubrik, när det man stod på är borta. `vag` är elementen inifrån och ut
 * (foraldrar()), sparade medan de fanns. Finns ingen rubrik får det närmaste elementet fokus.
 */
export function fokusNara(vag) {
  const kvar = vag.filter((e) => e.isConnected);
  const mal = [...kvar.flatMap((e) => [...e.querySelectorAll(RUBRIKER)]), ...kvar.filter((e) => e !== document.body && e !== document.documentElement)];
  for (const e of mal) {
    if (!e.hasAttribute("tabindex")) e.setAttribute("tabindex", "-1");
    e.focus({ preventScroll: true });
    if (document.activeElement === e) return; // en dold rubrik kan inte få fokus
  }
}
/** Elementet och allt det ligger i, inifrån och ut. */
export function foraldrar(e) { const ut = []; for (; e; e = e.parentElement) ut.push(e); return ut; }

let laddar = null;
/** Hämta stilarna en gång. Väntar högst en kort stund: går det fel visas sidan ändå. */
export function laddaLarareUi() {
  laddar ||= Promise.all(["tokens.css", "grund.css", "delar.css"].map((fil) => new Promise((klar) => {
    const link = h("link", { rel: "stylesheet", href: new URL(`./${fil}`, import.meta.url).href, on: { load: klar, error: klar } });
    setTimeout(klar, 1500);
    document.head.append(link);
  })));
  return laddar;
}
