// ============================================================================
// Fråga klassen (#931, spec §5.3): skapa-formuläret – en sida, inte en wizard
// ----------------------------------------------------------------------------
// 1. Klass (förvald: senast använda)   2. Titel (valfri – tom = första frågans text)
// 3. Frågorna: typ med tre stora knappar (ur typregistret), frågan, typens fält;
//    börjar med EN fråga, "+ Lägg till fråga" under (högst 10)
// 4. Visning: Live på projektorn / Tyst   5. Anonymt (på) + Visa resultatet för eleverna
// 6. Öppna nu / Spara till senare.  Mallar som snabbstart fyller formuläret.
// Felen (validateFragestund, en nyckel per fält: "fragor.0.alternativ.3") visas
// vid fältet; det som saknar fält visas vid knapparna. Samma formulär redigerar
// en förberedd frågestund (?id=) – klassen byts då inte.
// ============================================================================

import { el, errText, esc, icon } from "../../teacher-shared.js";
import { GRANS } from "../delat.js";
import { FRAGETYPER, fragetyp } from "../fragetyper.js";
import { hamtaFragestund, oppnaFragestund, skapaFragestund, sparaFragestund } from "../fraga-data.js";
import { VISNING, kanAndraFragor, validateFragestund } from "../fraga-modell.js";
import {
  ANONYM_TEXT, HASH, MALLAR, bytTyp, felUtanFalt, formularTillInput, fsTillFormular, laggTillAlternativ, medMall,
  nyFraga, nyttFormular, senastKlassNyckel, taBortAlternativ,
} from "./fkl-logik.js";
import { meddelaLista, minaKlasser } from "./page-larare-fraga.js";

const lasLokalt = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const sparaLokalt = (k, v) => { try { localStorage.setItem(k, v); } catch { /* privat läge */ } };

const EXEMPELFRAGA = {
  rosta: "T.ex. Vad ska vi göra på fredag?", onska: "T.ex. Vad vill du lära dig mer om?", skala: "T.ex. Hur kändes lektionen?",
};

const MED_NAMN_TEXT = "Du ser vem som svarat vad. Klassen och projektorn visar aldrig namn.";

/** En felplats vid ett fält. */
const felRad = (nyckel) => `<span class="fkl-fel" data-fel="${esc(nyckel)}" aria-live="polite"></span>`;

