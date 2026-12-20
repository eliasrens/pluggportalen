// ============================================================================
// Läxor (#939, spec docs/UTVECKLINGSUPPDRAG_LAXOR.md §5.3): PDF-visaren.
// BESLUT (docs/LAXOR.md beslut 3): INGEN pdf.js – webbläsarens inbyggda visare
// i en <iframe> från Storage-adressen (filUrl → getDownloadURL), bilder i <img>.
// Reserven för webbläsare utan inbyggd PDF-visning (navigator.pdfViewerEnabled
// === false, t.ex. vissa surfplattor): stora knappar "Öppna PDF:en" (ny flik)
// och "Ladda ner". "Öppna i ny flik" och "Ladda ner" finns alltid ovanför.
// "Helskärm" via helskarm.js (läsläxan läses ofta på surfplatta).
//
// Filen hämtas först när visaren ritas – alltså när eleven öppnat läxan (§9).
// ============================================================================

import { escHtml } from "../../ui.js";
import { createFullscreenButton } from "../../helskarm.js";
import { filUrl } from "../laxor-storage.js";

// Elevens text vid fel (storageFelText i laxor-storage.js är skriven för lärarens uppladdning).
const felText = (err) => String(err?.code || "") === "storage/object-not-found"
  ? "Filen finns inte längre." : "Filen gick inte att öppna just nu.";
const arBild = (mime) => String(mime || "").startsWith("image/");
/** Visar webbläsaren PDF inbäddat? (Saknas API:t – äldre webbläsare – antas ja; knapparna finns ändå.) */
const inbyggdPdf = () => navigator.pdfViewerEnabled !== false;

/**
 * Visaren för en pdf-bilaga ({ filnamn, mime, sokvag }).
 * @returns {{ el: HTMLElement, destroy(): void }}
 */
export function pdfVisare(b) {
  const bild = arBild(b.mime);
  const namn = escHtml(b.filnamn || (bild ? "Bild" : "PDF"));
  const rot = document.createElement("section");
  rot.className = "lxe-bilaga lxe-pdf";
  rot.innerHTML = `
    <div class="lxe-pdf-rad">
      <h3 class="lxe-bilaga-rubrik"><span aria-hidden="true">${bild ? "🖼️" : "📄"}</span> ${namn}</h3>
      <div class="lxe-pdf-knappar">
        <a class="lxe-knapp lxe-knapp-liten" data-oppna target="_blank" rel="noopener" aria-disabled="true">Öppna i ny flik</a>
        <a class="lxe-knapp lxe-knapp-liten" data-ladda download="${namn}" target="_blank" rel="noopener" aria-disabled="true">Ladda ner</a>
      </div>
    </div>
    <div class="lxe-pdf-yta${bild ? " lxe-pdf-bild" : ""}">
      <p class="lxe-pdf-laddar">Hämtar ${bild ? "bilden" : "PDF:en"}…</p>
    </div>`;
  const yta = rot.querySelector(".lxe-pdf-yta");
  const hs = createFullscreenButton(yta, { cls: "lxe-knapp lxe-knapp-liten lxe-helskarm", text: true });
  if (hs) rot.querySelector(".lxe-pdf-knappar").prepend(hs.el);

  let borta = false;
  filUrl(b.sokvag).then((url) => {
    if (borta) return;
    for (const a of rot.querySelectorAll("[data-oppna], [data-ladda]")) {
      a.href = url;
      a.removeAttribute("aria-disabled");
    }
    if (bild) {
      yta.innerHTML = `<img class="lxe-pdf-img" alt="${namn}" src="${escHtml(url)}">`;
    } else if (inbyggdPdf()) {
      yta.innerHTML = `<iframe class="lxe-pdf-ram" title="${namn}" src="${escHtml(url)}"></iframe>`;
    } else {
      yta.classList.add("lxe-pdf-reserv");
      yta.innerHTML = `<p>Den här webbläsaren kan inte visa PDF:en här. Öppna den i stället:</p>
        <div class="lxe-reserv-knappar">
          <a class="lxe-knapp lxe-knapp-stor" href="${escHtml(url)}" target="_blank" rel="noopener">📄 Öppna PDF:en</a>
          <a class="lxe-knapp lxe-knapp-stor lxe-knapp-ljus" href="${escHtml(url)}" download="${namn}" target="_blank" rel="noopener">⬇️ Ladda ner</a>
        </div>`;
    }
  }, (err) => {
    if (borta) return;
    console.warn("Läxor: filen kunde inte hämtas", b.sokvag, err);
    yta.classList.add("lxe-pdf-fel");
    yta.innerHTML = `<p>${felText(err)} Fråga din lärare om det fortsätter.</p>`;
  });

  return {
    el: rot,
    destroy() {
      borta = true;
      hs?.destroy();
    },
  };
}
