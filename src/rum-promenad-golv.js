// ============================================================================
// Pluggporten – rummets golv-geometri + drag-kärna (delad)
// ----------------------------------------------------------------------------
// 1. Promenad-AI:ns golvzon (rum-promenad.js): pickTarget, seekStep OCH den
//    hårda re-clampen i walkStep.
// 2. Inrednings-kärnan (#490) som Mitt rum (varld-rum.js) och Klasscentrets
//    rum (rum-inredning.js → klasscenter/kc-rum-vy.js) DELAR: drag-klamringen
//    (golv/vägg/fönster), ritordningen, startplatsen för en ny sak, placerings-
//    nycklarna, sak-noden och pekar-pipelinen (kopplaRumDrag).
// Kärnan bor här – inte i en ny fil – eftersom varld-rum.js ligger i den
// statiska bootgrafen och nya bootfiler är förbjudna (#271: Pages-deployen är
// inte atomär). Allt utom kopplaRumDrag är ren matematik/strängar utan DOM, så
// det regressionstestas fristående (test/rum-promenad-golv.test.js,
// test/rum-inredning.test.js); kopplaRumDrag rör DOM:en först när den anropas.
//
// Regression #63: husdjur (t.ex. E:s hund) gick upp på väggarna igen. Rotorsaken
// var att halfH mättes på HELA rum-noden (som är center-ankrad och även innehåller
// namn-etiketten under spriten) → halfH blåstes upp → golvzonens minY sköts uppåt
// och släppte djurets centrum, och därmed fötterna, upp på väggen. Fixen: mät
// själva spriten (.ri-emoji) och re-klampa varje steg mot denna zon.
// ============================================================================

import { FLOOR_TOP } from "./art-room.js";

/** Klampa ett tal till [min, max] (min vinner om intervallet är inverterat). */
export const clampRange = (v, min, max) => Math.max(min, Math.min(max, v));

// --- Rummets ram (#926: små rum) ---------------------------------------------
// Ramen är rummets golv/vägg i SIDLED, i procent av scenbredden: { l, r }. Ett
// normalt rum fyller scenen (0–100); ett litet rum (rooms[i].storlek "litet",
// data-room.js) har halva golvet – mittenhalvan, med husväggen ritad på sidorna
// (art-room.js). Djupet (golvlinjen FLOOR_TOP → botten) är detsamma. Allt som
// klampar i sidled tar ramen; utan ram (eller normal ram) är matten exakt som förr.
export const RAM_NORMAL = Object.freeze({ l: 0, r: 100 });
export const RAM_LITET = Object.freeze({ l: 25, r: 75 });

/** Ramen för en rumsstorlek ("litet" → RAM_LITET, annat/saknat → RAM_NORMAL). */
export const rumRam = (storlek) => (storlek === "litet" ? RAM_LITET : RAM_NORMAL);

/** Är ramen smalare än scenen (ett litet rum)? */
export const arSmalRam = (ram) => !!ram && (ram.l > 0 || ram.r < 100);

/** x (procent av ett helt rum, 0–100) mappat in i ramen – normal ram = oförändrat. */
export const iRamen = (x, ram = RAM_NORMAL) => ram.l + (x * (ram.r - ram.l)) / 100;

/**
 * Ramen som klassen .rum-litet + CSS-variabler på scenen (--rum-l/--rum-r i
 * procent, --rum-andel = golvets andel av bredden) åt det som klampar i CSS
 * (fönstret, Bråkdraken i rum-drake.js). Ett normalt rum får varken klass eller
 * variabler – exakt som förr. (Rör DOM:en.)
 */
export function applyRam(stage, ram) {
  stage.classList.toggle("rum-litet", arSmalRam(ram));
  for (const [k, v] of [["--rum-l", `${ram.l}%`], ["--rum-r", `${ram.r}%`], ["--rum-andel", String((ram.r - ram.l) / 100)]]) {
    if (arSmalRam(ram)) stage.style.setProperty(k, v);
    else stage.style.removeProperty(k);
  }
}

/**
 * Golvzonen (i procent av scenen) ett djur får ha sitt CENTRUM i, utifrån dess
 * halva bredd/höjd (mätt på själva spriten, inte hela noden). Modellen: djuret
 * står med fötterna vid `centrum + halfH`, så `minY = FLOOR_TOP + 4 - halfH`
 * håller fötterna på golvytan (FLOOR_TOP) medan `Math.max(halfH, …)` ser till att
 * ett stort djurs ÖVERKANT (centrum − halfH) inte skjuts av skärmen.
 * @param {number} halfW  halva spritebredden i procent av scenen
 * @param {number} halfH  halva spritehöjden i procent av scenen
 * @param {{l:number, r:number}} [ram]  rummets ram i sidled (#926, små rum)
 */
