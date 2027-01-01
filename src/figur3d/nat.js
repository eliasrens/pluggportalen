// ============================================================================
// Figurerna i 3D (#1032): nätet, kulorna, kropparna och rören, som rena tal utan three. Formerna ur bildens paths finns i bildform.js.
//
// Allt mäts i dagens bilds egna mått (viewBox 0 0 100 120, art-style.js), så att punkterna kan tas rakt ur
// SVG-konsten: x åt höger och y nedåt som i bilden, och z mot den som tittar. bygg.js vänder på y och gör meter.
//
// Ett nät är { pos: [[x, y, z] …], tri: [[a, b, c] …] }. Alla former är ett rutnät (u, v) som böjs i rummet.
//
// Den enklare formen på håll är samma recept byggt inne i medDetalj(0.5, …): varje form tar då färre steg. Ett recept
// som bygger ett eget rutnat() frågar antal(steg) i stället för att skriva talet.
// ============================================================================

/** 1, eller mindre medan den enklare formen byggs. */
export let detalj = 1;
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
export const bland = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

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

export const vand = ({ pos, tri }) => ({ pos, tri: tri.map(([a, b, c]) => [c, b, a]) });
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
