// ============================================================================
// Figurerna i 3D (#1032): formerna, som rena tal utan three.
//
// Allt mäts i dagens bilds egna mått (viewBox 0 0 100 120, art-style.js), så att punkterna kan tas rakt ur
// SVG-konsten: x åt höger och y nedåt som i bilden, och z mot den som tittar. bygg.js vänder på y och gör meter.
//
// Ett nät är { pos: [[x, y, z] …], tri: [[a, b, c] …] }. Alla former är ett rutnät (u, v) som böjs i rummet.
//
// Den enklare formen på håll är samma recept byggt inne i medDetalj(0.5, …): varje form tar då färre steg. Ett recept
// som bygger ett eget rutnat() frågar antal(steg) i stället för att skriva talet.
// ============================================================================

let detalj = 1;
/** Kör bygg() med färre steg i alla former. Bara det som byggs direkt i bygg() påverkas. */
export function medDetalj(del, bygg) {
  const forra = detalj;
  detalj = del;
  try { return bygg(); } finally { detalj = forra; }
}
/** Antal steg i en form, lägst `minst` när formen är enklare. */
export const antal = (n, minst = 3) => (detalj === 1 ? n : Math.min(n, Math.max(minst, Math.round(n * detalj))));

export const klam = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mjuk = (a, b, v) => { const t = klam((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const bland = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

/** Rutnät med nu × nv rutor. f(u, v) → [x, y, z], u och v går från 0 till 1. Rutor utan yta hoppas över. */
export function rutnat(nu, nv, f) {
  const pos = [], tri = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) pos.push(f(i / nu, j / nv, i, j));
  const lika = (a, b) => pos[a].every((v, i) => Math.abs(v - pos[b][i]) < 1e-5);
  const ny = (a, b, c) => { if (!lika(a, b) && !lika(b, c) && !lika(a, c)) tri.push([a, b, c]); };
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = j * (nu + 1) + i, c = a + nu + 1;
    ny(a, a + 1, c + 1);
    ny(a, c + 1, c);
  }
  return { pos, tri };
}

const vand = ({ pos, tri }) => ({ pos, tri: tri.map(([a, b, c]) => [c, b, a]) });
export const kryss = ([ax, ay, az], [bx, by, bz]) => [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];
export const minus = (a, b) => a.map((v, i) => v - b[i]);
export const langd = (a) => Math.hypot(...a) || 1;

/** Vänder en sluten form så att utsidan är utåt. */
export function utat(n) {
  // Räknat från mitten, så att det stämmer också för en form som är öppen i ena änden (öronen, näbben).
  const mitt = [0, 1, 2].map((i) => n.pos.reduce((s, p) => s + p[i], 0) / n.pos.length);
  let volym = 0;
  for (const t of n.tri) {
    const [a, b, c] = t.map((i) => minus(n.pos[i], mitt)), k = kryss(b, c);
    volym += a.reduce((s, v, i) => s + v * k[i], 0);
  }
  return volym < 0 ? vand(n) : n;
}

/** Mjuka normaler. Hörn på samma plats delar normal, så att det inte syns någon söm. */
export function normaler({ pos, tri }) {
  const nyckel = pos.map((p) => p.map((v) => Math.round(v * 1e3)).join()), summa = new Map();
  for (const t of tri) {
    const n = kryss(minus(pos[t[1]], pos[t[0]]), minus(pos[t[2]], pos[t[0]]));
    for (const h of new Set(t.map((i) => nyckel[i]))) {
      const s = summa.get(h) ?? [0, 0, 0];
      summa.set(h, s.map((v, i) => v + n[i]));
    }
  }
  return nyckel.map((k) => { const n = summa.get(k) ?? [0, 0, 1], l = langd(n); return n.map((v) => v / l); });
}

// --- Kroppar ----------------------------------------------------------------

/** Ellipsoid. c = mitten, r = [rx, ry, rz] */
export const agg = (c, r, nu = 16, nv = 10) => utat(rutnat(antal(nu, 6), antal(nv, 4), (u, v) => {
  const a = u * 2 * Math.PI, b = v * Math.PI;
  return [c[0] + r[0] * Math.sin(b) * Math.cos(a), c[1] - r[1] * Math.cos(b), c[2] + r[2] * Math.sin(b) * Math.sin(a)];
}));

/** Svarvad kropp. profil = [[radie, y] …] uppifrån och ner, djup = hur tjock den är mot sin bredd. */
export function svarvad(profil, djup = 1, nu = 24) {
  const sist = profil.length - 1, nv = antal(sist, 8);
  return utat(rutnat(antal(nu, 10), nv, (u, v) => {
    const a = u * 2 * Math.PI, [r, y] = profil[Math.round(v * sist)];
    return [50 + r * Math.cos(a), y, r * djup * Math.sin(a)];
  }));
}

/** Kroppens radie på höjden y, ur samma profil. */
export function radieVid(profil, y) {
  for (let i = 1; i < profil.length; i++) {
    const [r0, y0] = profil[i - 1], [r1, y1] = profil[i];
    if (y <= y1) return y < y0 ? r0 : r0 + ((r1 - r0) * (y - y0)) / (y1 - y0 || 1);
  }
  return 0;
}

/** Mjuk kurva genom punkterna (Catmull-Rom). */
export function kurva(p, t) {
  const n = p.length - 1, i = Math.min(n - 1, Math.floor(t * n)), s = t * n - i;
  const [a, b, c, d] = [p[Math.max(0, i - 1)], p[i], p[i + 1], p[Math.min(n, i + 2)]];
  return b.map((_, k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * s + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * s * s
    + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * s ** 3));
}

/**
 * Rör med runda ändar längs punkterna. radie = tal eller t → tal.
 * val: nu sidor, nv steg, platt [bredd, djup] gör röret platt, fran/till ritar en bit av röret,
 * tagg = hur långt snittet vid fran/till går i zickzack.
 */
export function ror(punkter, radie, { nu: sidor = 10, nv: steg = 12, fran = 0, till = 1, tagg = 0, platt = [1, 1] } = {}) {
  const halva = antal(sidor, 5), nu = tagg ? halva + (halva % 2) : halva, nv = antal(steg, 3); // taggarna behöver ett jämnt antal sidor
  const r = typeof radie === "function" ? radie : () => radie;
  // Riktningen följer med längs kurvan, så att röret inte vrider sig.
  const N = 48, ramar = [];
  let sida = [0, 0, 1];
  for (let i = 0; i <= N; i++) {
    const t = i / N, d = minus(kurva(punkter, Math.min(1, t + 0.01)), kurva(punkter, Math.max(0, t - 0.01))), l = langd(d), rikt = d.map((v) => v / l);
    if (!i && Math.abs(rikt[2]) > 0.99999) sida = [0, 1, 0]; // ett rör som börjar rakt bakåt
    const over = sida.reduce((s, v, k) => s + v * rikt[k], 0);
    sida = sida.map((v, k) => v - over * rikt[k]);
    const ls = langd(sida);
    sida = sida.map((v) => v / ls);
    ramar.push([rikt, sida, kryss(rikt, sida)]);
  }
  const runt = (t, a, krymp = 1, ut = 0) => {
    const [rikt, s, k] = ramar[Math.round(klam(t) * N)], p = kurva(punkter, klam(t)), R = r(klam(t));
    return p.map((v, i) => v + R * krymp * (platt[1] * s[i] * Math.cos(a) + platt[0] * k[i] * Math.sin(a)) + rikt[i] * R * ut);
  };
  const KUPOL = antal(3, 2); // extra varv i varje rund ände
  const varv = [];
  if (fran === 0) for (let k = 0; k < KUPOL; k++) { const b = (k / KUPOL) * (Math.PI / 2); varv.push([0, Math.sin(b), -Math.cos(b)]); }
  for (let j = 0; j <= nv; j++) varv.push([fran + ((till - fran) * j) / nv, 1, 0]);
  if (till === 1) for (let k = KUPOL - 1; k >= 0; k--) { const b = (k / KUPOL) * (Math.PI / 2); varv.push([1, Math.sin(b), Math.cos(b)]); }
  return utat(rutnat(nu, varv.length - 1, (u, _v, i, j) => {
    const [t, krymp, ut] = varv[j], zick = i % 2 ? tagg : -tagg;
    const snitt = (fran > 0 && t === fran) || (till < 1 && t === till);
    return runt(t + (snitt ? zick : 0), u * 2 * Math.PI, krymp, ut);
  }));
}

/** Ett rör som går runt och möter sig självt. Den sista punkten är den första. */
export function slinga(p, r, sidor = 5) {
  const N = p.length - 1, mitt = [0, 1, 2].map((k) => p.slice(1).reduce((s, q) => s + q[k], 0) / N);
  const ramar = p.map((q, i) => {
    const t = minus(p[(i + 1) % N], p[(i + N - 1) % N]), ut = kryss(t, kryss(minus(q, mitt), t)), k = kryss(t, ut);
    return [ut, k].map((v) => { const l = langd(v); return v.map((x) => x / l); });
  });
  return utat(rutnat(antal(sidor, 4), N, (u, _v, _i, j) => {
    const a = u * 2 * Math.PI, [ut, k] = ramar[j];
    return p[j].map((v, i) => v + r * (Math.cos(a) * ut[i] + Math.sin(a) * k[i]));
  }));
}

/** Spetsigt öra ur bildens triangel: a och b vid huvudet, spetsen upptill. Runt i genomskärning. */
export function spetsora(a, spets, b, djup, z, sidor = 14, steg = 8) {
  const nu = antal(sidor, 6), nv = antal(steg, 4);
  const rad = (v) => {
    const t = Math.min(v, 0.93); // rund topp
    const v0 = bland(a, spets, t), v1 = bland(b, spets, t);
    return { mitt: bland(v0, v1, 0.5), halv: minus(v1, v0).map((q) => q / 2), d: djup * (1 - t) ** 0.8 };
  };
  // Botten är stängd, så att konturen går runt hela örat. Toppen är rundad i två steg.
  const varv = [[0, 0, 0], ...Array.from({ length: nv + 1 }, (_, j) => [j / nv, 1, 0]), [1, 0.7, 0.5], [1, 0, 0.9]];
  return utat(rutnat(nu, varv.length - 1, (u, _v, _i, j) => {
    const [t, k, topp] = varv[j], { mitt, halv, d } = rad(t), w = u * 2 * Math.PI;
    return [mitt[0] + halv[0] * Math.cos(w) * k, mitt[1] + halv[1] * Math.cos(w) * k - topp, z + d * Math.sin(w) * k];
  }));
}
/** Örats yta mot den som tittar, till dekaler. */
export const oronYta = (a, spets, b, djup, z) => (x, y) => {
  const mittbas = bland(a, b, 0.5), t = klam((mittbas[1] - y) / (mittbas[1] - spets[1]), 0, 0.93);
  const v0 = bland(a, spets, t), v1 = bland(b, spets, t), halv = Math.abs(v1[0] - v0[0]) / 2 || 1, m = (v0[0] + v1[0]) / 2;
  return z + djup * (1 - t) ** 0.8 * Math.sqrt(Math.max(0, 1 - ((x - m) / halv) ** 2));
};

// --- Dekaler: bildens platta former, lagda på en yta z = yta(x, y) ------------

/** Utanför kulan svarar ytan med mittens djup. ytan.tat svarar 0 där. */
export function kulYta([cx, cy, cz], [rx, ry, rz]) {
  const inne = (x, y) => 1 - ((x - cx) / rx) ** 2 - ((y - cy) / ry) ** 2, yta = (x, y) => cz + rz * Math.sqrt(Math.max(0, inne(x, y)));
  return Object.assign(yta, { tat: (x, y) => (inne(x, y) > 0 ? yta(x, y) : 0) });
}
export const kroppYta = (profil, djup) => (x, y) => djup * Math.sqrt(Math.max(0, radieVid(profil, y) ** 2 - (x - 50) ** 2));
export const hogst = (...ytor) => Object.assign((x, y) => Math.max(...ytor.map((f) => f(x, y))), { tat: (x, y) => Math.max(...ytor.map((f) => (f.tat ?? f)(x, y))) });
/** Ytan med en rund buckla ovanpå, till ögonen. */
export const buckla = (yta, cx, cy, r, h) => (x, y) => yta(x, y) + h * Math.sqrt(Math.max(0, 1 - ((x - cx) ** 2 + (y - cy) ** 2) / r ** 2));

/**
 * Lika många steg åt sidan, men längs ytan i stället för rakt in i bilden. Då behåller en form ute på kinden sin
 * bredd också från sidan. (cx, _) är formens mitt.
 */
export const langsYtan = (nat, yta, cx) => ({ tri: nat.tri, pos: nat.pos.map(([x, y]) => {
  const N = 12, steg = (x - cx) / N;
  let X = cx;
  for (let i = 0; i < N; i++) X += steg / Math.hypot(1, (yta(X + 0.05, y) - yta(X - 0.05, y)) / 0.1);
  return [X, y];
}) });

/** Lägger ett platt nät [x, y] på ytan. sida −1 = på baksidan. */
export function pa(nat, yta, lyft = 0.3, sida = 1) {
  const ut = detalj === 1 ? lyft : 2 * lyft; // stora trianglar skär annars ner i ytan
  const n = { pos: nat.pos.map(([x, y]) => [x, y, sida * (yta(x, y) + ut)]), tri: nat.tri };
  const z = normaler(n).reduce((s, v) => s + v[2], 0);
  return z * sida < 0 ? vand(n) : n;
}

/** Punkterna längs en SVG-path med M, L, Q, C och Z (stora bokstäver), n per kurva. */
export function bana(d, steg = 8) {
  const ut = [], n = antal(steg, 3);
  for (const [, kod, rest] of d.matchAll(/([MLQCZ])([^MLQCZ]*)/g)) {
    const tal = (rest.match(/-?\d*\.?\d+/g) ?? []).map(Number), tar = { M: 2, L: 2, Q: 4, C: 6 }[kod];
    for (let i = 0; tar && i < tal.length; i += tar) {
      const p = [];
      for (let k = i; k < i + tar; k += 2) p.push([tal[k], tal[k + 1]]);
      if (tar === 2) { ut.push(p[0]); continue; }
      const alla = [ut.at(-1), ...p];
      for (let s = 1; s <= n; s++) {
        let q = alla;
        while (q.length > 1) q = q.slice(1).map((b, k) => bland(q[k], b, s / n));
        ut.push(q[0]);
      }
    }
  }
  return ut;
}
export function oval(cx, cy, rx, ry = rx, steg = 20) {
  const n = antal(steg, 8);
  return Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * 2 * Math.PI; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; });
}

