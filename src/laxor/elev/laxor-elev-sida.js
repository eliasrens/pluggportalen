// ============================================================================
// Läxor (#939, spec docs/UTVECKLINGSUPPDRAG_LAXOR.md §5.2): elevens läxsida.
//   #/elev/laxor          Den här veckan + Senare (nästa vecka och framåt),
//                         sorterat på klarTill, + Tidigare läxor hopfällt
//                         (4 veckor, perVecka-formen)
//   #/elev/laxor?id=<id>  en läxa: beskrivningen och bilagorna i ordning
// Routen ligger i app.js med DYNAMISK import (#271) och nås även under
// fokusläge och veckoschema (sparrMal, test/laxor-grind.test.js).
// Läxorna kommer ur bevakaren (laxor-watch.js) – sidan läser inga listor själv.
// Försenat är lugnt orange, aldrig rött.
// ============================================================================

import { app, el, escHtml, flash, loading, renderTopbar } from "../../ui.js";
import { currentStudentId, isLoggedIn, isTeacher, utgangenElevId } from "../../auth.js";
import { minnsMal } from "../../inloggning-mal.js";
import { serverNow } from "../../data-class-lock.js";
import { bilageIkon, bilagetyp } from "../bilagetyper.js";
import { grupperaElevLaxor } from "../veckans-laxor.js";
import { amneFarg, delaAktuella, kortStatus } from "./laxor-elev-logik.js";
import { arKlar, hamtaBockar, hamtaLaxa, laxorForMe, markeraSedda, onLaxorChange, sattKlar } from "./laxor-watch.js";
import { bilagaVy } from "./lxe-bilagor.js";

const LISTA = "#/elev/laxor";
const laxaHash = (id) => `${LISTA}?id=${encodeURIComponent(id)}`;
const paSidan = (id) => {
  const [p, q] = (location.hash || "").split("?");
  return p === LISTA && (new URLSearchParams(q || "").get("id") || null) === id;
};

// Det som ska städas när eleven lämnar sidan (bevakarens lyssnare, PDF-visare).
let aktiv = null;
function stada() {
  aktiv?.();
  aktiv = null;
}
function vidByte(fn) {
  stada();
  const route = location.hash;
  const koll = () => { if (location.hash !== route) stada(); };
  window.addEventListener("hashchange", koll);
  aktiv = () => {
    window.removeEventListener("hashchange", koll);
    fn();
  };
}

// --- Delar ------------------------------------------------------------------------

function klarKnapp(klar, stor = false) {
  return `<button type="button" class="lxe-klar${stor ? " lxe-klar-stor" : ""}" data-klar aria-pressed="${klar}">
    <span class="lxe-klar-bock" aria-hidden="true">${klar ? "✓" : ""}</span>
    <span class="lxe-klar-text">Klar!</span>
  </button>`;
}

function amneEtikett(laxa) {
  return laxa.amne ? `<span class="lxe-amne">${escHtml(laxa.amne)}</span>` : "";
}

function datumRad(laxa, klar, nu) {
  const { status, text } = kortStatus(laxa, klar, nu);
  return `<span class="lxe-datum lxe-datum-${status}">${escHtml(text)}</span>`;
}

function ikoner(laxa) {
  const lista = Array.isArray(laxa.bilagor) ? laxa.bilagor : [];
  return `<span class="lxe-ikoner" aria-label="${escHtml(lista.map((b) => bilagetyp(b.typ)?.namn || "Bilaga").join(", "))}">${
    lista.map((b) => `<span aria-hidden="true">${bilageIkon(b)}</span>`).join("")}</span>`;
}

function kortHtml(laxa, klar, nu) {
  const { status } = kortStatus(laxa, klar, nu);
  return `<article class="lxe-kort" data-id="${escHtml(laxa.id)}" data-farg="${amneFarg(laxa.amne)}" data-status="${status}">
    <a class="lxe-kort-lank" href="${escHtml(laxaHash(laxa.id))}">
      ${amneEtikett(laxa)}
      <h3 class="lxe-kort-titel">${escHtml(laxa.titel)}</h3>
      <span class="lxe-kort-fot">${datumRad(laxa, klar, nu)}${ikoner(laxa)}</span>
    </a>
    ${klarKnapp(klar)}
  </article>`;
}

