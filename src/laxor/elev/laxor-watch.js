// ============================================================================
// Läxor (#939, spec docs/UTVECKLINGSUPPDRAG_LAXOR.md §5.1, §9): elevens
// bevakare – samma mönster som Prov (prov-watch.js). Laddas DYNAMISKT av ui.js
// (getLaxorVisible) – aldrig i bootgrafen (#271).
//
// Kvoten (§9):
//   • EN lyssnare: klassens synliga läxor, synligFran inom de senaste
//     FRAGA_VECKOR veckorna, högst FRAGA_MAX. Reglerna kräver villkoren
//     classId, arkiverad == false och synligFran <= nu (docs/LAXOR.md) – den
//     övre gränsen ligger KLOCK_MARGINAL_MS före nu och flyttas inte av sig
//     själv. Nya läxor (och schemalagda som blivit synliga) letas därför efter
//     med en liten fråga (limit 1, kostar en läsning) högst var 3:e minut vid
//     sidbyte och var 10:e minut medan fliken syns; hittas en startas
//     lyssnaren om med ny gräns.
//   • Elevens egna bock-dokument (laxor/{id}/elev/{uid}) läses en gång per
//     läxa och bara för läxor som visas: den här veckan och framåt direkt
//     (bubblan behöver dem), äldre först när "Tidigare läxor" fälls ut.
//   • PDF:en hämtas aldrig här – bara när eleven öppnar läxan (lxe-pdf.js).
//
// API
//   laxorMenyFor(meId)   → Promise<false | { antal }> (startar bevakningen)
//   laxorForMe(meId)     → Promise<{ laxor, klara, bock(id) }>
//   hamtaBockar(ids)     → Promise (läser de bockar som saknas)
//   hamtaLaxa(id)        → Promise<läxa|null> (ur lyssnaren, annars en läsning)
//   sattKlar(laxa, klar) → Promise (elevens Klar!-bock)
//   arKlar(id)           → bool (ur den lästa bocken)
//   markeraSedda(ids)    – läxor eleven sett (ingen "ny läxa"-flash för dem)
//   onLaxorChange(fn)    → fn({ meny, nya, andrat })
//   stopLaxorWatch()
// ============================================================================

