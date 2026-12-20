// ============================================================================
// Läxor D (#940, spec §4.1): redigeraren för en glosbilaga i lärarformuläret
// ("+ Glosor", kroken LAGG_TILL i laxl-bilagor.js). Laddas LATT – först när en
// glosbilaga visas.
//   • två kolumner med rubriker som går att ändra ("Svenska" | "Engelska" →
//     t.ex. Spanska), en rad per ordpar, "+ Lägg till ord" (Enter i högra
//     rutan går till nästa rad)
//   • Klistra in: en ruta som tar emot rader (tab/;/-/=) eller två kolumner,
//     förhandsgranskning innan något ändras (glosor-inklistring.js). Klistrar
//     läraren in flera rader direkt i en ordruta öppnas rutan av sig själv.
//   • Hämta från en tidigare läxa: gloslistorna i de valda klassernas läxor
//     (inga klasser valda → alla lärarens klasser), samma förhandsgranskning
//   • 2–40 ordpar, dubbletter ger en varning (inget fel)
// Kontraktet: ritaGlosor(b, { andra, klasser, laxaId }) → HTMLElement
// (laxl-form-bilagor.js). Formuläret ritar inte om – listan här är sanningen,
// varje ändring går till andra({ fran, till, par }).
// ============================================================================

import { el, esc, icon } from "../../teacher-shared.js";
import { GRANS, trimmad } from "../typer/delat.js";
import { STANDARD_FRAN, STANDARD_TILL } from "../typer/glosor.js";
import { dubbletter, slaIhop, tidigareGloslistor, tolkaGlosor } from "../glosor-inklistring.js";
import { tillText } from "../veckans-laxor.js";

const MAX = GRANS.glosparMax;
const tomRad = () => ({ a: "", b: "" });
const ifylld = (p) => trimmad(p.a) || trimmad(p.b);
const ordpar = (n) => `${n} ordpar`;

