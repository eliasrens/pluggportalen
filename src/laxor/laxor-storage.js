// ============================================================================
// Läxor (#938, spec docs/UTVECKLINGSUPPDRAG_LAXOR.md §5.3, §6.3, §7.2): läxornas
// filer i Firebase Storage – DEN ENDA modulen som laddar Storage-SDK:t. Delas av
// lärarens formulär (B, uppladdning med förlopp) och elevens PDF-visare (C,
// filUrl). Hela src/laxor/ laddas med import() – SDK:t hamnar aldrig i
// bootgrafen (#271, test/laxor-grund.test.js).
//
//   laddaUpp(fil, sokvag, { mime, onProgress, signal }) → Promise<{ storlek }>
//       uploadBytesResumable; onProgress(0–1); signal (AbortSignal) avbryter
//   filUrl(sokvag)            → getDownloadURL (läraren, eller eleven när läxan syns)
//   raderaFil(sokvag)         → deleteObject (en fil som redan är borta är ok)
//   raderaMapp(classId, laxaId) → raderar allt under laxor/{classId}/{laxaId}/
//
// Sökvägen byggs med filSokvag (typer/pdf.js) – samma form som storage.rules.
// QA mot emulatorn: admin/qa-emulator-proxy.mjs sätter globalThis.__PP_STORAGE_URL
// = sidans origin och skickar /v0/… vidare till Storage-emulatorn.
// ============================================================================

import { app } from "../firebase-config.js";
import {
  connectStorageEmulator, deleteObject, getDownloadURL, getStorage, listAll, ref, uploadBytesResumable,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-storage.js";

let _storage = null;

/** Storage-instansen (en per sida; mot emulatorn när QA-proxyn bett om det). */
export function storage() {
  if (_storage) return _storage;
  _storage = getStorage(app);
  const qa = globalThis.__PP_STORAGE_URL;
  if (qa) {
    const u = new URL(qa);
    connectStorageEmulator(_storage, u.hostname, Number(u.port) || (u.protocol === "https:" ? 443 : 80));
    // SDK:t antar http mot emulatorn – förhandsvisningen kan gå över https (samma origin).
    if (u.protocol === "https:") _storage._protocol = "https";
  }
  return _storage;
}

/**
 * Ladda upp en fil (File/Blob) till `sokvag` med förlopp.
 * @param {Blob} fil
 * @param {string} sokvag laxor/{classId}/{laxaId}/{filId}.{ext}
 * @param {{ mime?: string, onProgress?: (andel:number)=>void, signal?: AbortSignal }} [opt]
 * @returns {Promise<{ storlek: number }>}
 */
export function laddaUpp(fil, sokvag, { mime, onProgress, signal } = {}) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(Object.assign(new Error("Uppladdningen avbröts."), { code: "storage/canceled" }));
    const task = uploadBytesResumable(ref(storage(), sokvag), fil, { contentType: mime || fil.type });
    const avbryt = () => task.cancel();
    signal?.addEventListener("abort", avbryt, { once: true });
    task.on(
      "state_changed",
      (s) => onProgress?.(s.totalBytes ? s.bytesTransferred / s.totalBytes : 0),
      (err) => {
        signal?.removeEventListener("abort", avbryt);
        reject(err);
      },
      () => {
        signal?.removeEventListener("abort", avbryt);
        onProgress?.(1);
        resolve({ storlek: task.snapshot.totalBytes });
      },
    );
  });
}

/** Adressen till filen (för <iframe>/<img>, "Öppna i ny flik", "Ladda ner"). */
export function filUrl(sokvag) {
  return getDownloadURL(ref(storage(), sokvag));
}

const saknas = (err) => String(err?.code || "") === "storage/object-not-found";

/** Radera en fil. En fil som redan är borta räknas som raderad. */
export async function raderaFil(sokvag) {
  try {
    await deleteObject(ref(storage(), sokvag));
  } catch (err) {
    if (!saknas(err)) throw err;
  }
}

/** Radera alla filer i en läxas mapp (även filer från en avbruten sparning). */
export async function raderaMapp(classId, laxaId) {
  const lista = await listAll(ref(storage(), `laxor/${classId}/${laxaId}`));
  await Promise.all(lista.items.map((r) => raderaFil(r.fullPath)));
}

/** Vänlig text för ett Storage-fel (aldrig en teknisk kod). */
export function storageFelText(err) {
  const code = String(err?.code || "");
  if (code === "storage/canceled") return "Uppladdningen avbröts.";
  if (code === "storage/unauthorized") return "Filen fick inte laddas upp. Kontrollera att den är en PDF eller bild (JPG, PNG) under 15 MB och att du har klassen.";
  if (code === "storage/quota-exceeded") return "Lagringsutrymmet är fullt – kontakta admin.";
  if (code === "storage/retry-limit-exceeded" || code === "storage/unknown") return "Ingen kontakt med servern. Kontrollera nätet och försök igen.";
  if (code === "storage/object-not-found") return "Filen finns inte längre.";
  return `Något gick fel med filen (${err?.message || err}). Försök igen.`;
}