/** Klar!-knappen: skriv bocken, rita om kortet/knappen (bevakaren ritar om menyn). */
function kopplaKlar(rot, hitta) {
  rot.addEventListener("click", async (e) => {
    const knapp = e.target.closest("[data-klar]");
    if (!knapp || knapp.disabled) return;
    e.preventDefault();
    const laxa = hitta(knapp);
    if (!laxa) return;
    const klar = knapp.getAttribute("aria-pressed") !== "true";
    knapp.disabled = true;
    try {
      await sattKlar(laxa, klar);
      if (klar) flash("✓ Bra jobbat! Läxan är klar.");
    } catch (err) {
      console.warn("Läxor: bocken kunde inte sparas", err);
      flash("Det gick inte att spara just nu. Försök igen om en stund.", true);
    } finally {
      knapp.disabled = false;
    }
  });
}

// --- #/elev/laxor ---------------------------------------------------------------------

export async function pageLaxor() {
  // Utloggad (#982): porten först, sedan hit igen. Utan inloggning nekas läsningen,
  // och det såg ut som att läxan inte fanns. replace() så bakåt inte studsar.
  if (!isLoggedIn() && !isTeacher()) {
    minnsMal(location.hash, utgangenElevId);
    return void location.replace("#/");
  }
  const id = new URLSearchParams((location.hash.split("?")[1]) || "").get("id");
  return id ? visaLaxa(id) : visaLista();
}

async function visaLista() {
  stada();
  loading();
  const meId = currentStudentId();
  await Promise.all([laxorForMe(meId), renderTopbar()]);
  if (!paSidan(null)) return;

  const rot = el(`<div class="lxe-rot">
    <header class="lxe-huvud">
      <h1><span aria-hidden="true">🎒</span> Läxor</h1>
      <p>Här ser du dina läxor och till när de ska vara klara.</p>
    </header>
    <section class="lxe-sektion" aria-labelledby="lxe-vecka-rubrik">
      <h2 id="lxe-vecka-rubrik">Den här veckan</h2>
      <div class="lxe-lista" data-aktuella></div>
    </section>
    <section class="lxe-sektion lxe-senare" aria-labelledby="lxe-senare-rubrik" hidden>
      <h2 id="lxe-senare-rubrik">Senare</h2>
      <div class="lxe-lista" data-senare></div>
    </section>
    <details class="lxe-tidigare" hidden>
      <summary>Tidigare läxor <span data-antal></span></summary>
      <div data-tidigare></div>
    </details>
  </div>`);
  app.replaceChildren(rot);
  const tidigare = rot.querySelector(".lxe-tidigare");

  let info = null;
  const rita = async () => {
    info = await laxorForMe(meId);
    if (!paSidan(null)) return;
    const nu = serverNow();
    const { aktuella, tidigare: veckor } = grupperaElevLaxor(info.laxor, nu);
    const { veckan, senare } = delaAktuella(aktuella, nu);
    const kort = (lista) => lista.map((l) => kortHtml(l, info.klara.has(l.id), nu)).join("");
    rot.querySelector("[data-aktuella]").innerHTML = veckan.length ? kort(veckan)
      : `<div class="lxe-tom"><span aria-hidden="true">🌟</span><p>${senare.length ? "Inga läxor den här veckan." : "Inga läxor just nu."}</p></div>`;
    rot.querySelector(".lxe-senare").hidden = !senare.length;
    rot.querySelector("[data-senare]").innerHTML = kort(senare);
    const antal = veckor.reduce((s, v) => s + v.laxor.length, 0);
    tidigare.hidden = !antal;
    tidigare.querySelector("[data-antal]").textContent = antal ? `(${antal})` : "";
    tidigare.querySelector("[data-tidigare]").innerHTML = veckor.map((v) => `<section class="lxe-vecka">
        <h3>${escHtml(v.rubrik)}</h3>
        <div class="lxe-lista">${v.laxor.map((l) => kortHtml(l, info.klara.has(l.id), nu)).join("")}</div>
      </section>`).join("");
    markeraSedda(aktuella.map((l) => l.id));
  };
  // Städningen registreras innan något mer väntas in (annars kan en sen registrering
  // på en route eleven redan lämnat stänga nästa sidas lyssnare).
  vidByte(onLaxorChange(() => rita()));
  await rita();

  // Tidigare läxors bockar läses först när eleven fäller ut listan (§9).
  tidigare.addEventListener("toggle", async () => {
    if (!tidigare.open || !info) return;
    const { tidigare: veckor } = grupperaElevLaxor(info.laxor, serverNow());
    const ids = veckor.flatMap((v) => v.laxor.map((l) => l.id)).filter((id) => info.bock(id) === null);
    if (!ids.length) return;
    await hamtaBockar(ids);
    rita();
  });
  kopplaKlar(rot, (knapp) => info?.laxor.find((l) => l.id === knapp.closest("[data-id]")?.dataset.id));
}

