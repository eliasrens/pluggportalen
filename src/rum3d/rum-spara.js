// ============================================================================
// Rummet i 3D (#1009, #1011): sparningen. Den enda filen i src/rum3d/ som skriver.
//
//   const s = await oppnaSparning({ meId, pokaler, vidLage })   läser eleven och gör om det som blev osparat sist
//   const s = rumSparning({ sd, meId, pokaler, vidLage })       utan läsning
//     s.sd                    elevens data med alla ändringar gjorda (rita ur den)
//     s.andra(stallUt, {…})   gör en ändring ur rum-andra.js, sparas SPARA_MS senare → svaret
//     s.vagg(rum, paletteId)  väggfärgen: samma fält och samma väg som i 2D → { ok }
//     s.pokaler = [ … ]       när pokalerna har laddats
//     s.farsk(sd)             ny data utifrån (ett ägg kläcktes, något köptes)
//     s.nu() → Promise        spara direkt (rumsbyte, lämnar rummet) → true när allt är sparat
//     s.stang() → Promise     spara och sluta lyssna → true när allt är sparat
//   vidLage("sparar" | "sparat" | "drojer" | "fel" | "tugga")   det sidan ska berätta
//
// RÄTT ELEV. Eleven som är inloggad när rummet öppnas är den som allt sparas på, även om någon
// annan hinner logga in (delad dator). Den andra kan inte ändra rummet härifrån. Väntande
// ändringar sparas när fliken döljs och före en utloggning (innanUtloggning), eftersom reglerna
// sedan nekar dem.
//
// INGET FÖRSVINNER. En skrivning i taget, i ordning. Går den inte fram ligger den kvar först i kön, och
// provas igen: vid nästa ändring, när nätet kommer tillbaka och efter en stund. Hela tiden finns
// det obekräftade också i webbläsaren (rum-kvar.js) och görs om nästa gång samma elev öppnar rummet.
// Undantaget är en tugga: reglerna tar ett steg i taget, så en nekad tugga görs inte om.
//
// Ändringar som väntar går i en enda updateDoc, så en flytt mellan två rum blir aldrig halv.
// ============================================================================

