// ============================================================================
// Figurerna i 3D (#1033): standardkroppen, som de flesta figurerna delar (stdBody, head, pointyEar … i art-style.js).
// Ett recept tar det här och lägger till sina egna kännetecken.
//
// Ytorna (huvud, kropp) är räknade en gång. Allt som bygger former är funktioner, som anropas inne i receptets delar().
// ============================================================================

import { kulHuvud, skapaMatt } from "./fasten.js";
import { agg, bana, fyll, kroppYta, kudde, kulYta, mellan, oronYta, oval, pa, ror, spetsora, streck, svarvad } from "./nat.js";
import { LINJE, STDKROPP, TUNN, arm, benen, black, del, ritat, svans } from "./delar.js";

export const HUVUD = [[50, 36, 0], [20.5, 20.5, 19.5]];
export const DJUP = 0.82;
export const huvud = kulYta(...HUVUD), kropp = kroppYta(STDKROPP, DJUP);

/** Samma sak på båda sidor: f(−1) till vänster i bilden, f(1) till höger. */
export const par = (f) => [-1, 1].flatMap(f);
/** Något högre yta, så att det som ligger ovanpå en fläck syns. */
export const over = (yta, lyft = 0.5) => (x, y) => yta(x, y) + lyft;

/** Måtten för standardkroppen. Receptet anger det som skiljer. */
export const stdMatt = (val = {}) => skapaMatt({
  kropp: { profil: STDKROPP, djup: DJUP },
  huvud: kulHuvud(...HUVUD),
  vila: { armV: 31, armH: 55 },
  ...val,
  hals: { nacke: 61, axlar: 4.5, ...val.hals },
});
/** Något som sticker upp genom hatten på båda sidor. fot och spets som till höger i bilden. */
export const stickerPar = (namn, [fx, fy, fz = 0], [sx, sy, sz = 0], r) =>
  par((d) => [{ namn, fot: [50 + d * (fx - 50), fy, fz], spets: [50 + d * (sx - 50), sy, sz], r }]);

/** Ben, bål, mage och armar. mage: null = ingen. */
export const stdKropp = ({ fot }, pals, mage, { fotter = pals, ben = pals, armar = pals } = {}) => [
  ...benen(fot, fotter, ben),
  del("bal", svarvad(STDKROPP, DJUP, 30), pals),
  ...(mage ? [ritat("bal", pa(fyll(oval(50, 87, 12.5, 13.5, 24), [50, 87], 5), kropp, 0.5), mage, { glod: 0.5 })] : []),
  ...arm("armV", "M37 66 Q29 72 28 80", [28, 81], armar),
  ...arm("armH", "M63 66 Q75 68 78 75", [79, 77], armar),
];
export const stdHuvud = (farg, [mitt, r] = HUVUD) => del("huvud", agg(mitt, r, 28, 16), farg);

// --- Öron ---------------------------------------------------------------------

const spetsTre = (dir) => { const x = 50 + dir * 14; return [[x - dir * 4.2, 24], [x + dir * 3.9, 5.5], [x + dir * 10, 21]]; };
/** Spetsiga öron, pointyEar i art-style.js. */
export const spetsoron = (farg, inne) => par((dir) => {
  const x = 50 + dir * 14, tre = spetsTre(dir), yta = oronYta(...tre, 5, 0);
  return [
    del("huvud", spetsora(...tre, 5, 0), farg),
    ritat("huvud", pa(mellan([[x - dir * 1.5, 19], [x + dir * 4, 8.5]], [[x + dir * 8, 17], [x + dir * 4, 8.5]], 10, 6), yta, 0.7), inne),
  ];
});
export const SPETSORON = stickerPar("öra", [66.9, 22.5], [67.9, 5.5], 7);

/** Öra som är en oval i bilden. inne = [färg, rx, ry] eller null. */
export function ovaltOra([x, y], [rx, ry], farg, inne, { z = 0, djup = 4, inX = x } = {}) {
  const form = [[x, y, z], [rx - LINJE / 2, ry - LINJE / 2, djup]];
  return [
    del("huvud", agg(...form, 18, 10), farg),
    ...(inne ? [ritat("huvud", pa(fyll(oval(inX, y, inne[1], inne[2], 16), [inX, y], 3), kulYta(...form), 0.5), inne[0])] : []),
  ];
}
/** Runda öron på huvudet, roundEar i art-style.js. */
export const rundaOron = (farg, inne, r = 8.5) => par((d) => ovaltOra([50 + d * 15, 17], [r, r], farg, [inne, r * 0.55, r * 0.55]));
export const rundaSticker = (r = 8.5) => stickerPar("öra", [65, 17], [65, 17 - r], r);