export function ritaGlosor(b, { andra, klasser = () => [], laxaId = null }) {
  const st = {
    fran: b.fran || STANDARD_FRAN,
    till: b.till || STANDARD_TILL,
    par: Array.isArray(b.par) && b.par.length ? b.par.map((p) => ({ a: p?.a ?? "", b: p?.b ?? "" })) : [tomRad(), tomRad()],
  };
  const vy = el(`<div class="lxl-glosor">
    <div class="lxl-glos-verktyg">
      <button type="button" class="btn small ghost" data-act="klistra" aria-expanded="false">${icon("clipboard", 15)}<span>Klistra in en lista</span></button>
      <button type="button" class="btn small ghost" data-act="hamta" aria-expanded="false">${icon("copy", 15)}<span>Hämta från en tidigare läxa</span></button>
    </div>
    <div class="lxl-glos-panel" data-panel="klistra" hidden>
      <label class="lxl-falt"><span>Klistra in orden <span class="hint">– en rad per ordpar: <code>hund - dog</code>, <code>hund;dog</code> eller två kolumner från Excel/Docs</span></span>
        <textarea rows="5" data-k="klistra" placeholder="hund - dog&#10;katt - cat&#10;häst - horse"></textarea></label>
      <div class="lxl-glos-forhand" aria-live="polite"></div>
    </div>
    <div class="lxl-glos-panel" data-panel="hamta" hidden><div class="lxl-glos-tidigare"></div><div class="lxl-glos-forhand" aria-live="polite"></div></div>
    <div class="lxl-glos-lista" role="group" aria-label="Gloslistan">
      <div class="lxl-glos-rad lxl-glos-rubrik">
        <span class="lxl-glos-nr" aria-hidden="true">#</span>
        <input type="text" data-k="fran" maxlength="${GRANS.sprak}" value="${esc(st.fran)}" aria-label="Rubrik för vänsterkolumnen (t.ex. Svenska)" title="Rubriken går att ändra" />
        <input type="text" data-k="till" maxlength="${GRANS.sprak}" value="${esc(st.till)}" aria-label="Rubrik för högerkolumnen (t.ex. Engelska, Spanska)" title="Rubriken går att ändra" />
        <span class="lxl-glos-bort-plats"></span>
      </div>
      <ol class="lxl-glos-rader"></ol>
    </div>
    <div class="lxl-glos-fot">
      <button type="button" class="btn small ghost" data-act="ny-rad">${icon("plus", 15)}<span>Lägg till ord</span></button>
      <span class="hint lxl-glos-antal" aria-live="polite"></span>
    </div>
    <p class="lxl-glos-varning" data-listvarning role="status" hidden></p>
  </div>`);
  const $ = (s) => vy.querySelector(s);
  const raderEl = $(".lxl-glos-rader");
  let oppenForhand = null; // [host, data, efter] – ritas om när listan ändras

  const spara = () => andra({ fran: st.fran.trim() || STANDARD_FRAN, till: st.till.trim() || STANDARD_TILL, par: st.par.map((p) => ({ a: p.a, b: p.b })) });

  // --- Raderna ----------------------------------------------------------------------
  function radEl(p, i) {
    const li = el(`<li class="lxl-glos-rad">
      <span class="lxl-glos-nr" aria-hidden="true">${i + 1}</span>
      <input type="text" data-sida="a" maxlength="${GRANS.ord}" value="${esc(p.a)}" aria-label="${esc(st.fran)}, ord ${i + 1}" autocomplete="off" spellcheck="false" />
      <input type="text" data-sida="b" maxlength="${GRANS.ord}" value="${esc(p.b)}" aria-label="${esc(st.till)}, ord ${i + 1}" autocomplete="off" spellcheck="false" />
      <button type="button" class="btn small ghost lxl-glos-bort" aria-label="Ta bort ord ${i + 1}" title="Ta bort raden">${icon("x", 14)}</button>
    </li>`);
    return li;
  }
  function ritaRader(fokus) {
    raderEl.replaceChildren(...st.par.map(radEl));
    if (fokus) raderEl.children[fokus.i]?.querySelector(`[data-sida="${fokus.sida}"]`)?.focus();
    status();
  }
  function status() {
    const n = st.par.filter((p) => trimmad(p.a) && trimmad(p.b)).length;
    $(".lxl-glos-antal").textContent = `${ordpar(n)} · minst ${GRANS.glosparMin}, högst ${MAX}`;
    $('[data-act="ny-rad"]').disabled = st.par.length >= MAX;
    // en halv rad: den tomma rutan markeras ("båda orden behövs" när läxan sparas)
    [...raderEl.children].forEach((li, i) => li.querySelectorAll("[data-sida]").forEach((inp) => {
      inp.classList.toggle("lxl-glos-saknas", !!ifylld(st.par[i]) && !trimmad(st.par[i][inp.dataset.sida]));
    }));
    const dubbel = dubbletter(st.par);
    const varn = [
      dubbel.length ? `Samma ord finns flera gånger: ${dubbel.join(", ")}. Det går att spara, men eleven kan bli osäker.` : "",
      st.par.length >= MAX ? `Listan är full (högst ${MAX} ordpar).` : "",
    ].filter(Boolean);
    $("[data-listvarning]").textContent = varn.join(" ");
    $("[data-listvarning]").hidden = !varn.length;
    if (oppenForhand) forhand(...oppenForhand);
  }
  function nyRad(fokusSida = "a") {
    if (st.par.length >= MAX) return;
    st.par.push(tomRad());
    spara();
    ritaRader({ i: st.par.length - 1, sida: fokusSida });
  }

  raderEl.addEventListener("input", (e) => {
    const li = e.target.closest(".lxl-glos-rad");
    const i = [...raderEl.children].indexOf(li);
    if (i < 0 || !e.target.dataset.sida) return;
    st.par[i][e.target.dataset.sida] = e.target.value;
    spara();
    status();
  });
  raderEl.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" || !e.target.dataset.sida) return;
    e.preventDefault(); // Enter skickar aldrig formuläret härifrån
    const i = [...raderEl.children].indexOf(e.target.closest(".lxl-glos-rad"));
    if (e.target.dataset.sida === "a") return raderEl.children[i].querySelector('[data-sida="b"]').focus();
    if (i < st.par.length - 1) return raderEl.children[i + 1].querySelector('[data-sida="a"]').focus();
    nyRad();
  });
  raderEl.addEventListener("click", (e) => {
    const knapp = e.target.closest(".lxl-glos-bort");
    if (!knapp) return;
    const i = [...raderEl.children].indexOf(knapp.closest(".lxl-glos-rad"));
    st.par.splice(i, 1);
    if (!st.par.length) st.par.push(tomRad());
    spara();
    ritaRader({ i: Math.min(i, st.par.length - 1), sida: "a" });
  });
  // Flera rader inklistrade i en ordruta → inklistringsrutan med texten
  raderEl.addEventListener("paste", (e) => {
    const text = e.clipboardData?.getData("text/plain") || "";
    if (!/[\n\t]/.test(text.trim())) return;
    e.preventDefault();
    if ($('[data-panel="klistra"]').hidden) oppna("klistra");
    $('[data-k="klistra"]').value = text;
    visaKlistrat();
  });
  for (const k of ["fran", "till"]) {
    $(`[data-k="${k}"]`).addEventListener("input", (e) => {
      st[k] = e.target.value;
      spara();
    });
    $(`[data-k="${k}"]`).addEventListener("change", () => ritaRader()); // etiketterna på raderna
    $(`[data-k="${k}"]`).addEventListener("keydown", (e) => {
      if (e.key !== "Enter") return;
      e.preventDefault(); // Enter i en rubrik sparar inte läxan – vidare till första ordet
      raderEl.querySelector('[data-sida="a"]')?.focus();
    });
  }
  $('[data-act="ny-rad"]').addEventListener("click", () => nyRad());

  // --- Panelerna: Klistra in / Hämta ---------------------------------------------------
  function oppna(vilken) {
    oppenForhand = null;
    vy.querySelectorAll("[data-panel]").forEach((p) => {
      const pa = p.dataset.panel === vilken && p.hidden;
      p.hidden = !pa;
      $(`[data-act="${p.dataset.panel}"]`).setAttribute("aria-expanded", String(pa));
    });
    return !$(`[data-panel="${vilken}"]`).hidden;
  }
  const stang = () => vy.querySelectorAll("[data-panel]").forEach((p) => {
    oppenForhand = null;
    p.hidden = true;
    $(`[data-act="${p.dataset.panel}"]`).setAttribute("aria-expanded", "false");
  });

  /** Förhandsgranskningen: nya ordpar + vad som händer med listan, knapparna Lägg till / Ersätt. */
  function forhand(host, { par, rubriker = null, fel = [], tomma = 0 }, efter) {
    oppenForhand = par.length ? [host, { par, rubriker, fel, tomma }, efter] : null;
    if (!par.length && !fel.length) return host.replaceChildren();
    const finns = st.par.filter(ifylld).length;
    const sist = slaIhop(st.par, par);
    const ersatt = slaIhop(st.par, par, { ersatt: true });
    const dubbel = dubbletter(finns ? sist.par : ersatt.par);
    const rub = rubriker || { fran: st.fran, till: st.till };
    const vy2 = el(`<div class="lxl-glos-forhand-inner">
      <p class="lxl-glos-forhand-rubrik"><b>${par.length ? `Förhandsgranskning: ${ordpar(par.length)}` : "Inga ordpar hittades"}</b>
        ${tomma ? `<span class="hint">· ${tomma === 1 ? "1 tom rad" : `${tomma} tomma rader`} hoppades över</span>` : ""}
        ${rubriker ? `<span class="hint">· rubrikerna blir ${esc(rubriker.fran)} | ${esc(rubriker.till)}</span>` : ""}</p>
      ${par.length ? `<div class="lxl-glos-tabellram"><table class="lxl-glos-tabell">
        <thead><tr><th scope="col">${esc(rub.fran)}</th><th scope="col">${esc(rub.till)}</th></tr></thead>
        <tbody>${par.map((p, i) => `<tr class="${i >= MAX ? "lxl-glos-utanfor" : ""}"><td>${esc(p.a)}</td><td>${esc(p.b)}</td></tr>`).join("")}</tbody>
      </table></div>` : ""}
      ${fel.length ? `<div class="lxl-fil-fel"><b>${fel.length === 1 ? "En rad" : `${fel.length} rader`} kunde inte läsas och tas inte med:</b>
        <ul>${fel.slice(0, 8).map((f) => `<li>Rad ${f.rad}: ”${esc(f.text)}” – ${esc(f.orsak)}</li>`).join("")}${fel.length > 8 ? `<li>… och ${fel.length - 8} till</li>` : ""}</ul></div>` : ""}
      ${dubbel.length ? `<p class="lxl-glos-varning">Samma ord finns flera gånger: ${esc(dubbel.join(", "))} (det går att spara ändå).</p>` : ""}
      ${(finns ? sist : ersatt).utanfor ? `<p class="lxl-glos-varning">Högst ${MAX} ordpar – ${(finns ? sist : ersatt).utanfor} ord får inte plats${finns ? " om de läggs till sist" : ""}.</p>` : ""}
      <div class="lxl-knappar">
        ${par.length && finns ? `<button type="button" class="btn small" data-gor="sist">${icon("plus", 15)}<span>Lägg till sist (${ordpar(sist.par.length)})</span></button>
          <button type="button" class="btn small ghost" data-gor="ersatt"><span>Ersätt listan (${ordpar(ersatt.par.length)})</span></button>`
        : par.length ? `<button type="button" class="btn small" data-gor="ersatt">${icon("check", 15)}<span>Använd ${ordpar(ersatt.par.length)}</span></button>` : ""}
        <button type="button" class="btn small ghost" data-gor="avbryt">Avbryt</button>
      </div>
    </div>`);
    vy2.querySelectorAll("[data-gor]").forEach((k) => k.addEventListener("click", () => {
      oppenForhand = null;
      if (k.dataset.gor !== "avbryt") {
        // räknas om nu – läraren kan ha ändrat listan medan förhandsgranskningen var öppen
        st.par = slaIhop(st.par, par, { ersatt: k.dataset.gor === "ersatt" }).par;
        if (st.par.length < GRANS.glosparMin) while (st.par.length < GRANS.glosparMin) st.par.push(tomRad());
        if (rubriker) {
          st.fran = rubriker.fran;
          st.till = rubriker.till;
          $('[data-k="fran"]').value = st.fran;
          $('[data-k="till"]').value = st.till;
        }
        spara();
        ritaRader();
      }
      efter?.();
      stang();
      $(`[data-act="${host.closest("[data-panel]").dataset.panel}"]`).focus();
    }));
    host.replaceChildren(vy2);
  }

  const klistra = $('[data-k="klistra"]');
  const klistraForhand = $('[data-panel="klistra"] .lxl-glos-forhand');
  function visaKlistrat() {
    forhand(klistraForhand, tolkaGlosor(klistra.value), () => {
      klistra.value = "";
      klistraForhand.replaceChildren();
    });
  }
  klistra.addEventListener("input", visaKlistrat);
  $('[data-act="klistra"]').addEventListener("click", () => {
    if (!oppna("klistra")) return;
    visaKlistrat();
    klistra.focus();
  });

  const hamtaForhand = $('[data-panel="hamta"] .lxl-glos-forhand');
  $('[data-act="hamta"]').addEventListener("click", async () => {
    if (!oppna("hamta")) return;
    const lista = $(".lxl-glos-tidigare");
    hamtaForhand.replaceChildren();
    lista.replaceChildren(el(`<div class="spinner">Letar efter glosor i dina läxor…</div>`));
    let listor;
    try {
      listor = tidigareGloslistor(await laxorFor(klasser()), { utom: laxaId });
    } catch (err) {
      console.warn("Tidigare glosor", err);
      return lista.replaceChildren(el(`<p class="err-inline">Läxorna gick inte att läsa just nu. Försök igen.</p>`));
    }
    if (!listor.length) return lista.replaceChildren(el(`<p class="hint">Det finns inga glosor i ${klasser().length ? "de valda klassernas" : "dina"} tidigare läxor än.</p>`));
    const vy3 = el(`<div><p class="hint">${klasser().length ? "Glosor i de valda klassernas läxor" : "Glosor i dina klassers läxor"} – nyast först. Välj en lista:</p>
      <ul class="lxl-glos-val">${listor.map((g, i) => `<li><button type="button" class="lxl-glos-valknapp" data-i="${i}">
        <b>${esc(g.titel || "Läxa utan titel")}</b>
        <span class="hint">${esc(g.klarTill ? tillText(g.klarTill) : "")} · ${ordpar(g.par.length)} (${esc(g.fran)} – ${esc(g.till)})</span>
        <span class="lxl-glos-smak">${esc(g.par.slice(0, 4).map((p) => `${p.a} – ${p.b}`).join(", "))}${g.par.length > 4 ? " …" : ""}</span>
      </button></li>`).join("")}</ul></div>`);
    vy3.querySelectorAll("[data-i]").forEach((k) => k.addEventListener("click", () => {
      vy3.querySelectorAll("[data-i]").forEach((x) => x.setAttribute("aria-pressed", String(x === k)));
      const g = listor[Number(k.dataset.i)];
      const rubriker = g.fran && g.till && (g.fran !== st.fran || g.till !== st.till) ? { fran: g.fran, till: g.till } : null;
      forhand(hamtaForhand, { par: g.par, rubriker });
      hamtaForhand.querySelector("[data-gor]")?.scrollIntoView?.({ block: "nearest", behavior: "smooth" });
    }));
    lista.replaceChildren(vy3);
  });

  ritaRader();
  return vy;
}

/** Läxorna i klasserna (inga valda → alla lärarens klasser). En fråga per klass. */
async function laxorFor(valda) {
  let ids = valda;
  if (!ids.length) {
    const [{ filterClasses, myRole }, { getClasses }] = await Promise.all([import("../../teacher-role.js"), import("../../data-classes.js")]);
    const [role, alla] = await Promise.all([myRole(), getClasses()]);
    ids = filterClasses(alla, role).map((c) => c.id);
  }
  const { listaLaxor } = await import("./laxl-data.js");
  return (await Promise.all(ids.map((id) => listaLaxor(id)))).flat();
}