import { db } from "../firebase-config.js";
import { deleteField, doc, updateDoc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { currentStudentId, getStudentData, invalidateStudentData } from "../data.js";
import { saveRoomAt } from "../data-room.js";
import { innanUtloggning } from "../laxor/elev/lxe-lamna.js";
import { BORT, medPatch, tugga, varde } from "./rum-andra.js";
import { kvarFor, minns } from "./rum-kvar.js";
import { SPARA_MS } from "./rum-tal.js";

const FAR_SKRIVA = /^(room|extraRooms\.\d+)\.tre\.(v|golv|fonster|(saker|djur)\.[^.]+)$|^matTugg\.[^.]+$/;
const VAGGFARG = /^(?:room|extraRooms\.(\d+))\.paletteId$/;
const DROJER_MS = 8000; // utan nät svarar Firestore inte alls
const IGEN_MS = [2000, 5000, 15000, 30000, 60000];
const VANTA_FORRA_MS = 3000;

const tom = (patch) => !Object.keys(patch).length;

/** Skriver en patch ur rum-andra.js till en elev. Kastar innan något skickas om en väg går utanför 3D. */
export async function skrivPatch(meId, patch) {
  if (!meId) throw new Error("Ingen elev inloggad.");
  const vagar = Object.keys(patch);
  const fel = vagar.find((vag) => !FAR_SKRIVA.test(vag));
  if (fel) throw new Error(`3D-rummet får inte skriva ${fel}`);
  if (!vagar.length) return;
  const falt = Object.fromEntries(vagar.map((vag) => [vag, patch[vag] === BORT ? deleteField() : patch[vag]]));
  try {
    await updateDoc(doc(db, "studentData", meId), falt);
  } finally {
    invalidateStudentData(meId);
  }
}

/** Väggfärgen går genom data-room.js, som också visar den för klassen. Resten i en skrivning. */
async function skrivAllt(meId, patch) {
  const tre = { ...patch }, farger = [];
  for (const vag of Object.keys(patch)) {
    const traff = VAGGFARG.exec(vag);
    if (!traff) continue;
    delete tre[vag];
    farger.push([traff[1] === undefined ? 0 : Number(traff[1]) + 1, patch[vag] === BORT ? null : patch[vag]]);
  }
  await skrivPatch(meId, tre);
  for (const [rum, paletteId] of farger) await saveRoomAt(rum, { paletteId }, meId);
}

const agare = new Map(); // uid → den senast öppnade sparningen: bara den skriver i rum-kvar.js
const stanger = new Map(); // uid → det som sparas efter att rummet stängts

export async function oppnaSparning({ meId = currentStudentId(), ...resten } = {}) {
  await Promise.race([stanger.get(meId), new Promise((klar) => setTimeout(klar, stanger.has(meId) ? VANTA_FORRA_MS : 0))]);
  const sd = await getStudentData(meId);
  if (currentStudentId() !== meId) throw new Error("En annan elev har loggat in.");
  const s = rumSparning({ sd, meId, ...resten });
  const kvar = Object.entries(kvarFor(meId, sd)).filter(([vag]) => (FAR_SKRIVA.test(vag) && !vag.startsWith("matTugg")) || VAGGFARG.test(vag));
  s.gorOm(Object.fromEntries(kvar));
  return s;
}

export function rumSparning({ sd, meId = currentStudentId(), pokaler = null, vidLage = () => {} }) {
  const jag = {};
  agare.set(meId, jag);
  let vantar = {};
  let ko = []; // [{ patch, tugga }] på väg till servern, i ordning
  const bas = {}; // fältväg → värdet servern har, för allt som inte är bekräftat
  let pumpar = null, timer = 0, igen = 0, felIRad = 0, stangd = false;

  const obekraftat = () => Object.assign({}, ...ko.filter((k) => !k.tugga).map((k) => k.patch), vantar);
  const sparaUndan = () => { if (meId && agare.get(meId) === jag) minns(meId, obekraftat(), bas); };
  const klart = () => !ko.length && tom(vantar);

  /** Lägger patchen till det som väntar, och kommer ihåg vad som stod där före. */
  function lagg(patch, till) {
    for (const vag of Object.keys(patch)) if (!Object.hasOwn(bas, vag)) bas[vag] = varde(s.sd, vag);
    Object.assign(till, patch);
  }

  function bekrafta({ patch }) {
    const kvar = Object.assign({}, ...ko.map((k) => k.patch), vantar);
    for (const vag of Object.keys(patch)) {
      if (Object.hasOwn(kvar, vag)) bas[vag] = patch[vag];
      else delete bas[vag];
    }
  }

  async function skickaForst() {
    const forst = ko[0];
    const drojer = setTimeout(() => vidLage("drojer"), DROJER_MS);
    forst.pa = true;
    try {
      await skrivAllt(meId, forst.patch);
      ko.shift();
      bekrafta(forst);
      felIRad = 0;
      sparaUndan();
      return true;
    } catch (err) {
      console.warn("Rummet i 3D kunde inte sparas", err);
      if (forst.tugga) {
        ko.shift();
        bekrafta(forst);
        const farsk = await getStudentData(meId).catch(() => null);
        if (farsk) s.farsk(farsk);
        vidLage("tugga");
        return true;
      }
      sparaUndan();
      return false;
    } finally {
      forst.pa = false;
      clearTimeout(drojer);
    }
  }

  async function pumpa() {
    vidLage("sparar");
    while (ko.length) {
      if (await skickaForst()) continue;
      pumpar = null;
      vidLage("fel");
      provaIgen();
      return;
    }
    pumpar = null; // i samma steg som kön blev tom, så att inget nytt blir liggande
    if (tom(vantar)) vidLage("sparat");
  }

  /** Bara medan samma elev är inloggad: annars nekas skrivningen, och den görs om nästa gång. */
  function provaIgen() {
    clearTimeout(igen);
    if (stangd || currentStudentId() !== meId) return;
    igen = setTimeout(nu, IGEN_MS[Math.min(felIRad++, IGEN_MS.length - 1)]);
  }

  function tillKon(arTugga = false) {
    clearTimeout(timer);
    timer = 0;
    if (tom(vantar)) return;
    const sist = ko.at(-1);
    if (sist && !sist.tugga && !sist.pa && !arTugga) Object.assign(sist.patch, vantar);
    else ko.push({ patch: vantar, tugga: arTugga, pa: false });
    vantar = {};
  }

  async function nu() {
    tillKon();
    clearTimeout(igen);
    if (ko.length) pumpar ??= pumpa();
    await pumpar;
    return klart();
  }

  function snart() {
    sparaUndan();
    clearTimeout(timer);
    timer = setTimeout(nu, SPARA_MS);
  }

  const inloggad = () => !!meId && currentStudentId() === meId;
  const UTLOGGAD = { ok: false, skal: "utloggad", text: "Logga in igen för att ändra i rummet." };

  const s = {
    sd,
    pokaler,
    farsk(ny) {
      // `ny` kan vara läst före en skrivning som är på väg: det som inte är bekräftat gäller fortfarande.
      s.sd = [...ko.map((k) => k.patch), vantar].reduce(medPatch, ny);
    },
    gorOm(patch) {
      if (tom(patch)) return sparaUndan();
      lagg(patch, vantar);
      s.sd = medPatch(s.sd, patch);
      snart();
    },
    andra(fn, vad) {
      if (!inloggad()) return UTLOGGAD;
      const svar = fn(s.sd, vad, { pokaler: s.pokaler });
      if (!svar.ok) return svar;
      const direkt = fn === tugga; // ett steg per skrivning (matTuggOk i reglerna)
      if (direkt) tillKon();
      if (!tom(svar.patch)) {
        lagg(svar.patch, vantar);
        s.sd = svar.sd;
        if (direkt) tillKon(true);
        else snart();
      }
      if (direkt) nu();
      return svar;
    },
    vagg(rum, paletteId) {
      if (!inloggad()) return UTLOGGAD;
      s.gorOm({ [`${rum === 0 ? "room" : `extraRooms.${rum - 1}`}.paletteId`]: paletteId ?? null });
      return { ok: true };
    },
    nu,
    stang() {
      if (typeof document !== "undefined") document.removeEventListener("visibilitychange", vidDold);
      if (typeof window !== "undefined") window.removeEventListener?.("online", nu);
      slutaVanta();
      stangd = true;
      const klar = nu();
      stanger.set(meId, klar);
      return klar.finally(() => { if (stanger.get(meId) === klar) stanger.delete(meId); });
    },
  };
  const vidDold = () => {
    if (document.visibilityState === "hidden") nu();
  };
  if (typeof document !== "undefined") document.addEventListener("visibilitychange", vidDold);
  if (typeof window !== "undefined") window.addEventListener?.("online", nu);
  const slutaVanta = innanUtloggning(nu);
  return s;
}