/** Fylld form: ringar från mitten ut till kanten. Hela kanten måste synas från mitten. */
export const fyll = (kant, [mx, my], ringar = 3) => rutnat(kant.length - 1, antal(ringar, 2), (_u, v, i) => [mx + (kant[i][0] - mx) * v, my + (kant[i][1] - my) * v]);

/** Fylld form mellan två linjer, till exempel en skära. */
export function mellan(over, under, n = 16, m = 3) {
  const vid = (p, t) => { const s = t * (p.length - 1), i = Math.min(p.length - 2, Math.floor(s)); return bland(p[i], p[i + 1], s - i); };
  return rutnat(antal(n, 5), antal(m, 1), (u, v) => bland(vid(over, u), vid(under, u), v));
}

/** Penseldrag med runda ändar längs punkterna. */
export function streck(p, bredd) {
  const h = bredd / 2, rad = [];
  const rikt = (i) => { const d = minus(p[Math.min(p.length - 1, i + 1)], p[Math.max(0, i - 1)]), l = langd(d); return d.map((v) => v / l); };
  const runt = detalj === 1 ? [90, 60, 30] : [90, 45];
  for (const a of runt) rad.push([0, -Math.sin((a * Math.PI) / 180), Math.cos((a * Math.PI) / 180)]);
  p.forEach((_, i) => rad.push([i, 0, 1]));
  for (const a of [...runt].reverse()) rad.push([p.length - 1, Math.sin((a * Math.PI) / 180), Math.cos((a * Math.PI) / 180)]);
  return rutnat(2, rad.length - 1, (u, _v, _i, j) => {
    const [i, ut, w] = rad[j], [dx, dy] = rikt(i), s = (u * 2 - 1) * w * h;
    return [p[i][0] + dx * ut * h - dy * s, p[i][1] + dy * ut * h + dx * s];
  });
}

