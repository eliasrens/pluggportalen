// ============================================================================
// Figurerna i 3D (#1033): standardkroppen, som de flesta figurerna delar (stdBody, head, pointyEar … i art-style.js).
// Ett recept tar det här och lägger till sina egna kännetecken.
//
// Ytorna (huvud, kropp) är räknade en gång. Allt som bygger former är funktioner, som anropas inne i receptets delar().
// ============================================================================

import { kulHuvud, skapaMatt } from "./fasten.js";
import { bana, fyll, kroppYta, kudde, kulYta, mellan, oval, pa } from "./bildform.js";
import { agg, antal, kryss, langd, oronYta, ror, rutnat, slinga, spetsora, svarvad, utat } from "./nat.js";
import { LINJE, STDKROPP, TUNN, armar, benen, black, del, ritat, svans } from "./delar.js";

export const HUVUD = [[50, 36, 0], [20.5, 20.5, 19.5]];
export const DJUP = 0.82;
export const huvud = kulYta(...HUVUD), kropp = kroppYta(STDKROPP, DJUP);

/** Samma sak på båda sidor: f(−1) till vänster i bilden, f(1) till höger. */
export const par = (f) => [-1, 1].flatMap(f);
/** Något högre yta, så att det som ligger ovanpå en fläck syns. */
export const over = (yta, lyft = 0.5) => (x, y) => yta(x, y) + lyft;

/** Måtten för standardkroppen. Receptet anger det som skiljer. */
export const stdMatt = ({ vila, ...val } = {}) => skapaMatt({
  kropp: { profil: STDKROPP, djup: DJUP },
  huvud: kulHuvud(...HUVUD),
  vila: { armV: 31, armH: 55, ...vila },
  ...val,
});
/** Något som sticker upp genom hatten på båda sidor. fot och spets som till höger i bilden. */
export const stickerPar = (namn, [fx, fy, fz = 0], [sx, sy, sz = 0], r) =>
  par((d) => [{ namn, fot: [50 + d * (fx - 50), fy, fz], spets: [50 + d * (sx - 50), sy, sz], r }]);

/**
 * Det som sticker upp ur huvudet: horn, antenn, tofs, långa öron. Med en hatt på flyttas det ut med hatten och strecket
 * går rent genom den, se genom.js. ut och upp = så mycket längre än på andra, i bildens mått.
 * hattar = { plaggets id: { ut, upp, bak } } för den som ska ligga på en egen plats (hela flytten, bak = in mot nacken, over = höjden där det som är under brättet skärs bort), och
 * false när delen inte syns i dagens bild: då ritas den inte under hatten. gommer(…) ger flera false.
 */
export const uppstick = (delar, val = {}) => delar.map((d) => ({ ...d, uppstick: val }));
export const gommer = (...hattar) => Object.fromEntries(hattar.map((id) => [id, false]));
/** Samma sak för stora öron: de syns bredvid hatten ändå och sitter kvar där de är, men strecket runt dem blir helt. */
export const orubbat = (delar, val = {}) => uppstick(delar, { kvar: true, ...val });

/** Ben, bål, mage och armar. mage: null = ingen. */
export const stdKropp = ({ fot }, pals, mage, { fotter = pals, ben = pals, armfarg = pals, handfarg = armfarg } = {}) => [
  ...benen(fot, fotter, ben),
  del("bal", svarvad(STDKROPP, DJUP, 30), pals),
  ...(mage ? [ritat("bal", pa(fyll(oval(50, 87, 12.5, 13.5, 24), [50, 87], 5), kropp, 0.5), mage, { glod: 0.5 })] : []),
  ...armar(armfarg, { handfarg }),
];
export const stdHuvud = (farg, [mitt, r] = HUVUD) => del("huvud", agg(mitt, r, 28, 16), farg);

// --- Öron ---------------------------------------------------------------------

