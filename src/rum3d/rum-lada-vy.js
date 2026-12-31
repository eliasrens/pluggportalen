// ============================================================================
// Rummet i 3D (#1011): lådan längst ner på skärmen.
//
//   const vy = skapaLadaVy({ m, spar, bilder, vid })
//     vid { laggUt(id), tagUr(id), draUr(id, e), farg(id), golv(id), fonster(pa) }
//   vy.el, vy.rita(), vy.fokus(id)      rita() bygger bara om när innehållet är ett annat
//   vy.markera("hit" | null)           en sak hålls över lådan
//   vy.over(y)                         släpps saken här läggs den i lådan
//   vy.matt()                          lådan har fått en annan bredd
//
// Ett klick ställer saken på en ledig plats. Drag tar ut den under pekaren. Med tangentbordet
// (klick utan pekare) hålls den i, och flyttas med pilarna. Ett finger i
// sidled bläddrar om det finns mer i lådan åt det hållet. Annars tar det ut saken, som uppåt.
// ============================================================================

import { arPokalNyckel } from "../hitta-ratt/hr-pokal.js";
import { DEFAULT_PALETTE_ID, ROOM_PALETTES } from "../room-palettes.js";
import { sakSvg } from "./rum-bild.js";
import { ladan } from "./rum-lada.js";
import { djurNyckel } from "./rum-ledigt.js";
import { fonsterPlats } from "./rum-plats.js";
import { kortNamn } from "./rum-pokalnamn.js";
import { GOLV, MAX_DJUR, MAX_SAKER } from "./rum-tal.js";
import { tomLada } from "./rum-tips.js";

const DRAG_PX = 8;
const TEXT = {
  djur: `Dina djur väntar i lådan. Välj upp till ${MAX_DJUR} som ska vara här.`,
  djurRum: `Välj upp till ${MAX_DJUR} djur som ska vara här.`,
  djurFullt: `Det får plats ${MAX_DJUR} djur. Lägg tillbaka ett först.`,
  fullt: `Rummet är fullt. Det får plats ${MAX_SAKER} saker. Lägg tillbaka en först.`,
  tomt: "Allt härifrån står framme.",
  fonster: "Dra fönstret längs väggen för att flytta det.",
};
const ANNAT = { id: "annat", namn: "📦 Annat" };
const FONSTERBILD = `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><g fill="#bfe6f7" stroke="#3b3350" stroke-width="5" stroke-linejoin="round">`
  + `<rect x="14" y="12" width="72" height="70" rx="5"/><path d="M50 12 V82 M14 47 H86"/><rect x="7" y="80" width="86" height="10" rx="4" fill="#fff8ea"/></g></svg>`;
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Ett kort namn är bara för ögat. Skärmläsaren får hela. */
const namnHtml = (namn, kort) => (!kort || kort === namn ? `<span class="rum3d-namn">${esc(namn)}</span>`
  : `<span class="rum3d-namn" aria-hidden="true">${esc(kort)}</span><span class="rum3d-lasbar">${esc(namn)}</span>`);
const sakHtml = ({ id, namn, kort, antal, ute, bild }) => `<button type="button" class="rum3d-sak" data-sak="${esc(id)}" title="${esc(namn)}">
  <span class="rum3d-bild" aria-hidden="true">${bild}</span>${namnHtml(namn, kort)}
  ${antal === undefined ? "" : `<span class="rum3d-antal"><span class="rum3d-lasbar">, kvar i lådan: </span>${antal}</span>`}${ute ? `<span class="rum3d-antal"><span class="rum3d-lasbar">, </span>${ute}</span>` : ""}</button>`;
const valHtml = (slag, id, namn, ruta, vald) => `<button type="button" class="rum3d-sak rum3d-val" data-${slag}="${esc(id)}" aria-pressed="${vald}">
  <span class="rum3d-bild" aria-hidden="true">${ruta}</span><span class="rum3d-namn">${esc(namn)}</span></button>`;

