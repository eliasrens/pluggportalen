// ============================================================================
// Läxor B (#938, spec §6.3): skapa / redigera / kopiera en läxa – ett formulär
// på en sida:
//   1. Klass (en eller flera – flera = en läxa per klass; redigering: låst)
//   2. Titel, ämne (förslag + egen text), beskrivning
//   3. Bilagor (laxl-form-bilagor.js; knapparna och redigerarna i
//      laxl-bilagor.js, där D och E2 lägger till sina)
//   4. Slutdatum: Till imorgon / Till fredag / Om en vecka / eget datum
//   5. Synlig från: Nu, eller datum + klockslag
//   6. "Ge Pluggmynt för träningen" (på som standard)
//   Spara: filerna laddas upp med förlopp, läxan sparas först efteråt
//   (laxl-spara.js). Osparade ändringar → lämna-vakten frågar.
// Mallen "Läsläxa" (?mall=laslaxa eller knappen) fyller i PDF + text, Svenska
// och nästa fredag.
// ============================================================================

import { el, esc, icon, lamnad } from "../../teacher-shared.js";
import { h, sidhuvud } from "../../larare-ui/index.js";
import { enkelYta, felText as felRad } from "../../larare-undervisning/vy.js";
import { filterClasses, myRole } from "../../teacher-role.js";
import { getClasses } from "../../data-classes.js";
import { gallandeKlass, saveClass } from "../../teacher-classes-store.js";
import { armeraLamnaVakt } from "../../hitta-ratt/hr-lamna-vakt.js";
import { GRANS } from "../typer/delat.js";
import {
  AMNEN, KLAR_SNABBVAL, dagText, datumStrang, klarSnabbvalFor, klarTillMs, lasLaxaMall, nyttUtkast,
  utkastBild, utkastFranLaxa, utkastKopia,
} from "./laxl-ops.js";
import { kopplaBilagor, laggTillHtml } from "./laxl-form-bilagor.js";
import { sparaUtkast } from "./laxl-spara.js";
import { deps, felText, hamtaLaxa } from "./laxl-data.js";
import { fragaRadera, renderLista } from "./laxl-lista.js";
import { HASH } from "./page-larare-laxor.js";

const LAMNA_TEXT = "Du har ändringar i läxan som inte är sparade. Vill du lämna utan att spara?";
const SPARAR_TEXT = "Läxan sparas just nu. Om du går härifrån avbryts uppladdningen. Vill du lämna?";

export async function renderForm(ctx, host, { id, kopia, mall, klass } = {}) {
  host.replaceChildren(enkelYta(h("p", { class: "lu-svag", role: "status" }, "Laddar läxan…")));
  let mina, kalla;
  try {
    const [role, klasser, dok] = await Promise.all([myRole(), getClasses(), id || kopia ? hamtaLaxa(id || kopia) : null]);
    mina = filterClasses(klasser, role);
    kalla = dok;
  } catch (err) {
    return fel(ctx, host, `Läxan gick inte att läsa: ${err?.message || err}`);
  }
  if (lamnad(ctx)) return;
  if ((id || kopia) && !kalla) return fel(ctx, host, "Läxan finns inte längre.");
  if (id && !mina.some((c) => c.id === kalla.classId)) return fel(ctx, host, "Läxan hör till en klass som du inte har.");
  if (!mina.length) return fel(ctx, host, "Du har inga klasser än – läxor läggs upp till en klass.");

  const nu = Date.now();
  const klasser = [gallandeKlass(mina, klass).id]; // klassen i menyn
  const utkast = id ? utkastFranLaxa(kalla, nu)
    : kopia ? utkastKopia(kalla, nu)
    : mall === "laslaxa" ? lasLaxaMall({ nu, klasser })
    : nyttUtkast({ nu, klasser });
  ritaForm(ctx, host, { id: id || null, original: id ? kalla : null, kopiaAv: kopia ? kalla : null, utkast, mina });
}