/** En sluten kant, `inn` innanför bildens. Spetsarna flyttas lite mer, så att konturen blir lika lång som bildens. */
export function innanfor(kant, inn) {
  const p = kant.filter(([x, y], i) => { const [a, b] = kant[(i + 1) % kant.length]; return Math.hypot(a - x, b - y) > 1e-3; });
  const yta = p.reduce((s, [x, y], i) => { const [a, b] = p[(i + 1) % p.length]; return s + x * b - a * y; }, 0), hall = Math.sign(yta);
  return p.map((q, i) => {
    const ut = [p[(i + p.length - 1) % p.length], p[(i + 1) % p.length]].map((g, k) => {
      const d = k ? minus(g, q) : minus(q, g), l = langd(d);
      return [(d[1] / l) * hall, (-d[0] / l) * hall];
    });
    const m = [ut[0][0] + ut[1][0], ut[0][1] + ut[1][1]], l = langd(m), lang = Math.min(1.7, 2 / l);
    return q.map((v, k) => v - (m[k] / l) * inn * lang);
  });
}

/**
 * I trånga hörn viker sig kanten när den flyttas inåt, och då vänds trianglarna. Här blir den det innersta som syns från mitten, åt varje
 * håll. Spetsarna och hacken är alltid kvar. Andra punkter som ligger nästan i samma håll faller bort, för trianglarna där blir flisor.
 */