// --- #/elev/laxor?id= ---------------------------------------------------------------------

async function visaLaxa(id) {
  stada();
  loading();
  const meId = currentStudentId();
  await Promise.all([laxorForMe(meId), renderTopbar()]);
  const laxa = await hamtaLaxa(id);
  if (!paSidan(id)) return;
  if (!laxa) {
    app.replaceChildren(el(`<div class="lxe-rot"><div class="panel center">
      <div class="big-emoji">🎒</div><h2>Läxan finns inte</h2>
      <p class="hint">Den kan vara borttagen eller inte öppen än.</p>
      <a class="btn" href="${LISTA}">Till Läxor</a></div></div>`));
    return;
  }
  await hamtaBockar([id]);
  if (!paSidan(id)) return;
  const nu = serverNow();
  const klar = arKlar(id);

  const rot = el(`<div class="lxe-rot lxe-rot-detalj">
    <a class="lxe-tillbaka" href="${LISTA}">‹ Alla läxor</a>
    <article class="lxe-detalj" data-farg="${amneFarg(laxa.amne)}">
      <header class="lxe-detalj-huvud">
        <div>
          ${amneEtikett(laxa)}
          <h1>${escHtml(laxa.titel)}</h1>
          <p class="lxe-detalj-datum" data-datum>${datumRad(laxa, klar, nu)}</p>
        </div>
        ${klarKnapp(klar, true)}
      </header>
      ${laxa.beskrivning?.trim() ? `<p class="lxe-beskrivning">${escHtml(laxa.beskrivning.trim()).replace(/\n/g, "<br>")}</p>` : ""}
      <div class="lxe-bilagor" data-bilagor></div>
    </article>
  </div>`);
  app.replaceChildren(rot);
  markeraSedda([id]);

  kopplaKlar(rot, () => laxa);
  // Bocken ändrad (här eller i en annan flik som startat om bevakaren): rita om knappen och datumraden.
  const slutaLyssna = onLaxorChange(() => {
    const knapp = rot.querySelector("[data-klar]");
    const nuKlar = arKlar(id);
    if ((knapp.getAttribute("aria-pressed") === "true") === nuKlar) return;
    knapp.outerHTML = klarKnapp(nuKlar, true);
    rot.querySelector("[data-datum]").innerHTML = datumRad(laxa, nuKlar, serverNow());
  });
  const vyer = [];
  let borta = false;
  vidByte(() => {
    borta = true;
    slutaLyssna();
    vyer.forEach((v) => v.destroy?.());
  });

  // Bilagorna i lärarens ordning – PDF:en hämtas först nu (§9). En vy som blir klar
  // efter att eleven lämnat sidan städas direkt.
  const lista = rot.querySelector("[data-bilagor]");
  const platser = (laxa.bilagor || []).map(() => lista.appendChild(document.createElement("div")));
  await Promise.all((laxa.bilagor || []).map(async (b, i) => {
    const vy = await bilagaVy(b, { laxa, meId });
    if (borta) return void vy.destroy?.();
    vyer.push(vy);
    platser[i].replaceWith(vy.el);
  }));
}