function typFaltHtml(f, i) {
  const p = `fragor.${i}`;
  if (f.typ === "rosta") {
    const rader = f.alternativ.map((a, j) => `<div class="fkl-alt">
        <div class="fkl-alt-rad">
          <input type="text" class="fkl-emoji" data-alt="${j}" data-del="emoji" value="${esc(a.emoji)}" maxlength="16"
            placeholder="🙂" aria-label="Emoji till alternativ ${j + 1} (valfri)" />
          <input type="text" class="fkl-alt-text" data-alt="${j}" data-del="text" value="${esc(a.text)}" maxlength="${GRANS.alternativ}"
            placeholder="Alternativ ${j + 1}" aria-label="Alternativ ${j + 1}" />
          ${f.alternativ.length > GRANS.minAlternativ ? `<button type="button" class="btn ghost small fkl-ta-bort" data-act="ta-bort-alt" data-alt="${j}" aria-label="Ta bort alternativ ${j + 1}">${icon("x", 15)}</button>` : ""}
        </div>
        ${felRad(`${p}.alternativ.${j}`)}
      </div>`).join("");
    return `<div class="fkl-typfalt">
      <span class="fkl-etikett">Alternativ <span class="hint">(${GRANS.minAlternativ}–${GRANS.maxAlternativ}, emoji valfri)</span></span>
      <div class="fkl-alt-lista">${rader}</div>
      ${felRad(`${p}.alternativ`)}
      <div class="fkl-typfalt-rad">
        ${f.alternativ.length < GRANS.maxAlternativ ? `<button type="button" class="btn ghost small" data-act="lagg-till-alt">${icon("plus", 15)}<span>Lägg till alternativ</span></button>` : ""}
        <label class="fkl-kryss"><input type="checkbox" data-f="flera" ${f.flera ? "checked" : ""} /> Eleverna får välja flera</label>
      </div>
    </div>`;
  }
  if (f.typ === "onska") {
    return `<div class="fkl-typfalt">
      <label class="fkl-falt"><span class="fkl-etikett">Exempel till eleverna <span class="hint">(valfritt)</span></span>
        <input type="text" data-f="exempel" value="${esc(f.exempel)}" maxlength="${GRANS.exempel}" placeholder="T.ex. rymden eller vikingarna" />
        ${felRad(`${p}.exempel`)}
      </label>
      <p class="hint">Varje elev kan skriva upp till ${GRANS.onskningar} korta önskningar. Likadana önskningar räknas ihop.</p>
    </div>`;
  }
  if (f.typ === "skala") {
    const stil = (v, text) => `<label class="fkl-kryss"><input type="radio" name="fkl-stil-${i}" data-f="stil" value="${v}" ${f.stil === v ? "checked" : ""} /> ${text}</label>`;
    return `<div class="fkl-typfalt">
      <div class="fkl-rad2">
        <label class="fkl-falt"><span class="fkl-etikett">Etikett vid 1 <span class="hint">(valfri)</span></span>
          <input type="text" data-f="minEtikett" value="${esc(f.minEtikett)}" maxlength="${GRANS.etikett}" placeholder="Inte alls" />
          ${felRad(`${p}.minEtikett`)}
        </label>
        <label class="fkl-falt"><span class="fkl-etikett">Etikett vid 5 <span class="hint">(valfri)</span></span>
          <input type="text" data-f="maxEtikett" value="${esc(f.maxEtikett)}" maxlength="${GRANS.etikett}" placeholder="Jättemycket" />
          ${felRad(`${p}.maxEtikett`)}
        </label>
      </div>
      <div class="fkl-typfalt-rad" role="radiogroup" aria-label="Hur eleverna svarar">
        ${stil("stjarnor", "⭐ Stjärnor")}${stil("smileys", "😞 🙁 😐 🙂 😄 Smileys")}
      </div>
      ${felRad(`${p}.stil`)}
    </div>`;
  }
  return "";
}

function fragaHtml(f, i, antal) {
  return `<section class="fkl-fraga" data-i="${i}" aria-label="Fråga ${i + 1}">
    <div class="fkl-fraga-huvud">
      <h3 class="fkl-fraga-nr">${antal > 1 ? `Fråga ${i + 1}` : "Frågan"}</h3>
      ${antal > 1 ? `<button type="button" class="btn ghost small danger" data-act="ta-bort-fraga" aria-label="Ta bort fråga ${i + 1}">${icon("trash", 15)}<span>Ta bort</span></button>` : ""}
    </div>
    <div class="fkl-typer" role="group" aria-label="Typ av fråga">
      ${FRAGETYPER.map((t) => `<button type="button" class="fkl-typ" data-typ="${esc(t.id)}" aria-pressed="${f.typ === t.id}">
        <span class="fkl-typ-ikon" aria-hidden="true">${esc(t.ikon)}</span>
        <b class="fkl-typ-namn">${esc(t.namn)}</b>
        <span class="fkl-typ-text">${esc(t.beskrivning)}</span>
      </button>`).join("")}
    </div>
    ${felRad(`fragor.${i}.typ`)}
    <label class="fkl-falt"><span class="fkl-etikett">Skriv frågan</span>
      <input type="text" class="fkl-fragetext" data-f="text" value="${esc(f.text)}" maxlength="${GRANS.fragetext}"
        placeholder="${esc(EXEMPELFRAGA[f.typ] || "")}" />
      ${felRad(`fragor.${i}.text`)}
    </label>
    ${typFaltHtml(f, i)}
  </section>`;
}

/**
 * Formuläret i `host`. `id` = redigera en förberedd frågestund, `mall` = en
 * mall ur MALLAR ifylld från början.
 */
