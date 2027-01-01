// ============================================================================
// Figurerna i 3D (#1036): det som halssakerna delar. De läggs längs figurens egen kropp, innanför armarna.
//
//   krets(matt)     vägen runt halsen för tunna band, som pärlhalsbandet. Den hänger djupast fram
//   krage(matt)     vägen för stora plagg: ovanför axlarna, så att armarna går fria också när de lyfts
//   brost(matt)     ytan och nedflyttningen för det som hänger mitt på bröstet
//   hangband, band, rand, lapp, smyckesstreck, halsduk   former
// ============================================================================

import { black, del } from "./delar.js";
import { bana, innanfor } from "./bildform.js";
import { antal, klam, mjuk, ror, rutnat, slinga, utat } from "./nat.js";

/** Punkten på kroppen i hållet a (0 = rakt fram), `luft` utanför den. */
export const krets = ({ kropp, hals }) => (a, luft) => {
  const fram = Math.max(0, Math.cos(a)), y = hals.nacke + (hals.fram - hals.nacke) * fram ** 1.8, [x, z] = kropp.runt(a, y);
  return [50 + x + luft * Math.sin(a), y, z + luft * Math.cos(a)];
};

/** Halsens halva bredd och djup. Kragen går aldrig innanför: högst upp är standardkroppen bara en spets. */
const HALS = [8.2, 9.4];
/** Så mycket högre plagget sitter vid sidorna och bak på den som är bred hela vägen upp: där sitter armarna längre ut. hals.lyft anges när
 * det är något annat i vägen. */
export const lyft = ({ hals }) => hals.lyft ?? (hals.nacke < 61 ? Math.max(-9, (hals.nacke - 61) * 2) : 0);
/**
 * Mitten av ett tjockt plagg runt halsen. Fram ligger det på bildens höjd (`fram`), och vid sidorna och bak ovanför axlarna.
 * folj = så långt det högst följer med ner på den som har något framför bröstet.
 * r = hur mycket plaggets tjocklek tar utanför kroppen. Vid sidorna är det tunnare, så att en arm som vinkar går fri.
 * utanpa = ett brett plagg, som går utanpå axelplattor (hals.utanpa). De smala ligger mellan dem (hals.mellan), som i bilden.
 */
export const krage = (matt, { fram = 61.8, sida = 59.4, folj = 1.5, utanpa = false } = {}) => {
  const { kropp, hals } = matt, vag = utanpa ? hals.utanpa : hals.mellan, runt = vag?.runt ?? kropp.runt, dess = hals.fram - 68.4, bak = sida + (vag?.lyft ?? lyft(matt)), smal = 0.32 + 0.38 * mjuk(12, 18, runt(Math.PI / 2, bak)[0]);
  return (a, r) => {
    const c = Math.max(0, Math.cos(a)) ** 1.6, y = bak + (fram + klam(dess, 0, folj) - bak) * c, [x, z] = runt(a, y);
    const s = Math.sin(a), k = Math.cos(a), X = Math.sign(s) * Math.max(Math.abs(x), HALS[0] * Math.abs(s)), Z = Math.sign(k) * Math.max(Math.abs(z), HALS[1] * Math.abs(k));
    const ut = r * (1 - smal * s * s);
    return [50 + X + ut * s, y, Z + ut * k];
  };
};

/**
 * Ett band runt nacken som möts i spetsen mitt på bröstet, i ett stycke. fram = brost(…), halv = [halva bredden, halva djupet].
 * Strecket är ett bredare svart band bakom, för en kontur skulle sticka upp ur kroppen en bit ifrån.
 */
export function hangband(vid, spets, fram, [bred, djup], farg) {
  const r = djup;
  const p = [-180, -140, -100, -66, -44].map((g) => vid((g * Math.PI) / 180, r)), [x1, y1] = p.at(-1);
  const ner = [0.35, 0.7].map((t) => { const [x, y] = [x1 + (50 - x1) * t, y1 + (spets[1] - y1) * t]; return [x, y, fram(x, y) + r + 0.3]; });
  const halva = [...p, ...ner, spets];
  const hel = [...[...halva].reverse(), ...halva.slice(1).map(([x, y, z]) => [100 - x, y, z])], remsa = (b, d) => ror(hel, 1, { nu: 8, nv: 44, platt: [b, d] });
  return [black("bal", remsa(bred + 1, djup * 0.6)), del("bal", remsa(bred, djup), farg, { kant: 0 })];
}

/** Så mycket lägre än i bilden smycket hänger på den som har något framför bröstet (snabel, skägg). */
export const ner = ({ hals }) => Math.max(0, hals.fram - 68.4);
/** Kroppens framsida för det som hänger ner: aldrig bakom punkten där det börjar, så att det faller rakt över en liten mage. */
export const brost = ({ kropp }, fran, luft = 0) => (x, y) => Math.max(kropp.yta(x, y), y < fran ? kropp.yta(x, fran) : 0) + luft;