function utanVeck(p, mitt) {
  const kant = p.map((q, i) => [minus(q, mitt), minus(p[(i + 1) % p.length], q)]);
  /** Avståndet till kanten i hållet v. */
  const ut = (v) => {
    const c = Math.cos(v), s = Math.sin(v);
    let r = Infinity;
    for (const [[ax, ay], [ex, ey]] of kant) {
      const nam = c * ey - s * ex, w = (ax * s - ay * c) / nam, t = (ax * ey - ay * ex) / nam;
      if (Math.abs(nam) > 1e-9 && t > 0.5 && w >= -1e-6 && w <= 1 + 1e-6) r = Math.min(r, t);
    }
    return r;
  };
  const vinkel = (v) => Math.atan2(Math.sin(v), Math.cos(v)), horn = [], annat = [];
  kant.forEach(([[x, y], e], i) => {
    const [, f] = kant[(i + p.length - 1) % p.length], v = Math.atan2(y, x), sprang = Math.abs(Math.atan2(f[0] * e[1] - f[1] * e[0], f[0] * e[0] + f[1] * e[1])) > 0.6;
    if (!sprang) return annat.push(v);
    // Ett hörn som är skymt från mitten ersätts av den punkt på kanten som syns och ligger närmast.
    const fran = (w) => { const r = ut(w); return Math.hypot(r * Math.cos(w) - x, r * Math.sin(w) - y); };
    horn.push(Array.from({ length: 41 }, (_, k) => v + (k - 20) * 0.01).reduce((m, w) => (fran(w) < fran(m) - 0.05 ? w : m), v));
  });
  const kvar = [];
  for (const [lista, glapp] of [[horn, 0.025], [annat, 0.06]]) for (const v of lista) if (kvar.every((k) => Math.abs(vinkel(v - k)) > glapp)) kvar.push(vinkel(v));
  return kvar.sort((a, b) => a - b).map((v) => { const r = ut(v); return [mitt[0] + r * Math.cos(v), mitt[1] + r * Math.sin(v)]; });
}

