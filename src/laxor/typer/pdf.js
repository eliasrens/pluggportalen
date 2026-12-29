// ============================================================================
// Läxor (#937, spec §2) – bilagetypen "pdf": en uppladdad PDF eller bild i
// Firebase Storage, laxor/{classId}/{laxaId}/{filId}.{pdf|jpg|png|webp}
// (storage.rules, §7.2). Bilagan bär bara uppgifterna om filen – själva filen
// hämtas med getDownloadURL först när eleven öppnar läxan (§9).
//   { filId, filnamn, storlek, mime, sokvag }
// ============================================================================

import { FIL_MIME, GRANS, ID_RE, arText, resultat, tecken, trimmad } from "./delat.js";

/** Storage-sökvägen till en fil i en läxa (samma form som storage.rules matchar). */
export function filSokvag(classId, laxaId, filId, mime) {
  const ext = { "application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" }[mime] || "bin";
  return `laxor/${classId}/${laxaId}/${filId}.${ext}`;
}

const SOKVAG_RE = /^laxor\/[^/]+\/[^/]+\/[^/]+$/;

export default {
  id: "pdf",
  namn: "PDF / bild",
  ikon: "📄",
  beskrivning: "En PDF eller en bild (JPG, PNG) som eleven öppnar inne i Pluggporten. Högst 15 MB.",

  /** ctx.classId/ctx.laxaId (valfria): filen måste ligga under läxans egen mapp. */
  validera(b, ctx = {}) {
    const fel = [];
    const filId = trimmad(b.filId);
    if (!ID_RE.test(filId)) fel.push('filens id ("filId") saknas eller har fel form');
    const filnamn = trimmad(b.filnamn);
    if (!arText(filnamn)) fel.push('filnamnet ("filnamn") saknas');
    else if (tecken(filnamn) > GRANS.filnamn) fel.push(`filnamnet är för långt (högst ${GRANS.filnamn} tecken)`);
    const mime = trimmad(b.mime).toLowerCase();
    if (!FIL_MIME.includes(mime)) fel.push("filen måste vara en PDF eller en bild (JPG, PNG, WebP)");
    if (!Number.isInteger(b.storlek) || b.storlek <= 0) fel.push('filens storlek ("storlek") saknas');
    else if (b.storlek >= GRANS.filStorlek) fel.push("filen är för stor (högst 15 MB)");
    const sokvag = trimmad(b.sokvag);
    if (!SOKVAG_RE.test(sokvag)) fel.push('sökvägen ("sokvag") måste vara laxor/klass/läxa/fil');
    else if (ctx.classId && ctx.laxaId && !sokvag.startsWith(`laxor/${ctx.classId}/${ctx.laxaId}/`)) {
      fel.push("filen hör till en annan läxa eller klass");
    }
    return resultat(fel, [], { filId, filnamn, storlek: b.storlek, mime, sokvag });
  },
};