function fel(ctx, host, text) {
  host.replaceChildren(enkelYta(sidhuvud({ rubrik: "Läxor" }), felRad(text),
    h("a", { class: "lu-knapp lu-knapp-vanlig", href: HASH }, h("span", { class: "lu-knapp-text" }, "← Läxor"))));
}

const del = (nr, rubrik, inner, extra = "") => `<section class="panel lxl-del" aria-labelledby="lxl-d${nr}">
  <h2 class="lxl-del-rubrik" id="lxl-d${nr}">${rubrik}${extra}</h2>${inner}</section>`;

function formHtml(st) {
  const u = st.utkast;
  const ny = !st.id && !st.kopiaAv;
  return `<form class="teacher-dark uv-form uv-smal lxl-form" novalidate>
    ${ny ? `<p class="lxl-form-topp"><button type="button" class="btn small" data-act="mall">${icon("book", 16)}<span>Använd mallen Läsläxa</span></button></p>` : ""}
    ${st.kopiaAv ? `<p class="hint">Kopian är inte sparad än. Välj klass och spara – filerna kopieras till den nya läxan.</p>` : ""}
    ${del(1, "Klass", `<div class="lxl-klassval" role="group" aria-label="Klasser">
        ${st.mina.map((c) => `<label class="lxl-chip lxl-chip-check"><input type="checkbox" data-klass="${esc(c.id)}" ${u.klasser.includes(c.id) ? "checked" : ""} ${st.id ? "disabled" : ""} /><span>${esc(c.name || c.id)}</span></label>`).join("")}
      </div>
      <p class="hint lxl-del-hint">${st.id ? "En sparad läxa hör till sin klass. Använd Kopiera till annan klass i listan för fler klasser."
        : "Välj en eller flera klasser. Flera klasser = en läxa per klass – du väljer filen en gång."}</p>`)}
    ${del(2, "Läxan", `<div class="lxl-grid">
        <label class="lxl-falt lxl-falt-bred">Titel<input type="text" data-k="titel" maxlength="${GRANS.titel}" value="${esc(u.titel)}" placeholder="t.ex. Läsläxa v. 3" /></label>
        <label class="lxl-falt"><span>Ämne <span class="hint">(valfritt)</span></span><input type="text" data-k="amne" list="lxl-amnen" maxlength="${GRANS.amne}" value="${esc(u.amne)}" placeholder="t.ex. Svenska" /></label>
        <datalist id="lxl-amnen">${AMNEN.map((a) => `<option value="${esc(a)}"></option>`).join("")}</datalist>
        <label class="lxl-falt lxl-falt-bred"><span>Beskrivning <span class="hint">(valfri – eleven ser den överst)</span></span>
          <textarea data-k="beskrivning" rows="2" maxlength="${GRANS.beskrivning}">${esc(u.beskrivning)}</textarea></label>
      </div>`)}
    ${del(3, "Bilagor", `<ol class="lxl-bilagelista"></ol>
      <div class="lxl-lagg-till" role="group" aria-label="Lägg till bilaga">${laggTillHtml()}</div>`, ` <span class="hint lxl-antal"></span>`)}
    ${del(4, "Slutdatum", `<div class="lxl-snabbval" role="group" aria-label="Slutdatum">
        ${KLAR_SNABBVAL.map((s) => `<button type="button" class="lxl-chip" data-klar="${s.key}">${esc(s.namn)}</button>`).join("")}
        <label class="lxl-chip lxl-chip-datum" data-klar-eget><span>Eget datum</span><input type="date" data-k="klarDatum" value="${esc(u.klarDatum)}" /></label>
      </div>
      <p class="lxl-valt" aria-live="polite"></p>`)}
    ${del(5, "Synlig från", `<div class="lxl-synlig" role="radiogroup" aria-label="Synlig från">
        <label class="lxl-check"><input type="radio" name="lxl-synlig" value="nu" ${u.synligVal !== "senare" ? "checked" : ""} /><span><b>Nu</b> <span class="hint">– eleverna ser läxan direkt när du sparar</span></span></label>
        <label class="lxl-check"><input type="radio" name="lxl-synlig" value="senare" ${u.synligVal === "senare" ? "checked" : ""} /><span><b>Senare</b> <span class="hint">– t.ex. på måndag kl. 8</span></span></label>
        <span class="lxl-synlig-nar">
          <input type="date" data-k="synligDatum" value="${esc(u.synligDatum)}" aria-label="Synlig från datum" />
          <input type="time" data-k="synligTid" value="${esc(u.synligTid)}" step="300" aria-label="Synlig från klockslag" />
        </span>
      </div>`)}
    <section class="panel lxl-del">
      <label class="lxl-check"><input type="checkbox" data-k="myntPa" ${u.myntPa !== false ? "checked" : ""} /><span><b>Ge Pluggmynt för träningen</b> <span class="hint">– när eleven övar glosor eller gångertabeller i läxan</span></span></label>
    </section>
    <div class="lxl-fel-rad" role="alert" hidden></div>
    <div class="lxl-forlopp" hidden>
      <progress max="1" value="0"></progress>
      <span class="lxl-forlopp-text" aria-live="polite">Laddar upp…</span>
      <button type="button" class="btn small ghost" data-act="avbryt">Avbryt</button>
    </div>
    <div class="lxl-radera"></div>
    <div class="uv-spararad">
      <span class="uv-osparat" role="status"></span>
      <button type="submit" class="btn uv-huvud" data-act="spara">${icon("save", 16)}<span>Spara läxan</span></button>
      <button type="button" class="btn ghost" data-act="angra" hidden>Ångra</button>
      <button type="button" class="btn ghost" data-act="tillbaka">Tillbaka</button>
      ${st.id ? `<span class="lxl-spacer"></span>
        <button type="button" class="btn small ghost" data-act="visa">${icon("eye", 16)}<span>Visa på tavlan</span></button>
        <button type="button" class="btn small ghost danger" data-act="radera">${icon("trash", 16)}<span>Radera</span></button>` : ""}
    </div>
  </form>`;
}

