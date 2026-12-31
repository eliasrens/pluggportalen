// ============================================================================
// Pluggporten – lärarsidans sökning: vad som passar det läraren skrev (#998)
// ----------------------------------------------------------------------------
// Ren logik utan DOM och utan läsningar (test/larare-sok.test.js):
//   * sokrader(admin) – raderna ur sok-funktioner.js för rollen, med adress, plats och ikon
//   * traffar(…)      – klasserna, eleverna och funktionerna som passar, bäst först
// Varje ord får poäng för det bästa ordet på raden: hela ordet, början av det, en del av det
// eller nästan rätt stavat. Namnet väger tyngre än de andra orden, och en hel fras ("logga in")
// mer än lösa ord. Småord som "jag vill" räknas inte.
// ============================================================================

import { TEACHER_GROUPS, TEACHER_TABS } from "../teacher-shared.js";
import { countLabel, studentCount } from "../teacher-classes-store.js";
import { klassHash } from "../teacher-mina-val.js";
import { FUNKTIONER } from "./sok-funktioner.js";

export const MAX = 8; // så många träffar visas
const MAX_KLASSER = 4;

const SMAORD = new Set(("jag vill ska kan skulle behöver hur gör man vi en ett den det de dem är på för i till av och att med om från min mitt mina " +
  "vår våra vad var vem som få får någon något lite när så ny nytt nya göra finns visa se eleverna eleven elev elever klassen").split(" ").map(rensa));