export function skapaLadaVy({ m, spar, bilder, vid }) {
  const el = document.createElement("section");
  el.className = "rum3d-lada";
  el.setAttribute("aria-label", "Lådan");
  el.innerHTML = `<div class="rum3d-flikar" role="group" aria-label="Välj vad du vill ändra"></div>
    <p class="rum3d-tips" hidden></p><div class="rum3d-hylla"></div>`;
  const [flikar, tips, hylla] = el.children;
  let aktiv = null, ritat = "";
  const rullat = new Map(); // flik → hur långt den är rullad

  function innehall() {
    const { flikar: saker, djur, djurUte, okanda } = ladan(spar.sd, { pokaler: spar.pokaler });
    const bild = (id, steg) => (arPokalNyckel(id) && bilder.iScenen(id)) || sakSvg(id, steg);
    const ut = saker.map((f) => ({ ...f, saker: f.saker.map((s) => ({ ...s, kort: kortNamn(s.id, spar.pokaler), bild })) }));
    if (okanda.length) ut.push({ ...ANNAT, saker: okanda.map((s) => ({ ...s, namn: "Hemlig sak", bild })) });
    const { rum } = m, andra = djurUte.filter((d) => d.rum !== rum.index), harDjur = djur.length || djurUte.length;
    if (harDjur) {
      const fullt = Object.keys(rum.djur).length >= MAX_DJUR;
      ut.push({ id: "djur", namn: "🐾 Djur", tips: fullt ? TEXT.djurFullt : djur.length ? TEXT.djur : andra.length ? TEXT.djurRum : TEXT.tomt,
        saker: [...djur, ...andra].map((d) => ({ id: djurNyckel(d.id), namn: bilder.namn(d), ute: "rum" in d ? `I rum ${d.rum + 1}` : "", bild: () => bilder.iLadan(d) })) });
    }
    const fonster = !!fonsterPlats(rum);
    ut.push(
      { id: "farg", namn: "🎨 Väggfärg", html: Object.entries(ROOM_PALETTES).map(([id, p]) => valHtml("farg", id, p.namn,
        `<i class="rum3d-farg" style="background:linear-gradient(${p.wall} 0 62%, ${p.wall2} 62%)"></i>`, id === (rum.paletteId || DEFAULT_PALETTE_ID))).join("") },
      { id: "golv", namn: "🟫 Golv", html: GOLV.map((g) => valHtml("golv", g.id, g.namn, `<i class="rum3d-farg rum3d-golv-${g.id}"></i>`, g.id === rum.golv)).join("") },
      { id: "fonster", namn: "🪟 Fönster", tips: fonster ? TEXT.fonster : "", html: valHtml("fonster", fonster ? "" : "1", fonster ? "Ta ner fönstret" : "Sätt upp fönstret", FONSTERBILD, false) },
    );
    // Inga saker i lådan: raden om det står på fliken som öppnas först, också när det är djuren.
    if (!saker.length && !okanda.length) ut[0].tips = [tomLada(spar), ut[0].tips === TEXT.tomt ? "" : ut[0].tips].filter(Boolean).join(" ");
    return ut;
  }

  function rita() {
    const alla = innehall();
    // En flik som blev tom står kvar tills eleven väljer en annan.
    if (aktiv && !alla.some((f) => f.id === aktiv.id)) alla.unshift({ ...aktiv, saker: [], html: undefined, tips: TEXT.tomt });
    const flik = alla.find((f) => f.id === aktiv?.id) ?? alla[0];
    aktiv = { id: flik.id, namn: flik.namn };
    const fullt = flik.saker?.length && flik.id !== "djur" && Object.keys(m.rum.saker).length >= MAX_SAKER;
    const rad = fullt ? TEXT.fullt : flik.tips || "";
    const nytt = JSON.stringify([alla.map((f) => f.id), aktiv.id, rad, flik.html ?? flik.saker.map((s) => [s.id, s.namn, s.antal, s.steg, s.ute])]);
    if (nytt === ritat) return;
    ritat = nytt;
    const fokus = el.contains(document.activeElement) ? document.activeElement : null;
    const [flikId, sakId] = [fokus?.dataset.flik, fokus?.dataset.sak], valet = fokus?.classList.contains("rum3d-val") ? [...hylla.children].indexOf(fokus) : -1;

    flikar.innerHTML = alla.map((f) => `<button type="button" class="rum3d-flik" data-flik="${f.id}" aria-pressed="${f.id === aktiv.id}">${esc(f.namn)}</button>`).join("");
    tips.hidden = !rad;
    tips.textContent = rad;
    hylla.innerHTML = (flik.html ?? flik.saker.map((s) => sakHtml({ ...s, bild: s.bild(s.id, s.steg) })).join(""))
      + `<a class="rum3d-sak rum3d-shop" href="#/elev/shop"><span class="rum3d-bild" aria-hidden="true">🛍️</span><span class="rum3d-namn">Fler saker i shoppen</span></a>`;
    hylla.scrollLeft = rullat.get(aktiv.id) ?? 0;
    matt();
    if (flikId) flikar.querySelector(`[data-flik="${flikId}"]`)?.focus();
    else if (sakId) vy.fokus(sakId);
    else if (valet >= 0) hylla.children[valet]?.focus();
  }

  /** Åt vilka håll det finns mer. Klasserna säger åt webbläsaren att rulla åt just dem (touch-action). */
  function matt() {
    const max = hylla.scrollWidth - hylla.clientWidth, { scrollLeft } = hylla;
    hylla.classList.toggle("rum3d-framat", scrollLeft < max - 1);
    hylla.classList.toggle("rum3d-bakat", max > 1 && scrollLeft > 1);
  }
  const bladdrar = (dx) => hylla.classList.contains(dx < 0 ? "rum3d-framat" : "rum3d-bakat");

  flikar.addEventListener("click", (e) => {
    const flik = e.target.closest("[data-flik]");
    if (!flik) return;
    aktiv = { id: flik.dataset.flik, namn: flik.textContent };
    rita();
    flikar.querySelector('[aria-pressed="true"]')?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
  });
  hylla.addEventListener("scroll", () => {
    if (aktiv) rullat.set(aktiv.id, hylla.scrollLeft);
    matt();
  }, { passive: true });
  for (const rad of [flikar, hylla]) {
    rad.addEventListener("wheel", (e) => {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX) || rad.scrollWidth <= rad.clientWidth) return;
      e.preventDefault();
      rad.scrollLeft += e.deltaY;
    }, { passive: false });
  }

  let nere = null, drogs = false; // pekaren nere på en sak
  // På dokumentet: en snabb rörelse kan lämna lådan innan den märkts här.
  const lyssnar = { pointermove: ror, pointerup: slappt, pointercancel: slappt };
  function slappt() {
    nere = null;
    for (const [typ, fn] of Object.entries(lyssnar)) document.removeEventListener(typ, fn);
  }
  function ror(e) {
    const dx = e.clientX - nere.x, dy = e.clientY - nere.y;
    if (nere.pekare !== e.pointerId || Math.hypot(dx, dy) < DRAG_PX) return;
    if (e.pointerType === "touch" && Math.abs(dx) > Math.abs(dy) && bladdrar(dx)) return;
    const { id } = nere;
    slappt();
    drogs = true;
    vid.draUr(id, e);
  }
  hylla.addEventListener("pointerdown", (e) => {
    const sak = e.button > 0 ? null : e.target.closest("[data-sak]");
    slappt();
    drogs = false;
    if (!sak) return;
    nere = { id: sak.dataset.sak, x: e.clientX, y: e.clientY, pekare: e.pointerId };
    for (const [typ, fn] of Object.entries(lyssnar)) document.addEventListener(typ, fn);
  });
  hylla.addEventListener("dragstart", (e) => e.preventDefault());

  hylla.addEventListener("click", (e) => {
    const knapp = e.target.closest("button");
    if (!knapp) return;
    const { sak, farg, golv, fonster } = knapp.dataset;
    if (sak !== undefined) {
      if (e.detail === 0) vid.tagUr(sak); // tangentbordet
      else if (!drogs) vid.laggUt(sak);
    } else if (farg !== undefined) vid.farg(farg);
    else if (golv !== undefined) vid.golv(golv);
    else vid.fonster(!!fonster);
  });

  const vy = {
    el,
    rita,
    matt,
    /** Sätter fokus på saken, eller på det som nu ligger först. */
    fokus(id) {
      const sak = [...hylla.querySelectorAll("[data-sak]")].find((k) => k.dataset.sak === id) ?? hylla.querySelector("button, a");
      sak?.focus();
    },
    /** Allt i höjd med lådan och nedanför: ett finger som dras i sidled ur den hamnar ofta bredvid. */
    over: (y) => y >= el.getBoundingClientRect().top,
    markera(vad) { el.classList.toggle("rum3d-hit", vad === "hit"); },
  };
  return vy;
}