export async function renderFormular(ctx, host, { id = "", mall = "" } = {}) {
  host.replaceChildren(el(`<div class="spinner">Laddar…</div>`));
  const route = window.location.hash;
  let role, klasser, fs = null;
  try {
    ({ role, klasser } = await minaKlasser());
    if (id) fs = await hamtaFragestund(id);
  } catch (err) {
    host.replaceChildren(el(`<div class="panel"><div class="msg error">Kunde inte ladda: ${esc(errText(err))}</div></div>`));
    return;
  }
  if (window.location.hash !== route) return;
  const tillbaka = `<button type="button" class="btn ghost small" data-act="tillbaka">← Tillbaka till listan</button>`;
  const visaBesked = (html) => {
    host.replaceChildren(el(`<div class="panel fkl-besked">${html}<p>${tillbaka}</p></div>`));
    host.querySelector('[data-act="tillbaka"]').addEventListener("click", () => ctx.go(HASH));
  };
  if (!klasser.length) return visaBesked(`<p>Du har inga klasser än – be admin lägga till dig i en klass.</p>`);
  if (id && !fs) return visaBesked(`<div class="msg warn">Frågan finns inte (den kan ha raderats).</div>`);
  if (fs && !kanAndraFragor(fs)) {
    return visaBesked(`<div class="msg warn">Frågorna kan bara ändras innan frågan har öppnats. Tryck <b>Kopiera</b> i listan för att göra en ny version.</div>`);
  }

  // Klass: den sparade (redigera), annars senast använda, annars den första.
  const senast = lasLokalt(senastKlassNyckel(role.uid));
  const startKlass = klasser.some((c) => c.id === senast) ? senast : klasser[0].id;
  let form = fs ? fsTillFormular(fs) : nyttFormular(startKlass);
  if (!fs && mall) form = medMall(form, mall);
  let fel = {};

  const vy = el(`<form class="fkl-form" novalidate>
    <div class="fkl-topprad">
      ${tillbaka}
      <h2 class="fkl-rubrik">${fs ? "Ändra frågan" : "Ny fråga till klassen"}</h2>
    </div>
    ${fs ? "" : `<div class="fkl-mallar">
      <span class="hint">Snabbstart:</span>
      ${MALLAR.map((m) => `<button type="button" class="btn ghost small fkl-mall" data-mall="${esc(m.key)}">${esc(fragetyp(m.typ)?.ikon || "")} ${esc(m.namn)}</button>`).join("")}
    </div>`}
    <div class="panel fkl-block">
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
    </div>
    <div class="fkl-fragor"></div>
    <div class="fkl-lagg-till-rad">
      <button type="button" class="btn ghost" data-act="lagg-till-fraga">${icon("plus", 16)}<span>Lägg till fråga</span></button>
      <span class="hint fkl-lagg-till-tips"></span>
      ${felRad("fragor")}
    </div>
    <div class="panel fkl-block fkl-val">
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
    <div class="fkl-knappar fkl-spara-rad">
      <button type="button" class="btn gron" data-act="oppna">${icon("chat", 16)}<span>Öppna nu</span></button>
      <button type="button" class="btn ghost" data-act="spara">${icon("save", 16)}<span>Spara till senare</span></button>
      <span class="fkl-fel fkl-fel-summa" data-summa aria-live="polite"></span>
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
    q("[data-summa]").textContent = n ? [...ovriga, ovriga.length ? "" : "Något behöver rättas – se det röda ovanför."].filter(Boolean).join(" ") : "";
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
  q('[data-act="tillbaka"]').addEventListener("click", () => ctx.go(HASH));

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
        sparaLokalt(senastKlassNyckel(role.uid), input.classId);
      }
      const klass = klasser.find((c) => c.id === form.classId);
      const namn = esc(klass?.name || form.classId);
      meddelaLista(oppna
        ? `<div class="msg ok">Frågan är öppen! Eleverna i ${namn} hittar den under <b>Fråga klassen</b> i sin meny.</div>`
        : `<div class="msg ok">Frågan är sparad som förberedd i ${namn}. Tryck <b>Öppna</b> när det är dags.</div>`);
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

  ritaVal();
  ritaFragor();
  host.replaceChildren(vy);
  if (!fs) vy.querySelector(".fkl-fragetext")?.focus();
}