import { db } from "../../firebase-config.js";
import {
  Timestamp, collection, doc, getDoc, getDocs, limit, onSnapshot, orderBy, query, serverTimestamp, setDoc, where,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { getClasses } from "../../data-classes.js";
import { serverNow, syncServerClock } from "../../data-class-lock.js";
import { arSynlig } from "../veckans-laxor.js";
import { FRAGA_MAX, NYA_INTERVALL_MS, bubblaAntal, fragaGranser, menyInfo, behoverBock } from "./laxor-elev-logik.js";

const SAMLING = "laxor";
const NYA_TIMER_MS = 10 * 60 * 1000;

let watch = null; // { meId, classIds, laxor: Map, bockar: Map, unsub, ready, grans, senastKoll, timer }
let senastMeny = "false";
const lyssnare = new Set();
const flashade = new Set(); // läxor som redan gett "ny läxa"-flash i den här sessionen

export function onLaxorChange(fn) {
  lyssnare.add(fn);
  return () => lyssnare.delete(fn);
}

/**
 * Sidomenyn (ui.js getLaxorVisible, en gång): ny läxa → flash (inte på
 * läxsidan), ändrad länk/bubbla → rita om menyn. ui.js skickar in sina
 * funktioner så att den här filen inte importerar menyn tillbaka.
 */
export function kopplaMeny({ flash, renderTopbar, getLockGate }) {
  onLaxorChange(async ({ nya, andrat }) => {
    const path = (window.location.hash || "#/").slice(1).split("?")[0];
    if (!path.startsWith("/elev/") || path === "/elev/avatar") return;
    if (andrat) renderTopbar();
    // Under ett provlås är Läxor stängt (sparrMal) – ingen flash som pekar på en länk som inte finns.
    if (!nya || path === "/elev/laxor" || (await getLockGate())?.lock?.mal?.typ === "prov") return;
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

/** Eleven har sett läxorna (läxsidan) – ingen "ny läxa"-flash för dem. */
export function markeraSedda(ids) {
  if (!watch) return;
  const sedda = lasSedda(watch.meId);
  for (const id of ids) sedda.add(id), flashade.add(id);
  // Bara läxor som fortfarande finns i lyssnaren sparas (listan växer aldrig obegränsat).
  const kvar = [...sedda].filter((id) => watch.laxor.has(id));
  try { localStorage.setItem(seddaNyckel(watch.meId), JSON.stringify(kvar)); } catch {}
}

const klaraIds = (w) => new Set([...w.bockar].filter(([, b]) => b?.klar === true).map(([id]) => id));

function meddela() {
  const w = watch;
  if (!w) return;
  const nu = serverNow();
  const laxor = [...w.laxor.values()];
  const klara = klaraIds(w);
  const meny = menyInfo(laxor, klara, nu);
  // "Ny läxa" = synlig, inte klar, slutdatum framåt, aldrig sedd på läxsidan och inte redan flashad.
  const sedda = lasSedda(w.meId);
  const nya = laxor.filter((l) => bubblaAntal([l], klara, nu) && !sedda.has(l.id) && !flashade.has(l.id));
  nya.forEach((l) => flashade.add(l.id));
  const nyckel = JSON.stringify(meny);
  const andrat = nyckel !== senastMeny;
  senastMeny = nyckel;
  const info = { meny, nya: nya.length > 0, andrat };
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

function fraga(w, fran, till, max) {
  return query(collection(db, SAMLING),
    where("classId", "in", w.classIds), where("arkiverad", "==", false),
    where("synligFran", ">", Timestamp.fromMillis(fran)), where("synligFran", "<=", Timestamp.fromMillis(till)),
    orderBy("synligFran", "desc"), limit(max));
}

/** (Om)starta lyssnaren med gränsen "nu". Löftet löses vid första svaret. */
function lyssna(w) {
  w.unsub?.();
  const nu = serverNow();
  const { fran, till } = fragaGranser(nu);
  w.grans = till;
  w.senastKoll = Date.now();
  return new Promise((resolve) => {
    w.unsub = onSnapshot(fraga(w, fran, till, FRAGA_MAX), async (snap) => {
      if (watch !== w) return resolve();
      w.fel = false;
      w.laxor = new Map(snap.docs.map((d) => [d.id, { id: d.id, ...d.data() }]));
      const nuNu = serverNow();
      await hamtaBockar([...w.laxor.values()].filter((l) => behoverBock(l, nuNu)).map((l) => l.id));
      if (watch !== w) return resolve();
      meddela();
      resolve();
    }, (err) => {
      // T.ex. permission-denied om klockan ändå gick före servern – kollaNya startar om lyssnaren.
      console.warn("Läxor: kunde inte bevaka läxorna", err);
      w.fel = true;
      resolve();
    });
  });
}

/** Har en ny läxa blivit synlig sedan lyssnaren startade? (limit 1 = en läsning.) Då startas den om. */
async function kollaNya(w, tvinga = false) {
  if (watch !== w || !w.classIds.length || document.visibilityState === "hidden") return;
  if (!tvinga && Date.now() - w.senastKoll < NYA_INTERVALL_MS) return;
  w.senastKoll = Date.now();
  if (w.fel) return void (await lyssna(w));
  const { till } = fragaGranser(serverNow());
  if (till <= w.grans) return;
  try {
    const snap = await getDocs(fraga(w, w.grans, till, 1));
    if (watch === w && !snap.empty) await lyssna(w);
  } catch (err) {
    console.warn("Läxor: kunde inte leta efter nya läxor", err);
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
    const w = { meId, classIds: [], laxor: new Map(), bockar: new Map(), unsub: null, grans: 0, senastKoll: 0, timer: null };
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
      // Sidomenyn väntar på svaret – häng aldrig mer än 4 s (offline o.d.).
      await Promise.race([new Promise((r) => setTimeout(r, 4000)), lyssna(w)]);
      w.timer = setInterval(() => kollaNya(w, true), NYA_TIMER_MS);
      document.addEventListener("visibilitychange", w.vidSynlig);
    })();
  }
  const w = watch;
  await w.ready;
  return w;
}

/** Menylänken: false (dold) eller { antal } (bubblan). Sidbyten letar också efter nya läxor. */
export async function laxorMenyFor(meId) {
  const w = await starta(meId);
  if (!w) return false;
  kollaNya(w);
  const meny = menyInfo([...w.laxor.values()], klaraIds(w), serverNow());
  senastMeny = JSON.stringify(meny);
  return meny;
}

/** Läxsidan: läxorna ur lyssnaren, elevens klara läxor och bocken per läxa. */
export async function laxorForMe(meId) {
  const w = await starta(meId);
  if (!w) return { laxor: [], klara: new Set(), bock: () => null };
  return { laxor: [...w.laxor.values()], klara: klaraIds(w), bock: (id) => w.bockar.get(id) ?? null };
}

/** En läxa: ur lyssnaren, annars en läsning (äldre läxa via länk). Ej synlig/saknas → null. */
export async function hamtaLaxa(id) {
  const w = watch;
  if (w?.laxor.has(id)) return w.laxor.get(id);
  try {
    const snap = await getDoc(doc(db, SAMLING, id));
    const l = snap.exists() ? { id: snap.id, ...snap.data() } : null;
    return l && arSynlig(l, serverNow()) ? l : null;
  } catch {
    return null; // nekad (annan klass, inte synlig än) = finns inte för eleven
  }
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
