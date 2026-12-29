// ============================================================================
// Läxor (#939, spec docs/UTVECKLINGSUPPDRAG_LAXOR.md §5.1, §9): elevens
// bevakare – samma mönster som Prov (prov-watch.js). Laddas DYNAMISKT av ui.js
// (getLaxorVisible) – aldrig i bootgrafen (#271).
//
// Två källor (docs/LAXOR.md, "Nya läxor medan eleven är inne"):
//   • EN lyssnare (onSnapshot) på klassens synliga läxor i fönstret (6 veckor
//     bakåt → "serverns nu − marginal" när bevakningen startar). Den ger
//     ändringar live (läraren arkiverar/ändrar). Gränsen kan aldrig flyttas:
//     SDK:ts frågor går över en långlivad Listen-ström och reglerna prövar
//     synligFran <= request.time mot när strömmen öppnades, så en senare
//     gräns – också vid en omstart av lyssnaren – nekas.
//   • NYA läxor (även schemalagda som blivit synliga) hämtas med ett eget
//     REST-anrop (laxor-rest.js, request.time = nu): synligFran efter förra
//     gränsen, högst FRAGA_MAX. Tom träff = en läsning. Högst var 3:e minut vid
//     sidbyte, var 10:e minut medan fliken syns och när fliken blir synlig igen.
//     Nekas lyssnaren (strömmen var redan gammal när bevakningen startade)
//     hämtar REST-frågan hela fönstret i stället.
// Kvoten (§9) är densamma: en lyssnare + egna bockar för läxor som visas
// (den här veckan och framåt direkt, äldre när "Tidigare läxor" fälls ut).
// PDF:en hämtas aldrig här – bara när eleven öppnar läxan (lxe-pdf.js).
//
// API
//   laxorMenyFor(meId)   → Promise<false | { antal }> (startar bevakningen)
//   laxorForMe(meId)     → Promise<{ laxor, klara, bock(id) }>
//   hamtaBockar(ids)     → Promise (läser de bockar som saknas)
//   hamtaLaxa(id)        → Promise<läxa|null> (ur bevakningen, annars en läsning)
//   sattKlar(laxa, klar) → Promise (elevens Klar!-bock)
//   arKlar(id)           → bool (ur den lästa bocken)
//   markeraSedda(ids)    – läxor eleven sett (ingen "ny läxa"-flash för dem)
//   onLaxorChange(fn)    → fn({ meny, nya: id[], andrat })
//   kopplaMeny({ flash, renderTopbar, getLockGate })
//   stopLaxorWatch()
// ============================================================================