function ritaForm(ctx, host, st) {
  const vy = el(formHtml(st));
  const $ = (s) => vy.querySelector(s);
  const ny = !st.id && !st.kopiaAv;
  const start = structuredClone(st.utkast); // Ångra går tillbaka hit

  // --- Osparat-läge (lämna-vakten). Ett nytt formulär är "sparat" som det ritades:
  // tomt, eller mallen Läsläxa som ingen har rört (en kopia är alltid osparad). --
  const sparadBild = utkastBild(st.utkast);
  let avarmera = null;
  const slappVakt = () => {
    avarmera?.();
    avarmera = null;
  };
  const visaOsparat = () => {
    const smutsig = !!st.kopiaAv || utkastBild(st.utkast) !== sparadBild;
    if (smutsig && !avarmera) avarmera = armeraLamnaVakt({ text: LAMNA_TEXT });
    if (!smutsig && avarmera) slappVakt();
    const text = smutsig ? "Du har ändringar som inte är sparade" : "";
    if ($(".uv-osparat").textContent !== text) $(".uv-osparat").textContent = text;
    $('[data-act="angra"]').hidden = !smutsig || !!st.kopiaAv;
  };
  /** Läraren har ändrat något: felet från förra försöket att spara gäller inte längre. */
  const andrad = () => {
    $(".lxl-fel-rad").hidden = true;
    visaOsparat();
  };
  $('[data-act="angra"]').addEventListener("click", () => {
    st.utkast = start;
    slappVakt();
    ritaForm(ctx, host, st);
    host.querySelector(".lu-sidrubrik").focus();
  });

  // --- 1–2: klasser och texterna -----------------------------------------------
  vy.querySelectorAll("[data-klass]").forEach((r) => r.addEventListener("change", () => {
    st.utkast.klasser = [...vy.querySelectorAll("[data-klass]:checked")].map((x) => x.dataset.klass);
    andrad();
  }));
  for (const k of ["titel", "amne", "beskrivning", "synligDatum", "synligTid"]) {
    $(`[data-k="${k}"]`).addEventListener("input", (e) => {
      st.utkast[k] = e.target.value;
      andrad();
    });
  }
  $('[data-act="mall"]')?.addEventListener("click", () => {
    st.utkast = lasLaxaMall({ klasser: st.utkast.klasser });
    slappVakt();
    ritaForm(ctx, host, st);
  });

  // --- 3: bilagorna ---------------------------------------------------------------
  const bilagor = kopplaBilagor($(".lxl-bilagelista").closest("section"), { utkast: () => st.utkast, andrad, laxaId: st.id });

  // --- 4: slutdatum ----------------------------------------------------------------
  const klarDatum = $('[data-k="klarDatum"]');
  const ritaKlar = () => {
    const vald = klarSnabbvalFor(st.utkast.klarDatum);
    vy.querySelectorAll("[data-klar]").forEach((k) => {
      k.classList.toggle("lxl-chip-pa", k.dataset.klar === vald);
      k.setAttribute("aria-pressed", String(k.dataset.klar === vald));
    });
    $("[data-klar-eget]").classList.toggle("lxl-chip-pa", vald === "eget");
    const ms = klarTillMs(st.utkast.klarDatum);
    $(".lxl-valt").textContent = ms === null ? "Välj ett slutdatum." : `Eleverna ser: Till ${dagText(ms)}${ms < Date.now() ? " (har redan passerat)" : ""}`;
  };
  vy.querySelectorAll("[data-klar]").forEach((k) => k.addEventListener("click", () => {
    st.utkast.klarDatum = datumStrang(KLAR_SNABBVAL.find((x) => x.key === k.dataset.klar).ms(Date.now()));
    klarDatum.value = st.utkast.klarDatum;
    andrad();
    ritaKlar();
  }));
  klarDatum.addEventListener("input", () => {
    st.utkast.klarDatum = klarDatum.value;
    andrad();
    ritaKlar();
  });

  // --- 5–6: synlig från, mynt -----------------------------------------------------
  const ritaSynlig = () => vy.querySelectorAll(".lxl-synlig-nar input").forEach((x) => (x.disabled = st.utkast.synligVal !== "senare"));
  vy.querySelectorAll('[name="lxl-synlig"]').forEach((r) => r.addEventListener("change", () => {
    st.utkast.synligVal = r.value;
    andrad();
    ritaSynlig();
  }));
  $('[data-k="myntPa"]').addEventListener("change", (e) => {
    st.utkast.myntPa = e.target.checked;
    andrad();
  });

  // --- Spara --------------------------------------------------------------------------
  const visaFel = (fel) => {
    const rad = $(".lxl-fel-rad");
    rad.innerHTML = `<div class="msg error"><b>Läxan är inte sparad.</b><ul class="error-list">${fel.map((f) => `<li>${esc(f)}</li>`).join("")}</ul></div>`;
    rad.hidden = false;
    rad.scrollIntoView?.({ block: "nearest", behavior: "smooth" });
  };
  const forlopp = $(".lxl-forlopp");
  let avbrytare = null;
  $('[data-act="avbryt"]').addEventListener("click", () => avbrytare?.abort());

  vy.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (avbrytare) return;
    const knapp = $('[data-act="spara"]');
    const harFil = st.utkast.bilagor.some((b) => b.typ === "pdf" && (b._fil || (b.sokvag && st.kopiaAv)));
    avbrytare = new AbortController();
    knapp.disabled = true;
    knapp.lastElementChild.textContent = "Sparar…";
    // Under sparningen: lämnar läraren sidan avbryts uppladdningen (annars sparas läxan ändå).
    slappVakt();
    const slappSparVakt = armeraLamnaVakt({
      text: SPARAR_TEXT,
      fraga: (t) => {
        const ga = window.confirm(t);
        if (ga) avbrytare?.abort();
        return ga;
      },
    });
    const staller = (andel) => {
      if (!harFil) return;
      forlopp.hidden = false;
      forlopp.querySelector("progress").value = andel;
      forlopp.querySelector(".lxl-forlopp-text").textContent = andel >= 1 ? "Filen är uppladdad – sparar läxan…" : `Laddar upp… ${Math.round(andel * 100)} %`;
    };
    try {
      const r = await sparaUtkast(st.utkast, { original: st.original, onProgress: staller, signal: avbrytare.signal, deps });
      if (!r.ok) return visaFel(r.errors);
      if (!vy.isConnected) return; // läraren gick vidare – rör inte den nya sidans adress
      const namn = st.utkast.klasser.map((k) => st.mina.find((c) => c.id === k)?.name || k);
      const text = r.ids.length > 1 ? `${r.ids.length} läxor är sparade – en för varje klass (${namn.join(", ")}).` : `”${st.utkast.titel.trim()}” är sparad.`;
      const forsta = st.utkast.klasser[0];
      saveClass(forsta);
      history.replaceState(null, "", `${HASH}?klass=${encodeURIComponent(forsta)}`);
      renderLista(ctx, host, { klass: forsta, meddelande: { text, varningar: r.warnings } });
    } catch (err) {
      console.warn("Spara läxa", err);
      if (err?.kopiering) {
        // Originalets fil gick inte att hämta – läraren väljer den igen.
        const j = st.utkast.bilagor.findIndex((b) => b.id === err.kopiering);
        if (j >= 0) st.utkast.bilagor[j] = { id: err.kopiering, typ: "pdf" };
        bilagor.rita();
        return visaFel([err.message]);
      }
      let sparade = "";
      if (err?.sparade?.length && !st.id) {
        // Klasserna sparas i ordning: de första är klara – ett nytt försök gäller bara resten.
        const klara = st.utkast.klasser.slice(0, err.sparade.length);
        sparade = ` (Läxan är redan sparad för ${klara.map((k) => st.mina.find((c) => c.id === k)?.name || k).join(", ")} – ett nytt försök sparar bara resten.)`;
        st.utkast.klasser = st.utkast.klasser.filter((k) => !klara.includes(k));
        vy.querySelectorAll("[data-klass]").forEach((x) => (x.checked = st.utkast.klasser.includes(x.dataset.klass)));
      }
      if (String(err?.code || "").startsWith("storage/")) {
        const { storageFelText } = await import("../laxor-storage.js");
        return visaFel([storageFelText(err) + sparade]);
      }
      visaFel([felText(err) + sparade]);
    } finally {
      slappSparVakt();
      avbrytare = null;
      forlopp.hidden = true;
      knapp.disabled = false;
      knapp.lastElementChild.textContent = "Spara läxan";
      if (vy.isConnected) visaOsparat(); // osparat igen (sparningen misslyckades) → vakten tillbaka, felet står kvar
    }
  });

  $('[data-act="tillbaka"]').addEventListener("click", () => ctx.go(st.utkast.klasser[0] ? `${HASH}?klass=${encodeURIComponent(st.utkast.klasser[0])}` : HASH));
  $('[data-act="visa"]')?.addEventListener("click", () => ctx.go(`#/larare/laxor/visa?id=${encodeURIComponent(st.id)}`));
  $('[data-act="radera"]')?.addEventListener("click", () => fragaRadera($(".lxl-radera"), st.original, () => {
    slappVakt();
    ctx.go(`${HASH}?klass=${encodeURIComponent(st.original.classId)}`);
  }));

  const rubrik = st.id ? `Redigera ”${st.original.titel}”` : st.kopiaAv ? `Kopiera ”${st.kopiaAv.titel}” till en annan klass` : "Ny läxa";
  host.replaceChildren(enkelYta(sidhuvud({ rubrik }), vy));
  bilagor.rita();
  ritaKlar();
  ritaSynlig();
  andrad();
  if (ny && !st.utkast.titel) $('[data-k="titel"]').focus();
}