/** Små bokstäver utan prickar, och bara bokstäver och siffror. "Lösenord!" → "losenord" */
export function rensa(text) {
  return String(text ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
}
const ordUr = (text) => rensa(text).split(" ").filter(Boolean);

/** Antal fel mellan två ord: en bokstav för mycket, för lite, fel, eller två som bytt plats. Olika långa med mer än `tak`: räknas inte ut. */
export function avstand(a, b, tak = 2) {
  if (Math.abs(a.length - b.length) > tak) return tak + 1;
  let forr = [], nu = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const nasta = [i];
    for (let j = 1; j <= b.length; j++) {
      nasta[j] = Math.min(nu[j] + 1, nasta[j - 1] + 1, nu[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) nasta[j] = Math.min(nasta[j], forr[j - 2] + 1);
    }
    [forr, nu] = [nu, nasta];
  }
  return nu[b.length];
}

/** Hur bra det skrivna ordet passar ett ord på raden, 0–1. */
export function ordpoang(q, ord) {
  if (q === ord) return 1;
  if (ord.startsWith(q)) return 0.75 + 0.2 * (q.length / ord.length);
  if (ord.length >= 4 && q.startsWith(ord)) return 0.5 + 0.35 * (ord.length / q.length); // "provet" → "prov"
  if (q.length >= 4 && ord.includes(q)) return 0.6;
  if (q.length < 5 || q[0] !== ord[0]) return 0; // korta ord: "alva" är inte "alla"
  const tak = q.length >= 8 ? 2 : 1;
  const fel = Math.min(avstand(q, ord, tak), ...[-1, 0, 1].map((d) => (ord.length > q.length + d ? avstand(q, ord.slice(0, q.length + d), tak) : tak + 1)));
  return fel <= tak ? 0.72 - 0.12 * fel : 0;
}

/** Det skrivna, uppdelat. Bara småord och siffror ("visa eleverna", "4")? Då räknas de ändå. */
function fraga(text) {
  const alla = ordUr(text), viktiga = alla.filter((o) => !SMAORD.has(o) && !/^\d+$/.test(o));
  return { hel: alla.join(" "), karna: (viktiga.length ? viktiga : alla).join(" "), ord: viktiga.length ? viktiga : alla };
}

const bast = (q, lista) => lista.reduce((b, o) => Math.max(b, ordpoang(q, o)), 0);

/** Poängen för en rad: ordens medel, plus lite extra när hela frasen står där. Över 0 bara om minst hälften av orden passar. */
function radpoang(fr, rad) {
  let summa = rad.arSida && fr.ord.every((o) => bast(o, rad.namnord) > 0.9) ? 0.05 * fr.ord.length : 0, med = 0; // sidan före sakerna på den
  for (const o of fr.ord) {
    const p = Math.max(bast(o, rad.namnord), 0.9 * bast(o, rad.andraord), 0.6 * bast(o, rad.platsord));
    summa += p;
    if (p) med++;
  }
  if (med * 2 < fr.ord.length || !med) return 0;
  const fras = (f) => (rad.fraser[0] === f ? 0.5 : rad.fraser.includes(f) ? 0.35 : rad.fraser[0].startsWith(`${f} `) ? 0.2 : 0);
  const ordagrant = fr.hel !== fr.karna && rad.fraser.includes(fr.hel) ? 0.6 : 0; // "göra ett prov" är mer än "prov"
  return summa / fr.ord.length + Math.max(ordagrant, fras(fr.hel), fras(fr.karna)) + 0.1 * Math.min(1, med / rad.tyngd);
}

const medFraga = (hash, till) => (till ? `${hash}?${till}` : hash);
let sparade = {};
/** Raderna som rollen får hitta. Varje sida är själv en rad, med menyns namn. */
export function sokrader(admin) {
  return (sparade[admin] ||= FUNKTIONER.flatMap(({ key, ord, rader }) => {
    const t = TEACHER_TABS.find((x) => x.key === key), grupp = TEACHER_GROUPS.find((g) => g.key === t.group && g.rubrik !== false)?.label;
    if (t.admin && !admin) return [];
    const sidan = { namn: t.label, till: "", ord: `${t.title}, ${ord}`, plats: grupp || "", arSida: true };
    const plats = [grupp, t.label].filter(Boolean).join(" → ");
    return [sidan, ...rader.filter((r) => !r.roll || (r.roll === "admin") === !!admin).map((r) => ({ ...r, plats }))].map((r) => ({
      ...r, key, grupp: t.group, ikon: t.icon, hash: medFraga(t.hash, r.till), foljerKlass: t.group === "klassen" || key === "laxor",
      namnord: ordUr(r.namn), tyngd: ordUr(r.namn).filter((o) => !SMAORD.has(o)).length || 1, andraord: ordUr(r.ord), platsord: ordUr(plats), fraser: [r.namn, ...r.ord.split(",")].map(rensa).filter(Boolean),
    }));
  }));
}

/** Radens adress. Sidorna som gäller en klass får den i adressen, så att länken visar samma sak i en ny flik. */
export function radHash(rad, klassId) {
  if (!rad.foljerKlass || !klassId) return rad.hash;
  const [vag, q] = rad.hash.split("?");
  return `${vag}?${new URLSearchParams([["klass", klassId], ...new URLSearchParams(q || "")])}`;
}

const namnPa = (c) => c.name || c.id;
/** Det skrivna som ett klassnamn: "visa klass 4b" → "4b". */
const klassnamn = (text) => rensa(text).split(" ").filter((o) => o !== "klass" && !SMAORD.has(o)).join(" ");
/** Nämner läraren en klass ("fokusläge 4B") gäller funktionerna den klassen, och ordet räknas inte. */
function utanKlass(fr, klasser) {
  const klass = klasser.find((c) => fr.ord.includes(rensa(namnPa(c))));
  if (!klass || fr.ord.length < 2) return { fr, klass: null };
  const bort = rensa(namnPa(klass)), utan = (t) => t.split(" ").filter((o) => o !== bort).join(" ");
  const ord = fr.ord.filter((o) => o !== bort);
  return { fr: { hel: utan(fr.hel), karna: utan(fr.karna), ord }, klass };
}

/**
 * Träffarna, bäst först och högst MAX. klasser = lärarens klasser, vald = klassen i menyn (id),
 * elever = [{ id, namn, username, klass }] som redan är lästa.
 * @returns {{typ: string, id: string, namn: string, plats: string, hash: string, ikon: string, grupp: string|null}[]}
 */
export function traffar(text, { admin = false, klasser = [], vald = null, elever = [] } = {}) {
  const alla = fraga(text);
  if (!alla.ord.length) return [];
  const { fr, klass } = utanKlass(alla, klasser), gallerId = klass?.id || vald;
  const ut = [];

  const skrivet = klassnamn(text), sagerKlass = alla.ord.includes("klass");
  let antal = 0;
  for (const c of klasser) {
    const n = klassnamn(namnPa(c)) || rensa(namnPa(c));
    const p = n === skrivet || n === alla.hel ? 2 : skrivet && !skrivet.includes(" ") && n.startsWith(skrivet) ? (sagerKlass ? 1.9 : 1.05) : 0;
    if (!p || (p < 2 && ++antal > MAX_KLASSER)) continue;
    ut.push({ p, typ: "klass", id: `klass:${c.id}`, namn: namnPa(c), plats: `Klassen → Hur går det? · ${countLabel(studentCount(c))}`, hash: klassHash(c.id, "hur"), ikon: "users", grupp: "klassen" });
  }
  for (const e of elever) {
    const namn = ordUr(e.namn), poang = fr.ord.map((o) => Math.max(bast(o, namn), 0.8 * bast(o, ordUr(e.username))));
    if (poang.some((p) => !p)) continue; // alla ord ska passa eleven
    const hel = rensa(e.namn) === fr.hel || namn[0] === fr.hel;
    ut.push({ p: poang.reduce((a, b) => a + b, 0) / poang.length + (hel ? 0.45 : 0.05), typ: "elev", id: `elev:${e.id}`, namn: e.namn || e.username || e.id,
      plats: `${namnPa(e.klass)} · Klassen → Elever`, hash: klassHash(e.klass.id, "elever", { elev: e.id }), ikon: "grad", grupp: "klassen" });
  }
  const adresser = new Map(); // en träff per adress: den som passar bäst
  for (const rad of sokrader(admin)) {
    const p = radpoang(fr, rad), hash = radHash(rad, gallerId);
    if (!p || adresser.get(hash)?.p >= p) continue;
    adresser.set(hash, { p, typ: "funktion", id: `f:${hash}`, namn: rad.namn, plats: [klass && rad.foljerKlass && namnPa(klass), rad.plats].filter(Boolean).join(" · "), hash, ikon: rad.ikon, grupp: rad.grupp });
  }
  // Rader som passar mycket sämre än den bästa är bara i vägen.
  const funktioner = [...adresser.values()], topp = Math.max(0, ...funktioner.map((r) => r.p));
  ut.push(...funktioner.filter((r) => r.p >= 0.6 * topp));
  return ut.sort((a, b) => b.p - a.p).slice(0, MAX).map(({ p, ...r }) => r);
}
