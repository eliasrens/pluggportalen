// ============================================================================
// Läxor (#938, spec §2 "text"): den enkla formateringen i en text-bilaga –
// samma regler i lärarens förhandsvisning (B), på projektorn (B) och hos
// eleven (C). Ren modul (ingen DOM, inga beroenden), testas i
// test/laxor-larare.test.js.
//
//   **fetstil**                → <b>
//   rader som börjar med "- ", "* " eller "• "  → punktlista
//   rader som börjar med "1. " eller "1) "      → numrerad lista
//   tom rad                    → nytt stycke; enkel radbrytning → <br>
// Allt annat är vanlig text – HTML escapas alltid, så läraren kan aldrig
// råka (eller försöka) lägga in taggar.
// ============================================================================

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const PUNKT_RE = /^\s*[-*•]\s+(.*)$/;
const NUMMER_RE = /^\s*\d{1,3}[.)]\s+(.*)$/;

/** En rad: escapad, med **fetstil**. */
const rad = (s) => esc(s).replace(/\*\*(?=\S)(.+?)\*\*/g, "<b>$1</b>");

/**
 * Text-bilagans text som säker HTML (stycken, listor, fetstil).
 * @param {string} text
 * @returns {string}
 */
export function laxTextHtml(text) {
  const rader = String(text ?? "").replace(/\r\n?/g, "\n").split("\n");
  const ut = [];
  let stycke = [];
  let lista = null; // { tagg: "ul"|"ol", punkter: [] }
  const tommaStycke = () => {
    if (stycke.length) ut.push(`<p>${stycke.map(rad).join("<br>")}</p>`);
    stycke = [];
  };
  const tommaLista = () => {
    if (lista) ut.push(`<${lista.tagg}>${lista.punkter.map((p) => `<li>${rad(p)}</li>`).join("")}</${lista.tagg}>`);
    lista = null;
  };
  for (const r of rader) {
    const punkt = r.match(PUNKT_RE);
    const nummer = punkt ? null : r.match(NUMMER_RE);
    if (punkt || nummer) {
      tommaStycke();
      const tagg = punkt ? "ul" : "ol";
      if (lista && lista.tagg !== tagg) tommaLista();
      if (!lista) lista = { tagg, punkter: [] };
      lista.punkter.push((punkt || nummer)[1]);
    } else if (!r.trim()) {
      tommaStycke();
      tommaLista();
    } else {
      tommaLista();
      stycke.push(r.trim());
    }
  }
  tommaStycke();
  tommaLista();
  return ut.join("");
}

/** Texten utan formatering, på en rad och högst `max` tecken (listor, förhandsvisningar). */
export function laxTextKort(text, max = 120) {
  const ren = String(text ?? "")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .split(/\r?\n/)
    .map((r) => r.replace(PUNKT_RE, "$1").replace(NUMMER_RE, "$1").trim())
    .filter(Boolean)
    .join(" · ");
  const tecken = Array.from(ren);
  return tecken.length > max ? `${tecken.slice(0, max - 1).join("").trimEnd()}…` : ren;
}