/** Ett streck med rund genomskärning längs en yta. Det syns också där ytan är brant. sida −1 = på baksidan. */
export function linje(punkter, yta, bredd = LINJE, nv = 10, sida = 1) {
  return black("huvud", ror(punkter.map(([x, y]) => [x, y, sida * yta(x, y)]), bredd / 2, { nu: 6, nv }));
}
/**
 * Strecket där huvudet möter örat: huvudets kontur i bilden, 22 från mitten. Det ligger på örats egen yta, fram och bak.
 * Örats mitt är z = 0. vinklar = var på huvudet örat kan sitta, i grader från hjässan ut åt sidan.
 */
function skarv(yta, dir, [fran, till]) {
  const p = Array.from({ length: 25 }, (_, i) => { const a = ((fran + ((till - fran) * i) / 24) * Math.PI) / 180; return [50 + dir * 22 * Math.sin(a), 36 - 22 * Math.cos(a)]; })
    .filter(([x, y]) => yta(x, y) > 1);
  return [1, -1].map((sida) => linje(p, yta, LINJE - 0.4, 6, sida));
}

const spetsTre = (dir) => { const x = 50 + dir * 14; return [[x - dir * 4.2, 24], [x + dir * 3.9, 5.5], [x + dir * 10, 21]]; };
/** Spetsiga öron, pointyEar i art-style.js. */
export const spetsoron = (farg, inne) => orubbat(par((dir) => {
  const x = 50 + dir * 14, tre = spetsTre(dir), yta = oronYta(...tre, 5, 0);
  return [
    del("huvud", spetsora(...tre, 5, 0), farg),
    ritat("huvud", pa(mellan([[x - dir * 1.5, 19], [x + dir * 4, 8.5]], [[x + dir * 8, 17], [x + dir * 4, 8.5]], 10, 6), yta, 0.7), inne),
    ...skarv(yta, dir, [12, 62]),
  ];
}));
export const SPETSORON = stickerPar("öra", [66.9, 22.5], [67.9, 5.5], 7);

/** Ringen runt ett öra på sidan, på huvudets yta. */
function faste([[cx, cy], [rx, ry, djup]], dir, vrid) {
  const ring = Array.from({ length: 17 }, (_, i) => {
    const a = (i / 16) * 2 * Math.PI;
    const vid = (s) => { const k = Math.sqrt(Math.max(0, 1 - s * s)); return vrid([cx + dir * rx * s, cy + (ry + 1.7) * k * Math.sin(a), (djup + 1.7) * k * Math.cos(a)]); };
    let inne = -1, ute = 1; // hur långt ut längs örat ytan möter huvudet
    for (let n = 0; n < 20; n++) {
      const s = (inne + ute) / 2, p = vid(s), r = HUVUD[0].reduce((sum, c, k) => sum + ((p[k] - c) / HUVUD[1][k]) ** 2, 0);
      if (r < 1) inne = s; else ute = s;
    }
    return vid(ute);
  });
  return black("huvud", ror(ring, 1.7, { nu: 6, nv: 16 }));
}

/**
 * Strecket runt en kula där den sitter fast, så att den har en hel kontur från alla håll. axel = riktningen rakt ut, med
 * längden 1. ute(p) > 0 när punkten är utanför det som kulan sitter i.
 */