import { db } from "../../firebase-config.js";
import {
  Timestamp, collection, doc, getDoc, limit, onSnapshot, orderBy, query, serverTimestamp, setDoc, where,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { getClasses } from "../../data-classes.js";
import { serverNow, syncServerClock } from "../../data-class-lock.js";
import { arSynlig } from "../veckans-laxor.js";
import {
  FRAGA_MAX, NYA_INTERVALL_MS, NYA_TIMER_MS, behoverBock, fragaGranser, menyInfo, nyaAttFlasha, nyaGranser,
} from "./laxor-elev-logik.js";
import { hamtaRest, hamtaRestLaxa } from "./laxor-rest.js";

const SAMLING = "laxor";

// { meId, classIds, laxor: Map (lyssnaren), extra: Map (REST), bockar: Map, unsub, ready,
//   grans (senast hämtade övre gräns), lyssnarFel, senastKoll, timer, vidSynlig }
let watch = null;
let senastMeny = "false";
const lyssnare = new Set();
const flashade = new Set(); // läxor vars "ny läxa"-flash faktiskt visats i den här sessionen

export function onLaxorChange(fn) {
  lyssnare.add(fn);
  return () => lyssnare.delete(fn);
}

/**
 * Sidomenyn (ui.js getLaxorVisible, en gång): ny läxa → flash, ändrad
 * länk/bubbla → rita om menyn. ui.js skickar in sina funktioner så att den här
 * filen inte importerar menyn tillbaka. En läxa räknas som flashad först när
 * flashen visats – på avatarvalet, läxsidan eller under ett provlås väntar den
 * till nästa sidbyte (laxorMenyFor frågar igen).
 */
export function kopplaMeny({ flash, renderTopbar, getLockGate }) {
  onLaxorChange(async ({ nya, andrat }) => {
    const path = (window.location.hash || "#/").slice(1).split("?")[0];
    if (!path.startsWith("/elev/") || path === "/elev/avatar") return;
    if (andrat) renderTopbar();
    const ids = nya.filter((id) => !flashade.has(id));
    if (!ids.length || path === "/elev/laxor") return;
    ids.forEach((id) => flashade.add(id)); // direkt – två samtidiga anrop flashar inte två gånger
    // Under ett provlås är Läxor stängt (sparrMal) – ingen flash som pekar på en länk som inte finns.
    if ((await getLockGate())?.lock?.mal?.typ === "prov") return void ids.forEach((id) => flashade.delete(id));
    flash("🎒 Du har fått en ny läxa – titta under <b>Läxor</b>.");
  });
}

// --- Sedda läxor (per elev, i webbläsaren) – bara för flashen, aldrig viktigt ---
const seddaNyckel = (meId) => `pp-laxor-sedda:${meId}`;
function lasSedda(meId) {
  try {
    return new Set(JSON.parse(localStorage.getItem(seddaNyckel(meId)) || "[]"));
  } catch {
    return new Set();
  }
}

/** Alla läxor bevakningen känner till: REST-läxorna, med lyssnarens version där den finns. */
const alla = (w) => new Map([...w.extra, ...w.laxor]);

/** Eleven har sett läxorna (läxsidan) – ingen "ny läxa"-flash för dem. */
export function markeraSedda(ids) {
  const w = watch;
  if (!w) return;
  const sedda = lasSedda(w.meId);
  for (const id of ids) sedda.add(id);
  // Bara läxor som fortfarande finns i bevakningen sparas (listan växer aldrig obegränsat).
  const finns = alla(w);
  try { localStorage.setItem(seddaNyckel(w.meId), JSON.stringify([...sedda].filter((id) => finns.has(id)))); } catch {}
}

const klaraIds = (w) => new Set([...w.bockar].filter(([, b]) => b?.klar === true).map(([id]) => id));

function meddela() {
  const w = watch;
  if (!w) return;
  const nu = serverNow();
  const laxor = [...alla(w).values()];
  const klara = klaraIds(w);
  const meny = menyInfo(laxor, klara, nu);
  const nyckel = JSON.stringify(meny);
  const andrat = nyckel !== senastMeny;
  senastMeny = nyckel;
  const info = { meny, nya: nyaAttFlasha(laxor, klara, lasSedda(w.meId), flashade, nu), andrat };
  lyssnare.forEach((fn) => { try { fn(info); } catch (e) { console.warn(e); } });
}

export function stopLaxorWatch() {
  if (!watch) return;
  watch.unsub?.();
  clearInterval(watch.timer);
  document.removeEventListener("visibilitychange", watch.vidSynlig);
  watch = null;
  senastMeny = "false";
}

/** Läs bockarna som saknas (en läsning per läxa, en gång). Fel → räknas som inte klar. */
export async function hamtaBockar(ids) {
  const w = watch;
  if (!w) return;
  const saknas = [...new Set(ids)].filter((id) => !w.bockar.has(id));
  if (!saknas.length) return;
  await Promise.all(saknas.map(async (id) => {
    try {
      const snap = await getDoc(doc(db, SAMLING, id, "elev", w.meId));
      if (watch === w) w.bockar.set(id, snap.exists() ? snap.data() : null);
    } catch (err) {
      console.warn("Läxor: bocken kunde inte läsas", id, err);
      if (watch === w) w.bockar.set(id, null);
    }
  }));
}

const bockarFor = (laxor, nu) => hamtaBockar(laxor.filter((l) => behoverBock(l, nu)).map((l) => l.id));

/** Lyssnaren – startas EN gång per bevakning. Löftet löses vid första svaret eller felet. */
function lyssna(w, fran, till) {
  return new Promise((resolve) => {
    const q = query(collection(db, SAMLING),
      where("classId", "in", w.classIds), where("arkiverad", "==", false),
      where("synligFran", ">", Timestamp.fromMillis(fran)), where("synligFran", "<=", Timestamp.fromMillis(till)),
      orderBy("synligFran", "desc"), limit(FRAGA_MAX));
    w.unsub = onSnapshot(q, async (snap) => {
      if (watch !== w) return resolve();
      w.laxor = new Map(snap.docs.map((d) => [d.id, { id: d.id, ...d.data() }]));
      await bockarFor([...w.laxor.values()], serverNow());
      if (watch !== w) return resolve();
      meddela();
      resolve();
    }, (err) => {
      // Strömmen var äldre än gränsen (eller klockan fel): REST-frågan tar hela fönstret.
      console.warn("Läxor: lyssnaren nekades – hämtar med REST i stället", err?.code || err);
      w.lyssnarFel = true;
      w.unsub = null;
      resolve();
    });
  });
}

/**
 * Hämta läxor som blivit synliga efter förra gränsen (REST, request.time = nu).
 * Fel (offline, nekad) → gränsen står kvar, nästa försök tar samma fönster.
 */
async function kollaNya(w, tvinga = false) {
  if (watch !== w || !w.classIds.length || document.visibilityState === "hidden") return;
  if (!tvinga && Date.now() - w.senastKoll < NYA_INTERVALL_MS) return;
  w.senastKoll = Date.now();
  const g = nyaGranser(w.grans, w.lyssnarFel, serverNow());
  if (!g) return;
  try {
    const nya = await hamtaRest({ classIds: w.classIds, fran: g.fran, till: g.till, max: FRAGA_MAX });
    if (watch !== w) return;
    w.grans = g.till;
    w.lyssnarFel = false; // fönstret före g.till är hämtat
    if (!nya.length) return;
    for (const l of nya) w.extra.set(l.id, l);
    await bockarFor(nya, serverNow());
    if (watch === w) meddela();
  } catch (err) {
    console.warn("Läxor: kunde inte leta efter nya läxor", err?.code || err);
  }
}

/** Starta (eller återanvänd) bevakningen för eleven. */
async function starta(meId) {
  if (!meId) {
    stopLaxorWatch();
    return null;
  }
  if (watch?.meId !== meId) {
    stopLaxorWatch();
    const w = {
      meId, classIds: [], laxor: new Map(), extra: new Map(), bockar: new Map(),
      unsub: null, grans: 0, lyssnarFel: false, senastKoll: 0, timer: null,
    };
    watch = w;
    w.vidSynlig = () => { if (document.visibilityState === "visible") kollaNya(w); };
    w.ready = (async () => {
      // Klockan synkas FÖRE frågan: frågans övre gräns måste ligga före serverns nu (reglerna).
      const [klasser] = await Promise.all([getClasses().catch(() => null), syncServerClock()]);
      if (watch !== w) return;
      if (!klasser) return void (watch = null); // försök igen vid nästa sidbyte
      // "in" tar högst 30 värden – en elev går i långt färre klasser.
      w.classIds = klasser.filter((c) => Array.isArray(c.studentIds) && c.studentIds.includes(meId)).map((c) => c.id).slice(0, 30);
      if (!w.classIds.length) return;
      const { fran, till } = fragaGranser(serverNow());
      w.grans = till;
      w.senastKoll = Date.now();
      // Sidomenyn väntar på svaret – häng aldrig mer än 4 s (offline o.d.).
      await Promise.race([new Promise((r) => setTimeout(r, 4000)), lyssna(w, fran, till)]);
      if (watch === w && w.lyssnarFel) await kollaNya(w, true);
      w.timer = setInterval(() => kollaNya(w, true), NYA_TIMER_MS);
      document.addEventListener("visibilitychange", w.vidSynlig);
    })();
  }
  const w = watch;
  await w.ready;
  return w;
}

/**
 * Menylänken: false (dold) eller { antal } (bubblan). Varje sidbyte letar
 * också efter nya läxor och visar en flash som väntat (t.ex. från avatarvalet).
 */
export async function laxorMenyFor(meId) {
  const w = await starta(meId);
  if (!w) return false;
  kollaNya(w);
  const nu = serverNow();
  const laxor = [...alla(w).values()];
  const meny = menyInfo(laxor, klaraIds(w), nu);
  senastMeny = JSON.stringify(meny);
  if (nyaAttFlasha(laxor, klaraIds(w), lasSedda(w.meId), flashade, nu).length) queueMicrotask(meddela);
  return meny;
}

/** Läxsidan: läxorna ur bevakningen, elevens klara läxor och bocken per läxa. */
export async function laxorForMe(meId) {
  const w = await starta(meId);
  if (!w) return { laxor: [], klara: new Set(), bock: () => null };
  return { laxor: [...alla(w).values()], klara: klaraIds(w), bock: (id) => w.bockar.get(id) ?? null };
}

/**
 * En läxa: ur bevakningen; okänd → leta nya läxor (REST) och sist en läsning
 * av just den läxan (en äldre läxa via länk, eller en som blev synlig för
 * mindre än en minut sedan). Ej synlig/saknas → null.
 *
 * Läsningen går via REST (#941): SDK:ts getDoc går över samma Listen-ström
 * som lyssnaren, och en läxa som blivit synlig efter att strömmen öppnades
 * nekas där ("Läxan finns inte" tills eleven laddar om). Bara om REST-anropet
 * inte når fram (offline o.d.) provas SDK:t.
 */
export async function hamtaLaxa(id) {
  const w = watch;
  if (w && !alla(w).has(id)) await kollaNya(w, true);
  if (w && alla(w).has(id)) return alla(w).get(id);
  let l;
  try {
    l = await hamtaRestLaxa(id);
  } catch (err) {
    if (err?.code === "permission-denied" || err?.code === "not-found") return null; // annan klass, inte synlig än, borttagen
    try {
      const snap = await getDoc(doc(db, SAMLING, id));
      l = snap.exists() ? { id: snap.id, ...snap.data() } : null;
    } catch {
      return null;
    }
  }
  if (!l || !arSynlig(l, serverNow())) return null;
  // En ny läxa i elevens klass: in i bevakningen (listan och bubblan), som REST-frågans läxor.
  if (w && watch === w && w.classIds.includes(l.classId) && !alla(w).has(id)) {
    w.extra.set(id, l);
    queueMicrotask(meddela);
  }
  return l;
}

/**
 * Elevens Klar!-bock (§3 laxor/{id}/elev/{uid}): klar, klarNar, classId,
 * uppdaterad. merge – glos-/tabellresultaten (E) rörs inte.
 */
export async function sattKlar(laxa, klar) {
  const w = watch;
  if (!w) throw new Error("Läxorna är inte laddade.");
  const fore = w.bockar.get(laxa.id) ?? null;
  w.bockar.set(laxa.id, { ...(fore || {}), classId: laxa.classId, klar });
  meddela();
  try {
    await setDoc(doc(db, SAMLING, laxa.id, "elev", w.meId), {
      classId: laxa.classId, klar, klarNar: klar ? serverTimestamp() : null, uppdaterad: serverTimestamp(),
    }, { merge: true });
  } catch (err) {
    if (watch === w) w.bockar.set(laxa.id, fore);
    meddela();
    throw err;
  }
}

/** Har eleven bockat läxan som klar (ur den lästa bocken)? */
export const arKlar = (id) => watch?.bockar.get(id)?.klar === true;
