// ============================================================================
// Fråga klassen (#931, spec §5.3): skapa-formuläret – en sida, inte en wizard
// ----------------------------------------------------------------------------
// 1. Klass (förvald: den i menyn)   2. Titel (valfri – tom = första frågans text)
// 3. Frågorna: typ med tre stora knappar (ur typregistret), frågan, typens fält;
//    börjar med EN fråga, "+ Lägg till fråga" under (högst 10)
// 4. Visning: Live på projektorn / Tyst   5. Anonymt (på) + Visa resultatet för eleverna
// 6. Öppna nu / Spara till senare.  Mallar som snabbstart fyller formuläret.
// Felen (validateFragestund, en nyckel per fält: "fragor.0.alternativ.3") visas
// vid fältet; det som saknar fält visas vid knapparna. Samma formulär redigerar
// en förberedd frågestund (?id=) – klassen byts då inte.
// ============================================================================

import { el, errText, esc, icon, lamnad } from "../../teacher-shared.js";
import { GRANS } from "../delat.js";
import { felRad, fragaHtml } from "./fkl-fragekort.js";
import { hamtaFragestund, oppnaFragestund, skapaFragestund, sparaFragestund } from "../fraga-data.js";
import { VISNING, kanAndraFragor, validateFragestund } from "../fraga-modell.js";
import {
  ANONYM_TEXT, HASH, MALLAR, bytTyp, felUtanFalt, formularTillInput, fsTillFormular, laggTillAlternativ, medMall,
  nyFraga, nyttFormular, taBortAlternativ,
} from "./fkl-logik.js";
import { h, sidhuvud } from "../../larare-ui/index.js";
import { enkelYta, felText, tillbaka } from "../../larare-undervisning/vy.js";
import { gallandeKlass, onKlass } from "../../teacher-classes-store.js";
import { meddelaLista, minaKlasser } from "./page-larare-fraga.js";

const MED_NAMN_TEXT = "Du ser vem som svarat vad. Klassen och projektorn visar aldrig namn.";

/**
 * Formuläret i `host`. `id` = redigera en förberedd frågestund, `mall` = en
 * mall ur MALLAR ifylld från början.
 */