export function fastring(led, c, r, axel, ute, bredd = 1.8, steg = 14) {
  const nv = antal(steg, 8);
  const s = kryss(axel, Math.abs(axel[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]), u = s.map((v) => v / langd(s)), w = kryss(axel, u);
  const ring = Array.from({ length: nv + 1 }, (_, i) => {
    const a = (i / nv) * 2 * Math.PI, vid = (b) => c.map((v, k) => v + r * (Math.cos(b) * axel[k] + Math.sin(b) * (Math.cos(a) * u[k] + Math.sin(a) * w[k])));
    let fri = 0, inne = Math.PI;
    for (let n = 0; n < 14; n++) { const b = (fri + inne) / 2; if (ute(vid(b)) > 0) fri = b; else inne = b; }
    return vid(fri);
  });
  return black(led, slinga(ring, bredd / 2));
}
/**
 * Ull eller taggbotten över hjässan och nacken: huvudets kula en bit utanpå, ner till en jämn kant. lut = grader som
 * mitten lutar upp från rakt bakåt. fram och ner = grader från mitten till kanten i pannan och under nacken.
 */
export function kalott(farg, { lut = 35, fram = 88, ner = 125, lyft = 0.6 } = {}) {
  const [c, r] = HUVUD, l = (lut * Math.PI) / 180, axel = [0, -Math.sin(l), -Math.cos(l)], upp = [0, -Math.cos(l), Math.sin(l)];
  return ritat("huvud", utat(rutnat(antal(28, 14), antal(10, 6), (u, v) => {
    const a = u * 2 * Math.PI, b = (v * (fram + (ner - fram) * Math.max(0, -Math.sin(a)) ** 4) * Math.PI) / 180, k = [Math.sin(b) * Math.cos(a), 0, 0].map((x, i) => x + Math.cos(b) * axel[i] + Math.sin(b) * Math.sin(a) * upp[i]);
    return k.map((x, i) => c[i] + (r[i] + lyft) * x);
  })), farg);
}

/**
 * Öra som är en oval i bilden. inne = [färg, rx, ry] eller null. sidan = örat sitter på sidan: strecket går runt hela
 * örat där det sitter fast, så att det har en hel kontur också rakt från sidan. hang = grader som örats spets hänger ner.
 */
export function ovaltOra([x, y], [rx, ry], farg, inne, { djup = 4, inX = x, sidan = false, hang = 0 } = {}) {
  const form = [[x, y, 0], [rx - LINJE / 2, ry - LINJE / 2, djup]], yta = kulYta(...form), dir = Math.sign(x - 50);
  const c = Math.cos((hang * Math.PI) / 180), s = dir * Math.sin((hang * Math.PI) / 180);
  const vrid = (p) => (hang ? [x + (p[0] - x) * c - (p[1] - y) * s, y + (p[0] - x) * s + (p[1] - y) * c, p[2]] : p);
  const oval3 = agg(...form, 18, 10);
  return [
    del("huvud", { pos: oval3.pos.map(vrid), tri: oval3.tri }, farg),
    ...(inne ? [ritat("huvud", pa(fyll(oval(inX, y, inne[1], inne[2], 16), [inX, y], 3), yta, 0.4), inne[0])] : []),
    ...(sidan ? [faste(form, dir, vrid)] : skarv(yta, dir, [0, 150])),
  ];
}
/** Runda öron på huvudet, roundEar i art-style.js. */
export const rundaOron = (farg, inne, r = 8.5, val = {}) => orubbat(par((d) => ovaltOra([50 + d * 15, 17], [r, r], farg, [inne, r * 0.55, r * 0.55])), { hattar: { strahatt: { ut: -1, upp: -2.5, over: 21.5 } }, ...val });
export const rundaSticker = (r = 8.5) => stickerPar("öra", [65, 17], [65, 17 - r], r);

// --- Ansiktet -----------------------------------------------------------------

/**
 * Måtten för ett nosparti: bildens mitt y och radier, och hur långt fram det når. Ytan är kulYta(...svaret). Bulan börjar
 * så djupt inne i huvudet att konturen bara syns från sidan, för i bilden har nospartiet ingen.
 */
export function nosmatt(y, rx, ry, spets, yta = huvud) {
  const z = yta(50, y + ry + 2.2) - 0.8;
  return [[50, y, z], [rx * 1.08, ry, spets - z]];
}
export function nosparti(nos, farg, val = {}) {
  const { pos, tri } = agg(...nos, 18, 12), bak = nos[0][2] - 3; // platt baktill, så att bulan inte når ut i nacken
  return del("huvud", { tri, pos: pos.map(([x, y, z]) => [x, y, Math.max(z, bak)]) }, farg, { kant: 1.7, glod: 0.6, ...val });
}
export const nos = (yta, y, farg, rx = 3.2, ry = 2.5, djup = 2.4) => del("huvud", agg([50, y, yta(50, y) + 0.2], [rx, ry, djup], 12, 8), farg, { kant: 0, glod: 0.5 });
/** Ett streck i ansiktet, till exempel munnen. */
export const drag = (d, yta, bredd = LINJE) => linje(bana(d, 8), over(yta, 0.2), bredd);
/** Fler punkter på varje rak bit, så att hörnen förblir vassa i ett streck. */
export const tat = (p, n = 3) => p.flatMap((q, i) => (i ? Array.from({ length: n }, (_, k) => p[i - 1].map((v, j) => v + ((q[j] - v) * (k + 1)) / n)) : [q]));
/** smile i art-style.js. */
export const leende = (yta, y, w) => drag(`M${50 - w} ${y} Q50 ${y + w} ${50 + w} ${y}`, yta);
/** laugh i art-style.js: en öppen mun som sitter under nosen och lutar in mot halsen. */
export function skratt(yta, y, w) {
  const fram = yta(50, y), plan = (x, v) => fram - 1.3 * (v - y) - 0.09 * (x - 50) ** 2, t = w * 0.45;
  const mun = `M${50 - w} ${y} Q50 ${y + w * 1.5} ${50 + w} ${y} L50 ${y} L${50 - w} ${y}`;
  const gap = kudde(mun, [50, y + w * 0.35], { z: plan, fram: 0.8, bak: 8, inn: 0 });
  return [
    ritat("huvud", gap, "#7C4A57"),
    ritat("huvud", pa(fyll(bana(`M${50 - t} ${y + w * 0.5} Q50 ${y + w * 1.05} ${50 + t} ${y + w * 0.5} L${50 - t} ${y + w * 0.5}`, 6), [50, y + w * 0.62], 2), gap.yta, 0.35), "#FF9AA6"),
    linje(bana(mun, 8), over(plan, 0.6), LINJE, 18),
  ];
}
/** Morrhår: från kinden ut i luften och bakåt, så att de syns också från sidan. */
export const morrhar = (dir, y0, y1) =>
  black("huvud", ror([[50 + dir * 16, y0, huvud(50 + dir * 16, y0) - 0.3], [50 + dir * 21, (y0 + y1) / 2, 8], [50 + dir * 26, y1, 0]], TUNN / 2, { nu: 6, nv: 4 }));

/** En fläck ur en sluten path i bilden. Hela kanten måste synas från mitten. sida −1 = på baksidan. */
export const flack = (led, d, mitt, yta, farg, { lyft = 0.45, sida = 1, ringar = 4, steg = 8, ...val } = {}) =>
  ritat(led, pa(fyll(bana(d, steg), mitt, ringar), yta, lyft, sida), farg, { glod: 0.5, ...val });
export const prick = (led, x, y, r, yta, farg, ry = r) => ritat(led, pa(fyll(oval(x, y, r, ry, 16), [x, y], r > 5 ? 5 : 2), yta, 0.5), farg, { glod: farg === "#ffffff" ? 0.7 : 0.5 });

/** Horn, man, skägg, vinge: en kudde ur bildens path. ut = hur långt framåt konturen är flyttad. */
export const form = (led, d, mitt, farg, { kant = LINJE, ut = 0, glod = 0, ...val } = {}) => del(led, kudde(d, mitt, { inn: kant / 2, ...val }), farg, { kant, fram: ut, glod });

// --- Svansen --------------------------------------------------------------------

/** Svans ur bildens path. Den börjar mitt på ryggen, går ut bakom kroppen och svänger lite framåt mot tippen. */
export function svansBana(d, z = [-18, -13]) {
  const p = bana(d, 5), n = p.length - 1;
  return [[50, 95, -13], [57, 97, -17], ...p.map(([x, y], i) => [x, y, z[0] + ((z[1] - z[0]) * i) / n])];
}
/** limb i art-style.js. bredd = strecket i bilden. */
export const svansUr = (d, farg, bredd = 7, nv = 16) => svans(svansBana(d), bredd / 2, farg, { kant: 2.25, nu: 10, nv });
export const SVANS = { fast: [50, 95, -13], r: 5 };
