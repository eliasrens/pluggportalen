// ============================================================================
// Havshoppet (#968): HTML-lagret ovanpå scenen – frågan, svaren, räknaren, beskedet
// och slöjan. All text i spelet är HTML: skrift i 3D blir suddig på nivå Låg, och
// svaren ska gå att klicka på och läsas upp. Utseendet: src/styles/63-havshoppet.css.
//
// SVAREN är knappar som följer blockens rutor på skärmen (placera). Är något svar
// längre än 12 tecken, eller så brett att plattorna skulle täcka varandra (passaText),
// får blocken A, B, C, D och svaren står i rutor under frågan med samma bokstav.
// Rutorna går också att klicka på. Inget svar kortas av.
// Rätt och fel visas med ✓ och ✗, inte bara med färg.
// ============================================================================

import { RATT_PER_BIOM, SAKERT_FLAK } from "./hopp-logik.js";

export const LANGT_SVAR = 12; // tecken. Längre än så → A–D-rutor
const KORT_FRAGA = 9; // tecken: "10 × 10" är stor, en quizfråga mindre (men minst 40 px)
const TEXT_DEL = 0.32; // svarets storlek mot blockets bredd
const MINSTA_TEXT = 28, STORSTA_TEXT = 52; // px

const el = (tagg, klass, text) => {
  const e = document.createElement(tagg);
  if (klass) e.className = klass;
  if (text !== undefined) e.textContent = text;
  return e;
};
const knapp = (klass, text) => Object.assign(el("button", klass, text), { type: "button" });

/**
 * @param {object} o
 * @param {(i:number) => void} o.valj      klick eller tryck på ett svar
 * @param {(i:number) => void} o.markera   ett svar fick fokus (Tabb)
 * @param {() => void} o.sluta
 */
