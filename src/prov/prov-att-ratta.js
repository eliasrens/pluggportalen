// ============================================================================
// Prov (#807, epic #802 §1.3 + DEL 5): märket på Prov i menyn ("18 att rätta")
// och delen "Att rätta" överst på Prov → Mina prov (Hem visar samma rader).
// Siffrorna kommer från räknarna på tillfällena (prov-raknare.js) – inga svar-
// eller rättningsdokument läses.
//
// EN fråga per 30 klasser: provTillfallen where classId in [lärarens klasser]
// + where attRatta == true (bara tillfällen med orättade prov – en läsning per
// träff, minst en). Två likhetsvillkor = inget sammansatt index. Svaret cachas i
// sessionen (CACHE_MS) och töms när rättningen, Stäng, Öppna igen eller Radera
// ändrar räknarna, så att märket inte läser om vid varje sidbyte.
// Laddas med import() från menyn (larare-ram/ram.js), Mina prov och Hem –
// aldrig i bootgrafen (#271).
// ============================================================================

import { db } from "../firebase-config.js";
import { collection, getDocs, limit, query, where } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { getClasses } from "../data-classes.js";
import { filterClasses, myRole } from "../teacher-role.js";
import { SAMLING_TILLFALLEN } from "./prov-modell.js";
import { attRattaCache, attRattaRader, rattaHash, summaAttRatta } from "./prov-raknare.js";
import { LAGRING } from "../teacher-hem-logik.js";

export const CACHE_MS = 5 * 60_000;
/** Högst så många tillfällen per fråga (#807 F4): gamla, aldrig färdigrättade prov får inte göra märket dyrt. */
export const MAX_TILLFALLEN = 50;

/**
 * Tillfällena med orättade prov i klasserna (en fråga per 30 klasser, högst
 * MAX_TILLFALLEN var). Listan får `fler = true` om någon fråga slog i taket.
 */
export async function lasAttRattaTillfallen(classIds) {
  const ids = [...new Set(classIds)];
  const delar = [];
  for (let i = 0; i < ids.length; i += 30) delar.push(ids.slice(i, i + 30));
  const snaps = await Promise.all(delar.map((d) =>
    getDocs(query(collection(db, SAMLING_TILLFALLEN), where("classId", "in", d), where("attRatta", "==", true), limit(MAX_TILLFALLEN)))));
  const ut = snaps.flatMap((s) => s.docs.map((d) => ({ id: d.id, ...d.data() })));
  ut.fler = snaps.some((s) => s.size >= MAX_TILLFALLEN);
  return ut;
}

/**
 * Admin: utan klasserna som är dolda på Hem (#807 F3) – samma val (localStorage
 * per lärare), så att märket, Att rätta och Hem säger samma sak.
 */
export function utanDolda(rader, role) {
  let dolda = [];
  try {
    if (role?.admin) dolda = JSON.parse(localStorage.getItem(LAGRING.doldaKlasser(role.uid)) || "[]");
  } catch { /* ingen lagring */ }
  if (!dolda.length) return rader;
  const ut = rader.filter((r) => !dolda.includes(r.classId));
  ut.fler = rader.fler;
  return ut;
}

/**
 * Raderna i "Att rätta" för lärarens klasser (årskurskonto: kontots, admin: alla).
 * @param {{ classes?: object[], role?: object }} [o]  redan lästa klasser/roll (Hem)
 * @returns {Promise<{ id, namn, klass, classId, antal, inlamnade, rattade }[]>}
 */
export async function hamtaAttRatta({ classes, role } = {}) {
  role ||= await myRole();
  const mina = filterClasses(classes || (await getClasses()), role);
  const nyckel = `${role.uid}|${mina.map((c) => c.id).join(",")}`;
  const c = attRattaCache;
  if (!c.lofte || c.nyckel !== nyckel || Date.now() - c.tid > CACHE_MS) {
    c.nyckel = nyckel;
    c.tid = Date.now();
    const lofte = (mina.length ? lasAttRattaTillfallen(mina.map((k) => k.id)) : Promise.resolve([]))
      .then((tf) => {
        const rader = Object.assign(attRattaRader(tf, mina), { fler: !!tf.fler });
        if (c.lofte === lofte) c.rader = rader; // annars ändrades räknarna medan vi läste
        return rader;
      })
      .catch((err) => {
        if (c.lofte === lofte) c.lofte = null;
        throw err;
      });
    c.lofte = lofte;
  }
  return c.lofte;
}

/** Lärarens rader utan Hem-dolda klasser (admin) – märket och Mina prov. Tyst vid fel. */
async function minaRader({ classes, role } = {}) {
  try {
    role ||= await myRole();
    return utanDolda(await hamtaAttRatta({ classes, role }), role);
  } catch {
    return [];
  }
}

/**
 * Märket på Prov i menyn: "18", "50+" när frågan slog i taket, och "" när inget väntar.
 * paPlats = rättningen ändrade räknarna: räkna ur raderna som redan är lästa. Bara när de
 * saknas läses de, med samma fråga som vid ett sidbyte.
 */
export async function provMarke({ paPlats = false, ...o } = {}) {
  const lasta = paPlats && o.role && attRattaCache.rader;
  const rader = lasta ? utanDolda(lasta, o.role) : await minaRader(o);
  const n = summaAttRatta(rader);
  return n ? `${n}${rader.fler ? "+" : ""}` : "";
}

/** "Att rätta" överst på Mina prov (DEL 5). Visas bara när något väntar. */
export async function renderAttRatta(ctx, host) {
  const rader = await minaRader();
  if (!rader.length || !host.isConnected) return;
  const { avsnitt, h, knapp, rader: lista } = await import("../larare-ui/index.js");
  host.replaceChildren(h("section", { class: "uv-del provl-att-ratta" }, avsnitt("Att rätta", `${summaAttRatta(rader)}${rader.fler ? "+" : ""} prov`),
    lista(...rader.map((r) => h("li", { class: "lu-rad provl-ratta-rad" },
      h("span", { class: "lu-vaxer lu-radtext" }, h("span", { class: "lu-radnamn" }, `${r.namn}${r.omprov ? " (omprov)" : ""}`),
        h("span", { class: "lu-svag" }, `${r.klass} · ${r.inlamnade} inlämnade · ${r.rattade} rättade`)),
      h("span", { class: "lu-pagar lu-tal" }, `${r.antal} att rätta`),
      knapp({ text: "Rätta", namn: `Rätta: ${r.namn}, ${r.klass}`, onClick: () => ctx.go(rattaHash(r.id)) })))),
    rader.fler && h("p", { class: "lu-svag" }, `Visar de ${rader.length} första – resten finns under `, h("a", { href: "#/larare/prov/tillfallen", class: "uv-lank" }, "Provtillfällen"), ".")));
}
