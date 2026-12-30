// ============================================================================
// Rummet i 3D (#1009): sparningen. Den enda filen i src/rum3d/ som skriver.
//
//   const s = rumSparning({ sd, pokaler, vidFel })
//     s.sd                    elevens data med alla ändringar gjorda (rita ur den)
//     s.andra(stallUt, {…})   gör en ändring ur rum-andra.js, sparas SPARA_MS senare → svaret
//     s.vagg(rum, paletteId)  väggfärgen: samma fält och samma väg som i 2D → Promise
//     s.pokaler = [ … ]       när pokalerna har laddats
//     s.farsk(sd)             ny data utifrån (ett ägg kläcktes, något köptes)
//     s.nu() → Promise        spara direkt (rumsbyte, lämnar rummet)
//     s.stang() → Promise     spara och sluta lyssna
//
// Eleven som är inloggad när rummet öppnas är den som allt sparas på, även om någon annan
// hinner logga in (delad dator). Den andra kan inte ändra rummet härifrån. Väntande ändringar sparas när fliken döljs och före en
// utloggning (innanUtloggning), eftersom reglerna sedan nekar dem.
// Ändringar som väntar går i en enda updateDoc, så en flytt mellan två rum blir aldrig halv.
// Nekas en skrivning läses eleven om från servern och vidFel(err, sd) får det som gäller.
// ============================================================================

import { db } from "../firebase-config.js";
import { deleteField, doc, updateDoc } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { currentStudentId, getStudentData, invalidateStudentData } from "../data.js";
import { saveRoomAt } from "../data-room.js";
import { innanUtloggning } from "../laxor/elev/lxe-lamna.js";
import { BORT, medPatch, tugga } from "./rum-andra.js";
import { SPARA_MS } from "./rum-tal.js";

const FAR_SKRIVA = /^(room|extraRooms\.\d+)\.tre\.(v|golv|fonster|(saker|djur)\.[^.]+)$|^matTugg\.[^.]+$/;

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

export function rumSparning({ sd, pokaler = null, vidFel = () => {} }) {
  const meId = currentStudentId();
  let vantar = {};
  let timer = 0;
  const skickade = new Set(); // patchar på väg till servern, i ordning
  const pagar = new Set();

  async function skriv(patch, gor) {
    skickade.add(patch);
    try {
      await gor();
      skickade.delete(patch);
    } catch (err) {
      skickade.delete(patch);
      console.warn("Rummet i 3D kunde inte sparas", err);
      const farsk = await getStudentData(meId).catch(() => null);
      if (farsk) s.farsk(farsk);
      vidFel(err, s.sd);
    }
  }
  const folj = (p) => {
    pagar.add(p);
    return p.finally(() => pagar.delete(p));
  };

  function nu() {
    clearTimeout(timer);
    timer = 0;
    const patch = vantar;
    vantar = {};
    if (Object.keys(patch).length) folj(skriv(patch, () => skrivPatch(meId, patch)));
    return Promise.all(pagar).then(() => {});
  }

  const s = {
    sd,
    pokaler,
    farsk(ny) {
      // `ny` kan vara läst före en skrivning som är på väg: det som inte är bekräftat gäller fortfarande.
      s.sd = [...skickade, vantar].reduce(medPatch, ny);
    },
    andra(fn, vad) {
      if (!meId || currentStudentId() !== meId) return { ok: false, skal: "utloggad", text: "Logga in igen för att ändra i rummet." };
      const svar = fn(s.sd, vad, { pokaler: s.pokaler });
      if (!svar.ok) return svar;
      const direkt = fn === tugga; // ett steg per skrivning (matTuggOk i reglerna)
      if (direkt) nu();
      s.sd = svar.sd;
      Object.assign(vantar, svar.patch);
      if (direkt) nu();
      else {
        clearTimeout(timer);
        timer = setTimeout(nu, SPARA_MS);
      }
      return svar;
    },
    vagg(rum, paletteId) {
      if (!meId || currentStudentId() !== meId) return Promise.resolve();
      const falt = rum === 0 ? "room" : `extraRooms.${rum - 1}`;
      const patch = { [`${falt}.paletteId`]: paletteId };
      s.sd = medPatch(s.sd, patch);
      return folj(skriv(patch, () => saveRoomAt(rum, { paletteId }, meId)));
    },
    nu,
    stang() {
      if (typeof document !== "undefined") document.removeEventListener("visibilitychange", vidDold);
      slutaVanta();
      return nu();
    },
  };
  const vidDold = () => {
    if (document.visibilityState === "hidden") nu();
  };
  if (typeof document !== "undefined") document.addEventListener("visibilitychange", vidDold);
  const slutaVanta = innanUtloggning(nu);
  return s;
}