/**
 * En kudde ur en sluten form i bilden: kanten är bildens och mitten buktar ut `fram` framåt och `bak` bakåt från
 * höjden z. Hela kanten måste synas från mitten. jamn över 1 = platt i mitten,
 * rund bara vid kanten och utan veck i trånga hörn: för vingar. Svarar också med yta(x, y), framsidan, till det som ritas på den.
 */
export function kudde(d, mitt, { z = 0, fram = 4, bak = fram, inn = 1.5, steg = 6, varv = 3, jamn = 1 } = {}) {
  const inat = innanfor(bana(d, steg), inn), kant = jamn > 1 ? utanVeck(inat, mitt) : inat, n = antal(varv, 2), hojd = typeof z === "function" ? z : () => z;
  kant.push(kant[0]);
  const nat = utat(rutnat(kant.length - 1, 2 * n, (_u, v, i) => {
    const b = v * Math.PI, [x, y] = kant[i].map((k, j) => mitt[j] + (k - mitt[j]) * Math.sin(b));
    return [x, y, hojd(x, y) + (v < 0.5 ? fram : bak) * klam(jamn * Math.cos(b), -1, 1)];
  }));
  const yta = (x, y) => {
    const dx = x - mitt[0], dy = y - mitt[1];
    let t = 1; // hur långt ut mot kanten punkten ligger
    for (let i = 0; i + 1 < kant.length; i++) {
      const [ax, ay] = minus(kant[i], mitt), [ex, ey] = minus(kant[i + 1], kant[i]), nam = dx * ey - dy * ex;
      if (Math.abs(nam) < 1e-9) continue;
      const s = (ax * ey - ay * ex) / nam, w = (ax * dy - ay * dx) / nam;
      if (s > 0 && w >= -1e-6 && w <= 1 + 1e-6) t = Math.min(1, 1 / s);
    }
    return hojd(x, y) + fram * klam(jamn * Math.sqrt(1 - (dx || dy ? t : 0) ** 2));
  };
  return { ...nat, yta };
}