// --- Ansiktet -----------------------------------------------------------------

/** Nosparti: en bula med bildens mått. Samma tal ger ytan, kulYta(...nos). */
export const nosparti = (nos, farg, val = {}) => del("huvud", agg(...nos, 18, 12), farg, { kant: 1.7, glod: 0.6, ...val });
export const nos = (yta, y, farg, rx = 3.2, ry = 2.5, djup = 2.4) => del("huvud", agg([50, y, yta(50, y) + 0.2], [rx, ry, djup], 12, 8), farg, { kant: 0, glod: 0.5 });
/** Ett streck i ansiktet, till exempel munnen. */
export const drag = (d, yta, bredd = LINJE, lyft = 0.45) => black("huvud", pa(streck(bana(d, 8), bredd), yta, lyft));
/** smile och laugh i art-style.js. */
export const leende = (yta, y, w) => drag(`M${50 - w} ${y} Q50 ${y + w} ${50 + w} ${y}`, yta);
export function skratt(yta, y, w) {
  const mun = `M${50 - w} ${y} Q50 ${y + w * 1.5} ${50 + w} ${y}`, t = w * 0.45;
  return [
    ritat("huvud", pa(fyll(bana(`${mun} L${50 - w} ${y}`, 10), [50, y + w * 0.35], 3), yta, 0.4), "#7C4A57"),
    ritat("huvud", pa(fyll(bana(`M${50 - t} ${y + w * 0.55} Q50 ${y + w * 1.05} ${50 + t} ${y + w * 0.55} L${50 - t} ${y + w * 0.55}`, 6), [50, y + w * 0.66], 2), yta, 0.6), "#FF9AA6"),
    drag(`${mun} L${50 - w} ${y}`, yta, LINJE, 0.75),
  ];
}
/** Morrhår: från kinden ut i luften och bakåt, så att de syns också från sidan. */
export const morrhar = (dir, y0, y1) =>
  black("huvud", ror([[50 + dir * 16, y0, huvud(50 + dir * 16, y0) - 0.3], [50 + dir * 21, (y0 + y1) / 2, 8], [50 + dir * 26, y1, 0]], TUNN / 2, { nu: 6, nv: 4 }));

/** En fläck ur en sluten path i bilden. Hela kanten måste synas från mitten. sida −1 = på baksidan. */
export const flack = (led, d, mitt, yta, farg, { lyft = 0.45, sida = 1, ringar = 4, steg = 8, ...val } = {}) =>
  ritat(led, pa(fyll(bana(d, steg), mitt, ringar), yta, lyft, sida), farg, { glod: 0.5, ...val });
export const prick = (led, x, y, r, yta, farg, ry = r) => ritat(led, pa(fyll(oval(x, y, r, ry, 14), [x, y], 2), yta, 0.5), farg, { glod: farg === "#ffffff" ? 0.7 : 0.5 });

/** Horn, tofs, skägg: en kudde ur bildens path. */
export const form = (led, d, mitt, farg, { kant = LINJE, ...val } = {}) => del(led, kudde(d, mitt, { inn: kant / 2, ...val }), farg, { kant });

// --- Svansen --------------------------------------------------------------------

/** Svans ur bildens path. Den börjar mitt på ryggen, går ut bakom kroppen och svänger lite framåt mot tippen. */
export function svansBana(d, z = [-18, -13]) {
  const p = bana(d, 5), n = p.length - 1;
  return [[50, 95, -13], [57, 97, -17], ...p.map(([x, y], i) => [x, y, z[0] + ((z[1] - z[0]) * i) / n])];
}
/** limb i art-style.js. bredd = strecket i bilden. */
export const svansUr = (d, farg, bredd = 7) => svans(svansBana(d), bredd / 2, farg, { kant: 2.25, nu: 10, nv: 16 });
export const SVANS = { fast: [50, 95, -13], r: 5 };
