// ============================================================================
// Läxor (#939, spec docs/UTVECKLINGSUPPDRAG_LAXOR.md §2, §5.2): elevens visning
// av bilagorna, en vy per typ (samma register som src/laxor/bilagetyper.js,
// visningen i en egen fil – docs/LAXOR.md).
//
// En vy: (bilaga, ctx) → { el, destroy?() } | Promise<…>
//   ctx = { laxa, meId }
//
// KROKEN FÖR ÖVNINGARNA (E glosor, E2 gångertabeller): lägg övningen i en egen
// fil här bredvid och byt raden i OVNINGAR mot en lat import, t.ex.
//   glosor: () => import("./lxe-glosor.js").then((m) => m.glosVy),
// Vyn får samma (bilaga, ctx) och kan läsa/skriva elevens resultat i bocken
// (laxor/{id}/elev/{uid}.glosor / .tabell). Tills dess visar platshållaren
// vad som ska övas (orden / tabellerna).
// ============================================================================

import { escHtml } from "../../ui.js";
import { bilageIkon, bilagetyp } from "../bilagetyper.js";
import { arHttps } from "../typer/lank.js";
import { pluggaAdress } from "../typer/plugga.js";
import { laxTextHtml } from "../laxtext.js";

/** Övningsvyerna (E/E2) – null = platshållaren nedan. Mynten (E3, #944) kopplas på i krokarna. */
export const OVNINGAR = {
  glosor: () => Promise.all([import("./lxe-glosor.js"), import("./lxe-mynt.js")])
    .then(([m, mynt]) => (mynt.kopplaGlosor(m.glosorMynt), m.glosVy)),
  tabell: () => Promise.all([import("./lxe-tabell.js"), import("./lxe-mynt.js")])
    .then(([m, mynt]) => (mynt.kopplaTabell(m.tabellMynt), m.tabellVy)),
};

const ruta = (typ, html) => {
  const el = document.createElement("section");
  el.className = `lxe-bilaga lxe-bilaga-${typ}`;
  el.innerHTML = html;
  return el;
};

function lankVy(b) {
  // Reglerna prövar inte typernas fält (docs/LAXOR.md beslut 7) – kontrollera adressen igen.
  if (!arHttps(b.url)) {
    return { el: ruta("lank", `<p class="lxe-tyst">🔗 Länken går inte att öppna. Fråga din lärare.</p>`) };
  }
  const u = new URL(b.url.trim());
  const rubrik = b.rubrik?.trim() || u.hostname.replace(/^www\./, "");
  return {
    el: ruta("lank", `<a class="lxe-lank" href="${escHtml(u.href)}" target="_blank" rel="noopener noreferrer">
      <span class="lxe-lank-ikon" aria-hidden="true">🔗</span>
      <span class="lxe-lank-text"><b>${escHtml(rubrik)}</b><small>${escHtml(u.hostname)} · öppnas i en ny flik</small></span>
      <span class="lxe-lank-pil" aria-hidden="true">↗</span>
    </a>`),
  };
}

function textVy(b) {
  return { el: ruta("text", `<div class="lxe-text">${laxTextHtml(b.text)}</div>`) };
}

function pluggaVy(b) {
  const el = ruta("plugga", `<a class="lxe-lank lxe-lank-plugga" href="${escHtml(pluggaAdress(b))}">
    <span class="lxe-lank-ikon" aria-hidden="true">🎯</span>
    <span class="lxe-lank-text"><b>Öva i Plugga</b><small data-omrade>${escHtml(b.areaId)}</small></span>
    <span class="lxe-lank-pil" aria-hidden="true">›</span>
  </a>`);
  // Områdets namn ur innehålls-cachen (samma som Plugga-sidan läser) – fel → id:t står kvar.
  import("../../data-content.js")
    .then((m) => Promise.all([m.getSubjects(), m.getArea(b.subjectId, b.areaId)]))
    .then(([amnen, omrade]) => {
      const amne = amnen.find((s) => s.id === b.subjectId);
      const namn = [amne?.name, omrade?.name].filter(Boolean).join(" · ");
      if (namn) el.querySelector("[data-omrade]").textContent = namn;
    })
    .catch(() => {});
  return { el };
}

// Platshållaren för glosor och tabeller tills E/E2 fyller OVNINGAR.
function glosPlatshallare(b) {
  const par = Array.isArray(b.par) ? b.par : [];
  return ruta("glosor", `<h3 class="lxe-bilaga-rubrik"><span aria-hidden="true">🔤</span> Glosor
      <small>${escHtml(b.fran || "Svenska")} → ${escHtml(b.till || "Engelska")} · ${par.length} ord</small></h3>
    <table class="lxe-glosor"><tbody>${par.map((p) => `<tr><td>${escHtml(p.a)}</td><td>${escHtml(p.b)}</td></tr>`).join("")}</tbody></table>`);
}

function tabellPlatshallare(b) {
  const tabeller = (Array.isArray(b.tabeller) ? b.tabeller : []).slice().sort((x, y) => x - y);
  const namn = tabeller.length === 11 ? "alla tabellerna" : tabeller.map((t) => `${t}:ans`).join(", ").replace(/, ([^,]*)$/, " och $1") + (tabeller.length === 1 ? " tabell" : " tabeller");
  return ruta("tabell", `<h3 class="lxe-bilaga-rubrik"><span aria-hidden="true">✖️</span> Gångertabell</h3>
    <p>Träna ${escHtml(namn)}${b.division ? " (även division)" : ""}. Målet är ${Number(b.mal) || 20} rätt i rad.</p>`);
}

async function ovningVy(typ, platshallare, b, ctx) {
  const ladda = OVNINGAR[typ];
  if (!ladda) return { el: platshallare(b) };
  const vy = await ladda();
  return vy(b, ctx);
}

const VYER = {
  pdf: async (b) => (await import("./lxe-pdf.js")).pdfVisare(b),
  lank: lankVy,
  text: textVy,
  plugga: pluggaVy,
  glosor: (b, ctx) => ovningVy("glosor", glosPlatshallare, b, ctx),
  tabell: (b, ctx) => ovningVy("tabell", tabellPlatshallare, b, ctx),
};

/**
 * Rita en bilaga. Okänd typ (en nyare version av sajten) eller ett fel i vyn
 * → en lugn rad i stället för en trasig sida.
 * @returns {Promise<{ el: HTMLElement, destroy?(): void }>}
 */
export async function bilagaVy(b, ctx) {
  const vy = VYER[b?.typ];
  try {
    if (vy) return await vy(b, ctx);
  } catch (err) {
    console.warn("Läxor: bilagan kunde inte visas", b?.typ, err);
  }
  const namn = bilagetyp(b?.typ)?.namn || "Bilagan";
  return { el: ruta("okand", `<p class="lxe-tyst">${bilageIkon(b)} ${escHtml(namn)} går inte att visa just nu. Prova att ladda om sidan.</p>`) };
}
