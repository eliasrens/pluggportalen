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
//   await sparaHusfarg(paletteId)   huset målas om utanför rummet: efter det som är på väg härifrån
//   vidLage("sparar" | "sparat" | "drojer" | "fel" | "tugga")   det sidan ska berätta
//
// RÄTT ELEV. Eleven som är inloggad när rummet öppnas är den som allt sparas på, även om någon
// annan hinner logga in (delad dator). Den andra kan inte ändra rummet härifrån. Väntande
// ändringar sparas när fliken döljs och före en utloggning (innanUtloggning), eftersom reglerna
// sedan nekar dem.
//
// INGET FÖRSVINNER. Allt går genom elevens kö (rum-ko.js): en skrivning i taget, i ordning, också
// när rummet stängs och öppnas igen. En nekad skrivning provas igen vid nästa ändring, när nätet
// kommer tillbaka och efter en stund. Det obekräftade finns också i webbläsaren (rum-kvar.js) och
// görs om nästa gång samma elev öppnar rummet. Undantaget är en tugga: reglerna tar ett steg i
// taget, så en nekad tugga görs inte om.
//
// Ändringar som väntar går i en enda updateDoc, så en flytt mellan två rum blir aldrig halv.
// ============================================================================

import { db } from "../firebase-config.js";
import { deleteField, doc, updateDoc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { currentStudentId, getStudentData, invalidateStudentData } from "../data.js";
import { saveRoomAt } from "../data-room.js";
import { innanUtloggning } from "../laxor/elev/lxe-lamna.js";
import { BORT, medPatch, tugga } from "./rum-andra.js";
import { koFor, oppenKo } from "./rum-ko.js";
import { kvarFor } from "./rum-kvar.js";
import { SPARA_MS } from "./rum-tal.js";

const FAR_SKRIVA = /^(room|extraRooms\.\d+)\.tre\.(v|golv|fonster|(saker|djur)\.[^.]+)$|^matTugg\.[^.]+$/;
const VAGGFARG = /^(?:room|extraRooms\.(\d+))\.paletteId$/;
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

const vaggVag = (rum) => `${rum === 0 ? "room" : `extraRooms.${rum - 1}`}.paletteId`;
const minKo = (meId) => koFor(meId, (patch) => skrivAllt(meId, patch));

export async function oppnaSparning({ meId = currentStudentId(), ...resten } = {}) {
  const ko = minKo(meId);
  let sd, besked;
  do { // svarade servern medan vi läste kan läsningen vara äldre än svaret
    if (sd) invalidateStudentData(meId);
    ({ besked } = ko);
    sd = await getStudentData(meId);
  } while (ko.besked !== besked);
  if (currentStudentId() !== meId) throw new Error("En annan elev har loggat in.");
  if (ko.stannat) ko.glom(); // nekat: görs om härunder, om servern har kvar det som stod före
  const kvar = Object.entries(kvarFor(meId, sd))
    .filter(([vag]) => !ko.har(vag) && ((FAR_SKRIVA.test(vag) && !vag.startsWith("matTugg")) || VAGGFARG.test(vag)));
  const s = rumSparning({ sd, meId, ...resten });
  s.gorOm(Object.fromEntries(kvar));
  return s;
}

/** Är rummets skrivningar på väg går husfärgen sist i samma kö, annars hade rummets färg kunnat vinna. */
export async function sparaHusfarg(paletteId, meId = currentStudentId()) {
  const ko = oppenKo(meId);
  if (!ko?.paVag) return void await saveRoomAt(0, { paletteId }, meId);
  ko.lagg({ [vaggVag(0)]: paletteId });
  ko.sparaUndan();
  if (!await ko.nu()) throw new Error("vi försöker igen när du öppnar rummet.");
}

export function rumSparning({ sd, meId = currentStudentId(), pokaler = null, vidLage = () => {} }) {
  const ko = minKo(meId);
  let stangd = false;

  const inloggad = () => !!meId && currentStudentId() === meId;
  const UTLOGGAD = { ok: false, skal: "utloggad", text: "Logga in igen för att ändra i rummet." };

  const s = {
    sd: ko.ovanpa(sd),
    pokaler,
    farsk(ny) { s.sd = ko.ovanpa(ny); }, // `ny` kan vara läst före en skrivning som är på väg
    gorOm(patch) {
      if (tom(patch)) return ko.sparaUndan();
      ko.lagg(patch);
      s.sd = medPatch(s.sd, patch);
      ko.snart(SPARA_MS);
    },
    andra(fn, vad) {
      if (!inloggad()) return UTLOGGAD;
      const svar = fn(s.sd, vad, { pokaler: s.pokaler });
      if (!svar.ok) return svar;
      const direkt = fn === tugga; // ett steg per skrivning (matTuggOk i reglerna)
      if (direkt) ko.ny();
      if (!tom(svar.patch)) {
        ko.lagg(svar.patch);
        s.sd = svar.sd;
        if (direkt) ko.ny(true);
        else ko.snart(SPARA_MS);
      }
      if (direkt) ko.nu();
      return svar;
    },
    vagg(rum, paletteId) {
      if (!inloggad()) return UTLOGGAD;
      s.gorOm({ [vaggVag(rum)]: paletteId ?? null });
      return { ok: true };
    },
    nu: ko.nu,
    stang() {
      if (typeof document !== "undefined") document.removeEventListener("visibilitychange", vidDold);
      if (typeof window !== "undefined") window.removeEventListener?.("online", ko.nu);
      slutaVanta();
      stangd = true;
      return ko.nu();
    },
  };
  ko.taOver({
    get sd() { return s.sd; },
    aktiv: () => !stangd,
    vidLage,
    async tuggaNekad() {
      const farsk = await getStudentData(meId).catch(() => null);
      if (farsk) s.farsk(farsk);
      vidLage("tugga");
    },
  });
  const vidDold = () => {
    if (document.visibilityState === "hidden") ko.nu();
  };
  if (typeof document !== "undefined") document.addEventListener("visibilitychange", vidDold);
  if (typeof window !== "undefined") window.addEventListener?.("online", ko.nu);
  const slutaVanta = innanUtloggning(ko.nu);
  return s;
}