/**
 * En kudde mellan två linjer, för former som inte går att se hela från en punkt: mustasch, skägg, månskära. Tjockast mitt
 * emellan dem. inn = så långt innanför linjerna. Svarar med yta(x, y) för former där linjerna går från vänster till höger.
 */
export function strimma(over, under, { z = 0, fram = 2, bak = fram, inn = 0, nu: langs = 24, nv: runt = 10 } = {}) {
  const hojd = typeof z === "function" ? z : () => z, vid = (p, t) => { const s = t * (p.length - 1), i = Math.min(p.length - 2, Math.floor(s)); return bland(p[i], p[i + 1], s - i); };
  const nu = antal(langs, 8), nv = 2 * antal(Math.round(runt / 2), 3);
  const smalt = (u) => { const a = vid(over, u), b = vid(under, u), l = Math.hypot(b[0] - a[0], b[1] - a[1]); return { a, b, k: Math.max(0.12, 1 - (2 * inn) / (l || 1)), tjock: klam(l / 2) }; };
  const nat = utat(rutnat(nu, nv, (u, v) => {
    const { a, b, k, tjock } = smalt(u), w = v * 2 * Math.PI, [x, y] = bland(a, b, 0.5 - (k / 2) * Math.cos(w)), h = Math.sin(w);
    return [x, y, hojd(x, y) + tjock * (h > 0 ? fram : bak) * Math.sign(h) * Math.abs(h) ** 0.8];
  }));
  const yta = (x, y) => {
    const vidX = (p) => { const i = Math.max(1, p.findIndex(([q]) => q >= x)), [[x0, y0], [x1, y1]] = [p[i - 1], p[i]]; return y0 + (y1 - y0) * klam((x - x0) / (x1 - x0 || 1)); };
    const a = vidX(over), b = vidX(under), t = klam((y - a) / (b - a || 1));
    return hojd(x, y) + fram * (2 * Math.sqrt(t * (1 - t))) ** 0.8;
  };
  return { ...nat, yta };
}
