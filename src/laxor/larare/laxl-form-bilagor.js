// ============================================================================
// Läxor B (#938, spec §6.3 punkt 3): formulärets bilagedel – korten i ordning,
// knapparna "+ PDF/bild" … (LAGG_TILL i laxl-bilagor.js, där D/E2 lägger till
// sina), Ta bort och ordningen: dra i ⋮⋮ (mus) eller ↑/↓ (tangentbord, finger).
//
//   kopplaBilagor(sektion, { utkast, andrad, laxaId }) → { rita(fokusId?) }
//     sektion  elementet med .lxl-bilagelista, .lxl-antal och [data-ny]-knapparna
//     utkast() formulärets utkast just nu (bilagor-listan kan bytas ut)
//     andrad() formuläret räknar om "osparat"
//     laxaId   läxan som redigeras (null = ny) – till redigerarna
// ============================================================================

import { el, esc, icon } from "../../teacher-shared.js";
import { bilagetyp } from "../bilagetyper.js";
import { GRANS } from "../typer/delat.js";
import { flytta, nyBilaga } from "./laxl-ops.js";
import { LAGG_TILL, redigerare, sammanfattning } from "./laxl-bilagor.js";

/** Knapparna "+ PDF/bild", "+ Länk" … i registrets ordning. */
export const laggTillHtml = () =>
  LAGG_TILL.map((r) => `<button type="button" class="btn small" data-ny="${esc(r.typ)}">${icon("plus", 15)}<span>${esc(r.text)}</span></button>`).join("");

export function kopplaBilagor(sektion, { utkast, andrad, laxaId = null }) {
  const lista = sektion.querySelector(".lxl-bilagelista");
  const bilagor = () => utkast().bilagor;

  function rita(fokusId) {
    const b = bilagor();
    sektion.querySelector(".lxl-antal").textContent = `(${b.length} av ${GRANS.bilagorMax})`;
    lista.replaceChildren(...b.map((x, i) => kort(x, i, b.length)));
    if (!b.length) lista.appendChild(el(`<li class="lxl-tom hint">Inga bilagor än. Den vanligaste läxan är en PDF och en kort text.</li>`));
    sektion.querySelectorAll("[data-ny]").forEach((k) => (k.disabled = b.length >= GRANS.bilagorMax));
    if (fokusId) {
      // Redigeraren ritas asynkront (lat laddning) – fokusera när fältet finns.
      requestAnimationFrame(() => lista.querySelector(`[data-id="${fokusId}"] .lxl-bilaga-kropp :is(input, textarea, select, [tabindex])`)?.focus());
    }
  }

  function kort(b, i, n) {
    const typ = bilagetyp(b.typ);
    const namn = typ?.namn || b.typ;
    const li = el(`<li class="lxl-bilaga" data-i="${i}" data-id="${esc(b.id)}">
      <div class="lxl-bilaga-topp">
        <button type="button" class="lxl-handtag" aria-label="Flytta ${esc(namn)} – dra, eller använd pilarna" title="Dra för att flytta"><span aria-hidden="true">⋮⋮</span></button>
        <span class="lxl-bilaga-ikon" aria-hidden="true">${esc(typ?.ikon || "📎")}</span>
        <b class="lxl-bilaga-namn">${esc(namn)}</b>
        <span class="lxl-spacer"></span>
        <button type="button" class="btn small ghost" data-flytt="-1" ${i === 0 ? "disabled" : ""} aria-label="Flytta upp">↑</button>
        <button type="button" class="btn small ghost" data-flytt="1" ${i === n - 1 ? "disabled" : ""} aria-label="Flytta ned">↓</button>
        <button type="button" class="btn small ghost danger" data-act="bort" aria-label="Ta bort ${esc(namn)}">${icon("trash", 15)}</button>
      </div>
      <div class="lxl-bilaga-kropp"></div>
    </li>`);
    const kropp = li.querySelector(".lxl-bilaga-kropp");
    const index = () => bilagor().findIndex((x) => x.id === b.id);
    const api = {
      andra: (patch) => {
        const j = index();
        bilagor()[j] = { ...bilagor()[j], ...patch };
        andrad();
      },
      ersatt: (ny) => {
        bilagor()[index()] = ny;
        andrad();
        rita();
      },
      klasser: () => [...utkast().klasser],
      laxaId,
    };
    redigerare(b.typ).then((r) => {
      kropp.replaceChildren(r ? r(b, api) : el(`<p class="hint">${sammanfattning(b) || "Bilagan sparas som den är."}</p>`));
    }, () => kropp.replaceChildren(el(`<p class="err-inline">Bilagan gick inte att visa – ladda om sidan.</p>`)));

    li.querySelectorAll("[data-flytt]").forEach((k) => k.addEventListener("click", () => {
      const j = index();
      utkast().bilagor = flytta(bilagor(), j, j + Number(k.dataset.flytt));
      andrad();
      rita();
      lista.querySelector(`[data-id="${b.id}"] [data-flytt="${k.dataset.flytt}"]:not(:disabled)`)?.focus();
    }));
    li.querySelector('[data-act="bort"]').addEventListener("click", () => {
      bilagor().splice(index(), 1);
      andrad();
      rita();
    });
    kopplaDra(li, b.id);
    return li;
  }

  // --- Dra i handtaget (HTML5 drag – mus) -------------------------------------------
  let drar = null;
  function kopplaDra(li, bid) {
    const handtag = li.querySelector(".lxl-handtag");
    handtag.addEventListener("pointerdown", () => (li.draggable = true));
    handtag.addEventListener("pointerup", () => (li.draggable = false));
    li.addEventListener("dragstart", (e) => {
      drar = bid;
      e.dataTransfer.effectAllowed = "move";
      e.dataTransfer.setData("text/plain", bid);
      li.classList.add("lxl-drar");
    });
    li.addEventListener("dragend", () => {
      drar = null;
      li.draggable = false;
      li.classList.remove("lxl-drar");
      lista.querySelectorAll(".lxl-slapp").forEach((x) => x.classList.remove("lxl-slapp"));
    });
  }
  const ovriga = () => [...lista.querySelectorAll(":scope > .lxl-bilaga")].filter((x) => x.dataset.id !== drar);
  const slappIndex = (y) => ovriga().filter((x) => {
    const r = x.getBoundingClientRect();
    return r.top + r.height / 2 < y;
  }).length;
  lista.addEventListener("dragover", (e) => {
    if (!drar) return;
    e.preventDefault();
    lista.querySelectorAll(".lxl-slapp").forEach((x) => x.classList.remove("lxl-slapp"));
    (ovriga()[slappIndex(e.clientY)] || lista).classList.add("lxl-slapp");
  });
  lista.addEventListener("drop", (e) => {
    if (!drar) return;
    e.preventDefault();
    const fran = bilagor().findIndex((x) => x.id === drar);
    utkast().bilagor = flytta(bilagor(), fran, slappIndex(e.clientY));
    drar = null;
    andrad();
    rita();
  });

  sektion.querySelectorAll("[data-ny]").forEach((k) => k.addEventListener("click", () => {
    if (bilagor().length >= GRANS.bilagorMax) return;
    const b = nyBilaga(k.dataset.ny, bilagor());
    bilagor().push(b);
    andrad();
    rita(b.id);
  }));

  return { rita };
}