export function petWalkZone(halfW, halfH, ram = RAM_NORMAL) {
  return {
    minX: Math.max(ram.l + 3, ram.l + halfW),
    maxX: Math.min(ram.r - 3, ram.r - halfW),
    minY: Math.max(halfH, FLOOR_TOP + 4 - halfH),
    maxY: 100 - halfH,
  };
}

// --- Inrednings-kärnan (#490) ----------------------------------------------

/** Som ui.js clamp (max vinner om intervallet är inverterat, NaN → min). */
function klampa(n, min, max) {
  n = Number(n);
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, n));
}

/**
 * Var en dragen sak får stå (procent av scenen). Hela saken hålls innanför
 * scenkanterna; golvsaker (zon "golv") nere i golvzonen, fönstret (zon
 * "fonster") med centrum ovanför golvlinjen, väggdekor (zon "vagg") får hela
 * väggen. halfW/halfH = halva sakens bredd/höjd i procent av scenen. ram =
 * rummets ram i sidled (#926: ett litet rum håller saken inom mittenhalvan).
 */
export function dragPos({ px, py, halfW, halfH, zon, golvTopp = FLOOR_TOP, ram = RAM_NORMAL }) {
  const x = klampa(px, ram.l + halfW, ram.r - halfW);
  let minY = halfH;
  let maxY = 100 - halfH;
  if (zon === "fonster") {
    maxY = golvTopp; // fönstrets centrum korsar aldrig golvlinjen
  } else if (zon === "golv") {
    minY = Math.max(halfH, golvTopp + 4 - halfH);
  }
  return { x, y: klampa(py, minY, maxY) };
}

/**
 * Bänkraden (#923): en dragen sak med `rad` (köksmodulerna) snäpper kant i kant
 * mot en granne i samma rad när kanterna kommer nära – samma underkant, ingen
 * glipa. Rutor i procent av scenen: centrum x/y + halfW/halfH. Ingen granne
 * inom räckhåll (eller platsen skulle hamna utanför scenen) → pos oförändrad.
 */
export const SNAPP_AVSTAND = 2.5;

export function snappaRad(pos, { halfW, halfH, ram = RAM_NORMAL }, grannar) {
  const iRaden = (g) => Math.abs(pos.y + halfH - (g.y + g.halfH)) <= SNAPP_AVSTAND * 2;
  // En plats där en annan granne redan står (B intill A) är upptagen.
  const upptagen = (x, g) => grannar.some((o) => o !== g && iRaden(o) && Math.abs(o.x - x) < o.halfW + halfW - 0.5);
  let bast = null;
  for (const g of grannar) {
    if (!iRaden(g)) continue;
    for (const sida of [-1, 1]) {
      const x = g.x + sida * (g.halfW + halfW);
      const d = Math.abs(pos.x - x);
      if (d > SNAPP_AVSTAND || x < ram.l + halfW || x > ram.r - halfW || (bast && d >= bast.d) || upptagen(x, g)) continue;
      bast = { d, x, y: g.y + g.halfH - halfH };
    }
  }
  return bast ? { x: +bast.x.toFixed(2), y: +bast.y.toFixed(2) } : pos;
}

/**
 * Placeringarnas nycklar i ritordning: stigande rang(nyckel), lika rang
 * behåller nyckelordningen (stabil sortering). Mitt rum: platta golvsaker
 * (mattor) rang 0, resten 1; Klasscentret: sparat z.
 */
export function ordnaNycklar(placements, rang) {
  return Object.keys(placements).sort((a, b) => rang(a) - rang(b));
}

// Utspritt startläge för en NY sak från lådan: golvsaker sprids i sidled längs
// golvet, väggdekor längs väggen. Vi cyklar genom ett utspritt x-mönster
// (mitten först, sedan ut mot kanterna) utifrån hur många saker som redan står
// i samma zon, och radar i höjdled när ett varv är fullt. Så staplas aldrig
// flera nyplacerade saker på exakt samma punkt ("klump mot mitten").
const SPREAD_X = [50, 30, 70, 20, 80, 40, 60, 15, 85];

/** Nästa lediga startplats i zonen (golv = true). arGolv(nyckel) → bool.
 * Mönstret pressas in i rummets ram (#926) – ett litet rum sprider inom sin halva. */