/**
 * Ett tjockt band runt halsen. vid = krage(matt), halv = [halva höjden, halva tjockleken]. Strecken över och under bandet är
 * egna ringar, för där ligger konturen inne i kroppen.
 */
export function band(vid, [hog, tjock], farg, { nu = 34, nv = 8, kant = 1.7, ...val } = {}) {
  const n = antal(nu, 18), punkt = (a, b, ut = 0) => { const [x, y, z] = vid(a, tjock + (tjock + ut) * Math.cos(b)); return [x, y + (hog + ut) * Math.sin(b), z]; };
  return [
    del("bal", utat(rutnat(n, antal(nv, 5), (u, v) => punkt(u * 2 * Math.PI, v * 2 * Math.PI))), farg, { kant, ...val }),
    ...[1.4, -1.4].map((b) => black("bal", slinga(Array.from({ length: n + 1 }, (_, i) => punkt((i / n) * 2 * Math.PI, b, 0.7)), 1.1, 5))),
  ];
}
/** Ett smalt streck på utsidan av bandet, på höjden dy från mitten. */
export const rand = (vid, [hog, tjock], dy, bredd, farg) => {
  const N = antal(34, 18), ut = tjock + tjock * Math.sqrt(1 - (dy / hog) ** 2);
  return del("bal", slinga(Array.from({ length: N + 1 }, (_, i) => { const [x, y, z] = vid((i / N) * 2 * Math.PI, ut); return [x, y + dy, z]; }), bredd / 2, 5), farg, { kant: 0, glod: 0.5 });
};

/**
 * En tyglapp som hänger ner längs kroppen, ur bildens slutna path. yta = brost(…). sida −1 = på ryggen.
 * Lappen har eget streck runt om, så att kanten är hel också där den ligger mot kroppen.
 */
export function lapp(d, [mx, my], yta, farg, { tjock = 1.7, sida = 1, steg = 6, varv = 4, streck = 1.1, led = "bal" } = {}) {
  const kant = innanfor(bana(d, steg), 0.4), nu = kant.length;
  kant.push(kant[0]);
  const n = 2 * antal(varv, 2);
  const punkt = (i, b, hojd) => { const s = Math.sin(b) ** 0.7, x = mx + (kant[i][0] - mx) * s, y = my + (kant[i][1] - my) * s; return [x, y, sida * (yta(x, y) + 0.4 + hojd * (1 + Math.cos(b)))]; };
  return [
    del(led, utat(rutnat(nu, n, (_u, v, i) => punkt(i, v * Math.PI, tjock / 2))), farg, { kant: 0 }),
    black(led, slinga(kant.map((_, i) => punkt(i, Math.PI / 2, tjock / 2)), streck, 5)),
  ];
}
/** Ett streck runt ett smycke, i stället för en kontur som skär in i magen. kant = [[x, y] …] sluten, z = höjden */
export const smyckesstreck = (kant, z, tjock = 1.1) => black("bal", slinga(kant.map(([x, y]) => [x, y, z]), tjock, 6));
/** Framsidan på lappen, för det som ritas på den. */
export const lappyta = (yta, tjock = 1.7) => (x, y) => yta(x, y) + 0.4 + tjock;

/** På ryggen ligger det på det som är längst bak: skal, ull, mantel. */
export const ryggen = ({ rygg }, luft = 0) => (x, y) => -rygg.yta(x, y) + luft;

const TJOCK = [2.9, 2.5];
/**
 * En halsduk: varvet runt halsen, änden som hänger fram och den som hänger på ryggen. fram och bak = [path, mitt] i figurens
 * mått. mal(yta, sida, upp) = det som ritas på änden, upp = så mycket den är flyttad, och kant(vid, tjock) det som ritas på varvet.
 */
export function halsduk(matt, farg, { fram, bak = null, mal = () => [], kant = () => [] }) {
  const vid = krage(matt), framtill = brost(matt, 64), baktill = ryggen(matt), upp = lyft(matt);
  // Änden på ryggen följer med varvet upp.
  const flytta = ([d, [x, y]]) => [d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, a, b) => `${a} ${+b + upp}`), [x, y + upp]];
  return [
    ...lapp(...fram, framtill, farg), ...mal(lappyta(framtill), 1),
    ...(bak ? [...lapp(...flytta(bak), baktill, farg, { sida: -1 }), ...mal(lappyta(baktill), -1, upp)] : []),
    ...band(vid, TJOCK, farg), ...kant(vid, TJOCK),
  ];
}
