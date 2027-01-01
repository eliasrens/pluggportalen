// ============================================================================
// Kontroll av lärarsidans färger i webbläsaren (#999). Kör i konsolen på
// preview/preview-hem.html (eller i appen som lärare):
//   const { kolla } = await import("/preview/larare-farger.js"); await kolla();
// Går till varje sida i menyn, i mörkt och ljust, och svarar med det som inte håller:
//   kontrast  text under 4,5:1 (3:1 för stor text), mot de färger som ligger bakom
//   gront     lärarsidans gamla gröna (#2EC16E och #27AE60) i text, bakgrund eller kant
// Text på bilder och övertoningar kan inte räknas och listas inte. Elevens uppgifter i Ekvationsresan
// (.ekv-) och kartan i Hitta rätt! (.hr-) har spelens egna färger och hör inte till lärarsidan.
// ============================================================================

const vanta = (ms) => new Promise((r) => setTimeout(r, ms));
const duk = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
const minne = new Map();
/** Valfri CSS-färg → [r, g, b, a]. */
function rgba(farg) {
  if (!minne.has(farg)) {
    duk.clearRect(0, 0, 1, 1);
    duk.fillStyle = farg;
    duk.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = duk.getImageData(0, 0, 1, 1).data;
    minne.set(farg, [r, g, b, a / 255]);
  }
  return minne.get(farg);
}
const over = ([r, g, b, a], u) => [r, g, b].map((v, i) => v * a + u[i] * (1 - a));
const ljus = (f) => { const [r, g, b] = f.map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const kontrast = (a, b) => { const [x, y] = [ljus(a), ljus(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };

/** Färgen bakom elementet, eller null när en bild eller övertoning ligger där. */
function bakom(e) {
  const lager = [];
  for (let n = e; n; n = n.parentElement) {
    const s = getComputedStyle(n);
    if (s.backgroundImage !== "none") return null;
    const f = rgba(s.backgroundColor);
    if (f[3] > 0) lager.push(f);
    if (f[3] === 1) break;
  }
  return lager.reduceRight((under, f) => over(f, under), rgba(getComputedStyle(document.body).backgroundColor).slice(0, 3));
}
const namn = (e) => `${e.tagName.toLowerCase()}.${String(e.className?.baseVal ?? e.className).trim().replace(/\s+/g, ".")}`;
const GRONT = ["46,193,110", "39,174,96"];

/** Sidan som den ser ut nu. */
export function kollaSidan(rot = document.body) {
  const lag = new Map(), gront = new Map();
  for (const e of rot.querySelectorAll("*")) {
    if (e.closest("svg, .pv-roll, [class*='ekv-'], .hr-attribution, [aria-hidden='true']") || !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    const s = getComputedStyle(e);
    for (const [vad, f] of [["text", s.color], ["bakgrund", s.backgroundColor], ["kant", parseFloat(s.borderTopWidth) ? s.borderTopColor : ""], ["kant", parseFloat(s.borderBottomWidth) ? s.borderBottomColor : ""]]) {
      const [r, g, b, a] = f ? rgba(f) : [0, 0, 0, 0];
      if (a > 0 && GRONT.includes(`${r},${g},${b}`)) gront.set(namn(e), vad);
    }
    const text = [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) ? e.textContent.trim() : e.matches("textarea, input:not([type=checkbox], [type=radio])") ? e.value || e.placeholder : "";
    if (!text || e.disabled || e.closest("[disabled], [aria-disabled='true'], option")) continue;
    const yta = bakom(e);
    if (!yta) continue;
    const farg = e.matches("input, textarea") && !e.value ? getComputedStyle(e, "::placeholder").color : s.color;
    let dov = 1;
    for (let n = e; n; n = n.parentElement) dov *= +getComputedStyle(n).opacity;
    const [r, g, b, a] = rgba(farg);
    const k = kontrast(over([r, g, b, a * dov], yta), yta), px = parseFloat(s.fontSize);
    if (k < (px >= 24 || (px >= 18.66 && +s.fontWeight >= 700) ? 3 : 4.5)) lag.set(namn(e), `${k.toFixed(2)} "${text.slice(0, 30)}"`);
  }
  return { lag: Object.fromEntries(lag), gront: Object.fromEntries(gront) };
}

/** Alla sidor i menyn (och `fler` adresser), i båda lägena. Läget är som förut efteråt. */
export async function kolla(fler = [], paus = 900) {
  const [{ TEACHER_TABS }, { bytTema, lasTema }] = await Promise.all([import("../src/teacher-shared.js"), import("../src/larare-ui/tema.js")]);
  const forut = lasTema(), fel = {};
  let n = 0;
  for (const hash of [...TEACHER_TABS.map((t) => t.hash), ...fler]) {
    location.hash = hash;
    await vanta(paus);
    for (const tema of ["mork", "ljus"]) {
      bytTema(tema);
      await vanta(250);
      n++;
      const svar = kollaSidan();
      if (Object.keys(svar.lag).length || Object.keys(svar.gront).length) fel[`${hash} ${tema}`] = svar;
    }
  }
  bytTema(forut);
  return { provade: n, fel };
}