export function nastaPlats(placements, golv, arGolv, ram = RAM_NORMAL) {
  const n = Object.keys(placements).filter((k) => arGolv(k) === golv).length;
  const x = iRamen(SPREAD_X[n % SPREAD_X.length], ram);
  const row = Math.floor(n / SPREAD_X.length);
  const y = golv ? 78 - (row % 2) * 8 : 32 + (row % 2) * 12;
  return { x, y };
}

/**
 * Unik placerings-nyckel för ett NYTT exemplar av en sak. Första exemplaret
 * får det rena sak-id:t (bakåtkompatibelt med gammal data och enrums-hus),
 * extra exemplar får "<id>#<n>".
 */
export function nyPlaceringsNyckel(placements, id) {
  if (!(id in placements)) return id;
  let n = 2;
  while (`${id}#${n}` in placements) n++;
  return `${id}#${n}`;
}

/**
 * En placerad sak (.room-item) som HTML-sträng. Bredd/höjd (w/h i rums-
 * enheter) skalas med scenBREDDEN (1cqw = 1 % av scen), cap:ad per enhet, se
 * .varld-lager.room-stage i styles.css → saken upptar samma andel av scenen
 * vid varje bredd (ingen ihopklumpning). cqw skrivs DIREKT här (inte via en
 * egen var) – annars resolvas den mot fel container i Chromium. calc →
 * faktiskt layoutmått, så drag-clampen (offsetWidth/Height) följer med.
 * taBort = false → ingen 🗑️ (läsläge). spegel = konsten visas spegelvänd
 * (↔ Vänd / andra sidan, #699) – bara bilden, inte 🗑️ eller noden.
 * ram (#926): i ett litet rum klampas left i CSS så HELA saken (w/2 enheter åt
 * var sida) står innanför ramen vid varje scenbredd; normal ram → bara x %.
 */
export const RUM_ENHET = "min(var(--rum-koeff, 2.5) * 1cqw, var(--rum-cap, 25px))";

export function rumSakHtml({ key, x, y, titel, art, w, h, vald = false, taBort = true, spegel = false, ram = RAM_NORMAL }) {
  const enhet = RUM_ENHET;
  return `<div class="room-item${vald ? " selected" : ""}"
        data-id="${key}" style="left:${ramLeft(x, w, ram, enhet)};top:${y}%" title="${titel}">
        <span class="ri-emoji${spegel ? " spegel" : ""}" style="width:calc(${w} * ${enhet});height:calc(${h} * ${enhet})">${art}</span>
        ${taBort ? `<button class="ri-remove" data-remove="${key}" title="Plocka bort">🗑️</button>` : ""}
      </div>`;
}

/**
 * CSS-värdet för left på en sak som är w enheter bred (#926). Normal ram →
 * "x%" (exakt som förr); smal ram → clamp så hela saken står innanför ramen.
 */
export function ramLeft(x, w, ram = RAM_NORMAL, enhet = RUM_ENHET) {
  if (!arSmalRam(ram)) return `${x}%`;
  return `clamp(${ram.l}% + ${w / 2} * ${enhet}, ${x}%, ${ram.r}% - ${w / 2} * ${enhet})`;
}

/**
 * ⟳ Rotera / ↔ Vänd-knapparna (#699) vid en markerad sak, som EGEN nod i
 * scenen (inte inuti saken – då kunde senare ritade saker skymma knapparna
 * och sakens ritordning ändras inte). Hamnar ovanför saken när den står lågt
 * (golvet) och under den när den sitter högt (väggen). h = sakens höjd i
 * enheter, enhet = scenens längdenhet (RUM_ENHET i rummet). null = inga knappar.
 */
export function sakVerktygHtml({ key, x, y, h, enhet = RUM_ENHET, rotera = false, vand = false }) {
  if (!rotera && !vand) return null;
  const upp = y > 50;
  const top = `calc(${y}% ${upp ? "-" : "+"} ${h / 2} * ${enhet})`;
  return `<div class="sak-verktyg${upp ? " upp" : ""}" style="left:clamp(64px, ${x}%, calc(100% - 64px));top:${top}">` +
    (rotera ? `<button type="button" class="sak-verktyg-knapp" data-rotera="${key}" title="Rotera (R)" aria-label="Rotera">⟳</button>` : "") +
    (vand ? `<button type="button" class="sak-verktyg-knapp" data-vand="${key}" title="Vänd (F)" aria-label="Vänd">↔</button>` : "") +
    `</div>`;
}