export function skapaPanel({ valj, markera, sluta }) {
  const stage = el("div", "adventure-stage hopp");
  stage.tabIndex = -1; // tar över fokus när svarsknapparna byts

  const topp = el("div", "hopp-topp");
  const hud = el("div", "hopp-hud");
  const raknare = el("div", "hopp-raknare");
  const prickar = el("span", "hopp-prickar");
  prickar.setAttribute("aria-hidden", "true");
  const prick = Array.from({ length: RATT_PER_BIOM }, (_, i) => {
    const p = el("i", i + 1 === SAKERT_FLAK ? "sakert" : "");
    prickar.append(p);
    return p;
  });
  const antal = el("b");
  raknare.append(prickar, antal);
  const varvEl = el("span", "hopp-varv");
  const rekordEl = el("span", "hopp-rekord");
  const slutaKnapp = knapp("hopp-sluta", "Sluta");
  slutaKnapp.addEventListener("click", sluta);
  hud.append(raknare, varvEl, rekordEl, slutaKnapp);
  const fragaEl = el("h2", "hopp-fraga");
  fragaEl.setAttribute("aria-live", "polite");
  const rutorEl = el("div", "hopp-rutor");
  topp.append(hud, fragaEl, rutorEl);

  const lager = el("div", "hopp-svar-lager");
  const besked = el("div", "hopp-besked");
  besked.setAttribute("role", "status");
  besked.hidden = true;
  const slojan = el("div", "hopp-sloja");
  stage.append(topp, lager, slojan, besked);

  let alternativ = [], bokstaver = false;
  let svar = []; // [{ block, ruta | null, lage }]
  let rullat = []; // [{ e, fore, efter }] det som skrollaTillBesked flyttade

  /** Det som kan rulla runt spelytan: sidan, eller ramen i helskärm. */
  function omgivning() {
    const ut = [];
    for (let e = stage.parentElement; e; e = e.parentElement) ut.push(e);
    return ut;
  }

  /** En svarsknapp: ett block eller en ruta. */
  function svarsknapp(klass, i, delar) {
    const k = knapp(klass);
    k.setAttribute("data-svar", String(i));
    const tecken = el("span", "hopp-tecken");
    tecken.setAttribute("aria-hidden", "true");
    k.append(...delar);
    (klass === "hopp-block" ? delar[0] : k).append(tecken); // på plattan, inte på hela blocket
    k.addEventListener("click", () => valj(i));
    k.addEventListener("focus", () => markera(i));
    return { k, tecken };
  }
  const allaKnappar = (s) => [s.block, s.ruta].filter(Boolean);

  /** Knapparna är på väg bort: Tabb och tangenterna fortsätter från spelytan. */
  function slappFokus() {
    const nu = document.activeElement;
    if (nu && stage.contains(nu) && nu.hasAttribute("data-svar")) stage.focus({ preventScroll: true });
  }

  function satLast(last) {
    stage.classList.toggle("last", last);
    for (const s of svar) for (const { k } of allaKnappar(s)) k.setAttribute("aria-disabled", String(last));
  }

  function byggSvar() {
    slappFokus();
    svar = alternativ.map((a, i) => {
      const bokstav = "ABCD"[i];
      const block = svarsknapp("hopp-block", i, [el("span", "hopp-platta", bokstaver ? bokstav : a.text)]);
      if (!bokstaver) return { block, ruta: null };
      block.k.tabIndex = -1; // rutan med svaret är den som läses upp
      block.k.setAttribute("aria-hidden", "true");
      return { block, ruta: svarsknapp("hopp-ruta", i, [el("b", "", bokstav), el("span", "", a.text)]) };
    });
    lager.replaceChildren(...svar.map((s) => s.block.k));
    rutorEl.replaceChildren(...svar.filter((s) => s.ruta).map((s) => s.ruta.k));
    rutorEl.hidden = !bokstaver;
    satLast(true);
  }

  return {
    stage,
    /** Står svaren i A–D-rutor? */
    get bokstaver() { return bokstaver; },
    /** Så många px frågan täcker upptill. */
    topp: () => topp.offsetTop * 2 + topp.offsetHeight,
    /**
     * Spelytan blir minst så hög, eller så hög som den brukar vara. Sidan ligger kvar där den är rullad:
     * medan höjden mäts är ytan lägre, och då kan webbläsaren flytta den.
     * @returns {{bredd:number, hojd:number}} px
     */
    satMinst(minst) {
      const fore = omgivning().map((e) => [e, e.scrollTop]);
      stage.style.minHeight = "";
      if (minst > stage.clientHeight) stage.style.minHeight = `${minst}px`;
      const matt = { bredd: stage.clientWidth, hojd: stage.clientHeight };
      for (const [e, y] of fore) if (e.scrollTop !== y) e.scrollTop = y;
      return matt;
    },
    visaFraga({ text, alternativ: nya }) {
      alternativ = nya;
      bokstaver = nya.some((a) => a.text.length > LANGT_SVAR);
      fragaEl.textContent = text;
      fragaEl.classList.toggle("lang", text.length > KORT_FRAGA);
      byggSvar();
    },
    /**
     * Sätt svarens storlek efter blockens bredd, eller mindre om de annars inte får plats.
     * @param {(plattor:{bredder:number[], hojd:number}) => boolean} ryms
     * @returns {boolean} false: de får inte plats ens i minsta storleken, använd bokstaver
     */
    passaText(blockbredd, ryms) {
      const plattor = svar.map((s) => s.block.k.children[0]);
      let px = Math.min(STORSTA_TEXT, Math.max(MINSTA_TEXT, Math.round(blockbredd * TEXT_DEL)));
      for (;;) {
        lager.style.fontSize = `${px}px`;
        if (ryms({ bredder: plattor.map((p) => p.offsetWidth), hojd: plattor[0].offsetHeight })) return true;
        if (px === MINSTA_TEXT) return false;
        px = Math.max(MINSTA_TEXT, px - 6);
      }
    },
    bytTillBokstaver() {
      bokstaver = true;
      byggSvar();
    },
    satLast,
    /** Lägg knapparna över blocken. synlig = 0–1 medan de flyter in. */
    placera(rutor, synlig) {
      lager.style.opacity = String(synlig);
      rutor.forEach((r, i) => {
        const s = svar[i];
        const lage = [r.x, r.y, r.w, r.h].map((v) => Math.round(v * 2) / 2).join(" ");
        if (!s || s.lage === lage || s.block.k.classList.contains("fel")) return; // ✗ sjunker inte med blocket
        s.lage = lage;
        const { style } = s.block.k;
        const [x, y, w, h] = lage.split(" ");
        style.transform = `translate(${x}px, ${y}px)`;
        style.width = `${w}px`;
        style.height = `${h}px`;
      });
    },
    markera(vald) {
      svar.forEach((s, i) => { for (const { k } of allaKnappar(s)) k.classList.toggle("vald", i === vald); });
    },
    /** Visa hur det gick: "ratt" eller "fel" på svar i. */
    visaSvar(i, hur) {
      for (const { k, tecken } of allaKnappar(svar[i])) {
        k.classList.add(hur);
        tecken.textContent = hur === "ratt" ? "✓" : "✗";
      }
    },
    /** Blocken sjunker: ta bort deras knappar. A–D-rutorna står kvar till nästa fråga. */
    tomBlock() {
      slappFokus();
      lager.replaceChildren();
    },
    visaBesked(rubrik, rad = "") {
      besked.replaceChildren(el("b", "", rubrik), ...(rad ? [el("span", "", rad)] : []));
      besked.hidden = false;
    },
    /** Beskedet ska synas helt, också när spelytan är högre än skärmen. */
    skrollaTillBesked() {
      rullat = omgivning().map((e) => ({ e, fore: e.scrollTop }));
      besked.scrollIntoView?.({ block: "nearest" });
      rullat = rullat.map((r) => ({ ...r, efter: r.e.scrollTop })).filter((r) => r.efter !== r.fore);
    },
    /** Tillbaka dit sidan var före beskedet. Har eleven själv rullat sedan dess ligger den kvar. */
    skrollaTillbaka() {
      for (const { e, fore, efter } of rullat) if (Math.abs(e.scrollTop - efter) < 1) e.scrollTop = fore;
      rullat = [];
    },
    /** Beskedet står kvar över en ny fråga: visa så mycket av det som går med frågan kvar i bild. */
    skrollaTillBeskedOchFraga() {
      if (besked.hidden || fragaEl.getBoundingClientRect().top < 0) return; // eleven har själv rullat förbi frågan
      besked.scrollIntoView?.({ block: "nearest" });
      fragaEl.scrollIntoView?.({ block: "nearest" });
    },
    doljBesked() { besked.hidden = true; },
    satLage({ raknare: n, varv, rekord, biom }) {
      antal.textContent = `${n} av ${RATT_PER_BIOM}`;
      prick.forEach((p, i) => p.classList.toggle("klar", i < n));
      varvEl.textContent = varv > 1 ? `${biom}, varv ${varv}` : biom;
      rekordEl.textContent = `Rekord ${rekord}`;
    },
    /** himmel = färgen på biomet som kommer, så att bytet inte blinkar till. */
    sloja(pa, himmel) {
      if (himmel !== undefined) slojan.style.background = `#${himmel.toString(16).padStart(6, "0")}`;
      slojan.classList.toggle("pa", pa);
    },
  };
}
