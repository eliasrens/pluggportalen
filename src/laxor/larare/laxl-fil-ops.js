// ============================================================================
// Läxor B (#938, spec §2 "PDF, JPG, PNG, max 15 MB", §7.2): filvalet i
// formuläret – RENA hjälpare (ingen DOM, ingen Firebase), testas i
// test/laxor-larare.test.js. Filens innehåll (de första byten) avgör typen före
// filnamnet: storage.rules ser bara den contentType klienten anger.
// ============================================================================

import { FIL_MIME, GRANS } from "../typer/delat.js";

/** Filens id i Storage: "f" + 10 tecken (ID_RE). */
export function nyttFilId(rand = Math.random) {
  let s = "";
  while (s.length < 10) s += Math.floor(rand() * 36).toString(36);
  return `f${s}`;
}

export const FIL_ACCEPT = ".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp";

/** Filtypen ur filnamnets ändelse, eller null. */
export function mimeFranNamn(namn) {
  const ext = String(namn ?? "").toLowerCase().match(/\.([a-z0-9]+)$/)?.[1];
  return { pdf: "application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp" }[ext] || null;
}

/**
 * Filtypen ur filens första byte (en .exe som heter .pdf avslöjas här –
 * storage.rules ser bara den contentType klienten anger). null = okänd.
 * @param {Uint8Array} b minst 12 byte
 */
export function sniffaMime(b) {
  if (!b || b.length < 4) return null;
  const s = (i, n) => String.fromCharCode(...b.slice(i, i + n));
  if (s(0, 5) === "%PDF-") return "application/pdf";
  if (b[0] === 0x89 && s(1, 3) === "PNG") return "image/png";
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (s(0, 4) === "RIFF" && s(8, 4) === "WEBP") return "image/webp";
  return null;
}

/** "2,3 MB" / "340 kB" */
export function storlekText(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return "";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} kB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} MB`;
}

/**
 * Får filen laddas upp? Innehållet (sniffad) går före filnamnet och webbläsarens typ.
 * @param {{ name: string, type?: string, size: number }} fil
 * @param {string|null|undefined} sniffad sniffaMime(...) – undefined = inte kontrollerad
 * @returns {{ ok: boolean, fel: string|null, mime: string|null }}
 */
export function kontrolleraFil(fil, sniffad) {
  const fel = (text) => ({ ok: false, fel: text, mime: null });
  if (!fil) return fel("Ingen fil vald.");
  const angiven = FIL_MIME.includes(fil.type) ? fil.type : mimeFranNamn(fil.name);
  if (sniffad === null || (sniffad === undefined && !angiven)) {
    return fel(`”${fil.name}” är ingen PDF eller bild. Välj en PDF, JPG eller PNG.`);
  }
  if (!(fil.size > 0)) return fel(`”${fil.name}” är tom.`);
  if (fil.size >= GRANS.filStorlek) return fel(`”${fil.name}” är för stor (${storlekText(fil.size)}). Högst 15 MB.`);
  return { ok: true, fel: null, mime: sniffad || angiven };
}

/** Pdf-bilagan efter att läraren valt en fil (ny filId – filen laddas upp vid Spara). */
export function medValdFil(b, fil, mime, rand) {
  const filnamn = Array.from(String(fil.name || "fil")).slice(-GRANS.filnamn).join("");
  const { sokvag: _s, ...rest } = b;
  return { ...rest, filId: nyttFilId(rand), filnamn, storlek: fil.size, mime, _fil: fil };
}