export async function renderFormular(ctx, host, { id = "", mall = "" } = {}) {
  // Direkt: ett sparat formulär ska vara borta medan nästa läses.
  host.replaceChildren(enkelYta(h("p", { class: "lu-svag", role: "status" }, "Laddar formuläret…")));
  const route = window.location.hash;
  let role, klasser, fs = null;
  try {
    ({ role, klasser } = await minaKlasser());
    if (id) fs = await hamtaFragestund(id);
  } catch (err) {
    host.replaceChildren(enkelYta(tillbaka("Fråga klassen", HASH), felText(`Kunde inte ladda: ${errText(err)}`)));
    return;
  }
  if (lamnad(ctx) || window.location.hash !== route) return;
  const rubrik = fs ? "Ändra frågan" : "Ny fråga";
  const visaBesked = (text) => host.replaceChildren(enkelYta(tillbaka("Fråga klassen", HASH), sidhuvud({ rubrik }), h("p", { class: "lu-brod" }, text)));
  if (!klasser.length) return visaBesked("Du har inga klasser än – be admin lägga till dig i en klass.");
  if (id && !fs) return visaBesked("Frågan finns inte (den kan ha raderats).");
  if (fs && !kanAndraFragor(fs)) {
    return visaBesked("Frågorna kan bara ändras innan frågan har öppnats. Välj Kopiera i listan för att göra en ny version.");
  }

  // Klass: den sparade (redigera), annars den som är vald i menyn.
  let form = fs ? fsTillFormular(fs) : nyttFormular(gallandeKlass(klasser).id);
  if (!fs && mall) form = medMall(form, mall);
  let fel = {};

  const vy = el(`<form class="teacher-dark uv-form uv-smal fkl-form" novalidate>
    ${fs ? "" : `<div class="fkl-snabbstart">
      <span class="hint">Börja från en mall:</span>
      ${MALLAR.map((m) => `<button type="button" class="btn" data-mall="${esc(m.key)}">${esc(m.namn)}</button>`).join("")}
    </div>`}
    <div class="fkl-rad2">
        <label class="fkl-falt"><span class="fkl-etikett">Klass</span>
          <select data-f="classId" ${fs ? "disabled" : ""}>${klasser.map((c) =>
            `<option value="${esc(c.id)}">${esc(c.name || c.id)}</option>`).join("")}</select>
          ${felRad("classId")}
        </label>
        <label class="fkl-falt"><span class="fkl-etikett">Titel <span class="hint">(valfri – tom = frågans text)</span></span>
          <input type="text" data-f="titel" maxlength="${GRANS.titel}" placeholder="T.ex. Fredagsaktivitet" />
          ${felRad("titel")}
        </label>
    </div>
    <div class="fkl-fragor"></div>
    <div class="fkl-lagg-till-rad">
      <button type="button" class="btn ghost" data-act="lagg-till-fraga">${icon("plus", 16)}<span>Lägg till fråga</span></button>
      <span class="hint fkl-lagg-till-tips"></span>
      ${felRad("fragor")}
    </div>
    <div class="panel fkl-val">
      <fieldset class="fkl-grupp">
        <legend class="fkl-etikett">Hur visas svaren?</legend>
        <label class="fkl-valkort"><input type="radio" name="fkl-visning" data-f="visning" value="${VISNING.LIVE}" />
          <span><b>Live på projektorn</b><span class="hint">Svaren växer fram på tavlan medan eleverna svarar.</span></span></label>
        <label class="fkl-valkort"><input type="radio" name="fkl-visning" data-f="visning" value="${VISNING.TYST}" />
          <span><b>Tyst – bara jag ser svaren</b><span class="hint">Du tittar på svaren i lugn och ro efteråt.</span></span></label>
        ${felRad("visning")}
      </fieldset>
      <fieldset class="fkl-grupp">
        <legend class="fkl-etikett">Svaren</legend>
        <label class="fkl-valkort"><input type="checkbox" data-f="anonym" />
          <span><b>Anonymt</b><span class="hint fkl-anonym-text"></span></span></label>
        <label class="fkl-valkort"><input type="checkbox" data-f="visaForElever" />
          <span><b>Visa resultatet för eleverna när jag stänger</b><span class="hint">Eleverna ser staplarna och önskningarna – aldrig namn.</span></span></label>
      </fieldset>
    </div>
    <div class="uv-spararad">
      <span class="fkl-fel fkl-fel-summa" data-summa aria-live="polite"></span>
      <span class="uv-osparat" role="status"></span>
      <button type="button" class="btn uv-huvud" data-act="oppna"><span>Öppna nu</span></button>
      <button type="button" class="btn" data-act="spara"><span>Spara till senare</span></button>
      <button type="button" class="btn" data-act="angra" hidden>Ångra</button>
    </div>
  </form>`);

  const fragorHost = vy.querySelector(".fkl-fragor");
  const q = (s) => vy.querySelector(s);
  const kandaFalt = () => new Set([...vy.querySelectorAll("[data-fel]")].map((e) => e.dataset.fel));

  /** Felen vid fälten (+ det som saknar fält vid knapparna). */
  function visaFel() {
    for (const e of vy.querySelectorAll("[data-fel]")) {
      const t = fel[e.dataset.fel] || "";
      e.textContent = t;
      const falt = e.closest(".fkl-falt")?.querySelector("input, select") ||
        (e.previousElementSibling?.matches?.(".fkl-alt-rad") ? e.previousElementSibling.querySelector(".fkl-alt-text") : null);
      if (t) falt?.setAttribute("aria-invalid", "true");
      else falt?.removeAttribute("aria-invalid");
    }
    const ovriga = felUtanFalt(fel, kandaFalt());
    const n = Object.keys(fel).length;
    q("[data-summa]").textContent = n ? [...ovriga, ovriga.length ? "" : "Något behöver rättas. Se det markerade ovanför."].filter(Boolean).join(" ") : "";
  }

  /** Frågorna ritas om vid ändringar i strukturen (typ, rader, fler frågor); text skrivs direkt i `form`. */
  function ritaFragor(fokus) {
    fragorHost.innerHTML = form.fragor.map((f, i) => fragaHtml(f, i, form.fragor.length)).join("");
    const kan = form.fragor.length < GRANS.fragor;
    q('[data-act="lagg-till-fraga"]').disabled = !kan;
    q(".fkl-lagg-till-tips").textContent = kan ? "Oftast räcker en fråga." : `Högst ${GRANS.fragor} frågor.`;
    visaFel();
    if (fokus) fragorHost.querySelector(fokus)?.focus();
  }

  function ritaVal() {
    q('[data-f="classId"]').value = form.classId;
    q('[data-f="titel"]').value = form.titel;
    for (const r of vy.querySelectorAll('[data-f="visning"]')) r.checked = r.value === form.visning;
    q('[data-f="anonym"]').checked = form.anonym;
    q('[data-f="visaForElever"]').checked = form.visaForElever;
    q(".fkl-anonym-text").textContent = form.anonym ? ANONYM_TEXT : MED_NAMN_TEXT;
  }

  const rensaFel = (nyckel) => {
    if (!(nyckel in fel)) return;
    delete fel[nyckel];
    visaFel();
  };
  const andraFraga = (i, f, fokus) => {
    form.fragor[i] = f;
    fel = {}; // index flyttas – felen visas igen vid nästa försök
    ritaFragor(fokus);
  };

  // --- Frågorna: knappar (struktur) -------------------------------------------
  fragorHost.addEventListener("click", (e) => {
    const sek = e.target.closest(".fkl-fraga");
    if (!sek) return;
    const i = Number(sek.dataset.i);
    const f = form.fragor[i];
    const typ = e.target.closest("[data-typ]");
    if (typ && typ.dataset.typ !== f.typ) return andraFraga(i, bytTyp(f, typ.dataset.typ), `.fkl-fraga[data-i="${i}"] [data-typ="${typ.dataset.typ}"]`);
    const act = e.target.closest("[data-act]")?.dataset.act;
    if (act === "lagg-till-alt") {
      return andraFraga(i, laggTillAlternativ(f), `.fkl-fraga[data-i="${i}"] .fkl-alt:last-child .fkl-alt-text`);
    }
    if (act === "ta-bort-alt") {
      const j = Number(e.target.closest("[data-alt]").dataset.alt);
      return andraFraga(i, taBortAlternativ(f, j), `.fkl-fraga[data-i="${i}"] .fkl-alt-text`);
    }
    if (act === "ta-bort-fraga") {
      form.fragor.splice(i, 1);
      fel = {};
      ritaFragor(`.fkl-fraga[data-i="${Math.max(0, i - 1)}"] .fkl-fragetext`);
    }
  });
  // --- Frågorna: text och val (inga omritningar, fokus stannar) -----------------
  const lasFalt = (e) => {
    const sek = e.target.closest(".fkl-fraga");
    if (!sek) return;
    const i = Number(sek.dataset.i);
    const f = form.fragor[i];
    const t = e.target;
    if (t.dataset.alt != null) {
      const j = Number(t.dataset.alt);
      f.alternativ[j] = { ...f.alternativ[j], [t.dataset.del]: t.value };
      rensaFel(`fragor.${i}.alternativ.${j}`);
      rensaFel(`fragor.${i}.alternativ`);
    } else if (t.dataset.f === "flera") f.flera = t.checked;
    else if (t.dataset.f === "stil") { if (t.checked) f.stil = t.value; }
    else if (t.dataset.f) {
      f[t.dataset.f] = t.value;
      rensaFel(`fragor.${i}.${t.dataset.f}`);
    }
  };
  fragorHost.addEventListener("input", lasFalt);
  fragorHost.addEventListener("change", lasFalt);

  // --- Klass, titel, visning, anonym ----------------------------------------------
  q('[data-f="classId"]').addEventListener("change", (e) => { form.classId = e.target.value; rensaFel("classId"); });
  // Byter man klass i menyn följer en ny fråga med.
  const sluta = onKlass((id) => {
    if (!vy.isConnected) return sluta();
    if (fs || !klasser.some((c) => c.id === id)) return;
    form.classId = q('[data-f="classId"]').value = id;
    rensaFel("classId");
  });
  q('[data-f="titel"]').addEventListener("input", (e) => { form.titel = e.target.value; rensaFel("titel"); });
  for (const r of vy.querySelectorAll('[data-f="visning"]')) r.addEventListener("change", () => { if (r.checked) form.visning = r.value; });
  q('[data-f="anonym"]').addEventListener("change", (e) => {
    form.anonym = e.target.checked;
    q(".fkl-anonym-text").textContent = form.anonym ? ANONYM_TEXT : MED_NAMN_TEXT;
  });
  q('[data-f="visaForElever"]').addEventListener("change", (e) => { form.visaForElever = e.target.checked; });

  q('[data-act="lagg-till-fraga"]').addEventListener("click", () => {
    if (form.fragor.length >= GRANS.fragor) return;
    form.fragor.push(nyFraga());
    fel = {};
    ritaFragor(`.fkl-fraga[data-i="${form.fragor.length - 1}"] .fkl-fragetext`);
  });
  vy.querySelectorAll("[data-mall]").forEach((b) => b.addEventListener("click", () => {
    form = medMall(form, b.dataset.mall);
    fel = {};
    ritaVal();
    ritaFragor(".fkl-fragetext");
  }));

  // --- Spara / Öppna nu -------------------------------------------------------------
  const knappar = [q('[data-act="oppna"]'), q('[data-act="spara"]')];
  async function spara(oppna) {
    const input = formularTillInput(form);
    const r = validateFragestund(input);
    if (!r.ok) {
      fel = r.fel;
      visaFel();
      vy.querySelector("[aria-invalid]")?.focus();
      return;
    }
    knappar.forEach((b) => (b.disabled = true));
    const knapp = knappar[oppna ? 0 : 1].lastElementChild;
    const fore = knapp.textContent;
    knapp.textContent = oppna ? "Öppnar…" : "Sparar…";
    try {
      if (fs) {
        await sparaFragestund(fs, input);
        if (oppna) await oppnaFragestund(fs);
      } else {
        await skapaFragestund(input, role.uid, { oppna });
      }
      const klass = klasser.find((c) => c.id === form.classId);
      const namn = klass?.name || form.classId;
      meddelaLista(oppna
        ? `Frågan är öppen! Eleverna i ${namn} hittar den under Fråga klassen i sin meny.`
        : `Frågan är sparad som förberedd i ${namn}. Tryck Öppna när det är dags.`);
      ctx.go(HASH);
    } catch (err) {
      knappar.forEach((b) => (b.disabled = false));
      knapp.textContent = fore;
      if (err?.fel) {
        fel = err.fel;
        visaFel();
      } else {
        console.warn("Fråga klassen: spara", err);
        q("[data-summa]").textContent = `Det gick inte att spara: ${errText(err)}`;
      }
    }
  }
  vy.addEventListener("submit", (e) => e.preventDefault()); // Enter i ett fält öppnar aldrig frågan
  q('[data-act="oppna"]').addEventListener("click", () => spara(true));
  q('[data-act="spara"]').addEventListener("click", () => spara(false));

  // --- En sparad fråga som ändras: säg till när något inte är sparat (§6) ---------------
  const sparad = JSON.stringify(form);
  const visaOsparat = () => {
    const andrad = !!fs && JSON.stringify(form) !== sparad;
    q(".uv-osparat").textContent = andrad ? "Du har ändringar som inte är sparade" : "";
    q('[data-act="angra"]').hidden = !andrad;
  };
  for (const typ of ["input", "change", "click"]) vy.addEventListener(typ, visaOsparat);
  q('[data-act="angra"]').addEventListener("click", () => {
    form = JSON.parse(sparad);
    fel = {};
    ritaVal();
    ritaFragor(".fkl-fragetext");
  });

  ritaVal();
  ritaFragor();
  host.replaceChildren(enkelYta(tillbaka("Fråga klassen", HASH), sidhuvud({ rubrik }), vy));
  if (!fs) vy.querySelector(".fkl-fragetext")?.focus();
}