/**
 * Tangenterna R (rotera) och F (vänd) för en markerad sak (#699). Lyssnaren
 * sitter på document och tar bort sig själv när scenen lämnat DOM:en.
 * aktiv() → true när scenen syns och tar emot tangenter; gor(typ) utför
 * "rot"/"flip" på den markerade saken (gör inget om ingen är markerad).
 */
export function kopplaVridTangenter(stage, { aktiv, gor }) {
  function onKey(e) {
    if (!stage.isConnected) {
      document.removeEventListener("keydown", onKey);
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    const t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    const k = e.key.toLowerCase();
    const typ = k === "r" ? "rot" : k === "f" ? "flip" : null;
    if (!typ || !aktiv()) return;
    if (gor(typ)) e.preventDefault();
  }
  document.addEventListener("keydown", onKey);
}

/**
 * Dra-och-släpp i en rumsscen (pointer events, procentbaserat). Samma
 * pipeline för saker (data-id) och djur (data-pet-id); 🗑️ (data-remove) och
 * ✏️ (data-rename) hanteras som klick och startar ingen drag.
 *
 * @param {HTMLElement} stage
 * @param {object} h
 * @param {(node:HTMLElement) => ("golv"|"vagg"|"fonster"|null)} h.zon
 *        nodens zon; null = får inte dras (läsläge)
 * @param {() => void} [h.tomYta]  pointerdown utanför alla saker
 * @param {(drag:object, x:number, y:number) => ({x:number, y:number}|void)} h.flytt
 *        ny klamrad plats (noden flyttas av kärnan efteråt, till en returnerad
 *        justerad plats om flytt ger en – bänkraden snäpper, #923)
 * @param {(drag:object) => void} h.slapp  drag.moved = false → det var ett klick
 * @param {number} [h.golvTopp]
 * @param {() => {l:number, r:number}} [h.ram]  aktiva rummets ram (#926, små rum)
 * @returns {{ pagar: () => (object|null) }}  pågående drag (id, petId, node …)
 */
export function kopplaRumDrag(stage, { zon, tomYta, flytt, slapp, golvTopp = FLOOR_TOP, ram = () => RAM_NORMAL }) {
  let drag = null;
  stage.addEventListener("pointerdown", (e) => {
    // ⟳/↔-knapparna (#699) är klick – inte tom yta (som skulle avmarkera).
    if (e.target.closest(".sak-verktyg")) return;
    const node = e.target.closest(".room-item");
    if (!node) {
      tomYta?.();
      return;
    }
    if (e.target.closest("[data-remove]") || e.target.closest("[data-rename]")) return;
    const z = zon(node);
    if (!z) return;
    const rect = stage.getBoundingClientRect();
    drag = {
      id: node.dataset.id || null,
      petId: node.dataset.petId || null,
      node, rect, zon: z, moved: false, startX: e.clientX, startY: e.clientY,
      // Halva sakens bredd/höjd i procent av scenen → hela saken hålls
      // innanför rummet (saker är centrerade med translate(-50%,-50%)).
      halfW: ((node.offsetWidth / rect.width) * 100) / 2,
      halfH: ((node.offsetHeight / rect.height) * 100) / 2,
      ram: ram(),
    };
    node.setPointerCapture(e.pointerId);
    node.classList.add("dragging");
  });

  stage.addEventListener("pointermove", (e) => {
    if (!drag) return;
    if (Math.abs(e.clientX - drag.startX) > 3 || Math.abs(e.clientY - drag.startY) > 3) {
      drag.moved = true;
    }
    // Pekarens sista punkt (px) – t.ex. "släppt på en dörr" (#698).
    drag.lastX = e.clientX;
    drag.lastY = e.clientY;
    const { x, y } = dragPos({
      px: ((e.clientX - drag.rect.left) / drag.rect.width) * 100,
      py: ((e.clientY - drag.rect.top) / drag.rect.height) * 100,
      halfW: drag.halfW, halfH: drag.halfH, zon: drag.zon, golvTopp, ram: drag.ram,
    });
    const p = flytt(drag, x, y) || { x, y };
    drag.node.style.left = p.x + "%";
    drag.node.style.top = p.y + "%";
  });

  function endDrag() {
    if (!drag) return;
    const d = drag;
    d.node.classList.remove("dragging");
    slapp(d);
    drag = null;
  }
  stage.addEventListener("pointerup", endDrag);
  stage.addEventListener("pointercancel", endDrag);
  return { pagar: () => drag };
}
