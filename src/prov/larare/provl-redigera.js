// ============================================================================
// Prov (#739, spec §8.1): skapa / redigera / kopiera ett prov
// (src/prov/larare/provl-redigera.js)
// ----------------------------------------------------------------------------
//   #/larare/prov?vy=ny              nytt prov
//   #/larare/prov?vy=ny&id=<id>      redigera (bara ägaren/admin – andra kopierar)
//   #/larare/prov?vy=ny&kopia=<id>   kopia → osparat utkast med "(kopia)"
// Provets uppgifter + inställningar, frågekorten och "Lägg till fråga" (provl-fragekort.js),
// "Skapa med AI" (provl-ai.js), "Förhandsvisa som elev" (provl-forhandsvisa.js),
// "Skriv ut" (prov-utskrift.js, #747)
// och "Kör i klass" (provtillfället, #740).
// Arbetskopian ändras bara via prov-redigera-ops.js. Spara = validateProv +
// ägarfälten (tillDokument) → setDoc. Osparade ändringar → lämna-vakten frågar.
// ============================================================================

import { el, esc, icon, lamnad } from "../../teacher-shared.js";
import { myRole } from "../../teacher-role.js";
import { GRADES } from "../../grades.js";
import { armeraLamnaVakt } from "../../hitta-ratt/hr-lamna-vakt.js";
import { h, knapp, knapprad, sidhuvud } from "../../larare-ui/index.js";
import { enkelYta, felText as felRad, tillbaka } from "../../larare-undervisning/vy.js";
import { granserFor } from "../prov-statistik.js";
import { TIDSGRANS_MAX, TIDSGRANS_MIN, tolkaTidsgrans } from "../prov-validera.js";
import { kanAndra } from "../prov-lista-ops.js";
import { bild, kopieraProv, nyttProv, provFranDok, tillDokument } from "../prov-redigera-ops.js";
import { fragekort } from "./provl-fragekort.js";
import { myntFalt } from "./provl-mynt.js";
import { bedomningFalt } from "./provl-bedomning.js";
import { felText, hamtaProv, sparaProv } from "./provl-data.js";
import { HASH } from "./page-larare-prov.js";
import { fragaRadera, korIKlass } from "./provl-lista.js";
import { onAuthChange } from "../../auth.js";

const LAMNA_TEXT = "Du har ändringar i provet som inte är sparade. Vill du lämna utan att spara?";
let flash = null; // { id, html } – meddelande efter sparning, visas en gång
onAuthChange(() => (flash = null)); // nästa lärare i samma flik (#999)

export async function renderRedigera(ctx, host, { id, kopia } = {}) {
  // Direkt, före första läsningen: ett sparat formulär ska vara borta när det kollar om något är osparat.
  host.replaceChildren(enkelYta(h("p", { class: "lu-svag", role: "status" }, "Laddar provet…")));
  let role, dok = null;
  try {
    [role, dok] = await Promise.all([myRole(), id || kopia ? hamtaProv(id || kopia) : null]);
  } catch (err) {
    return fel(ctx, host, `Provet gick inte att läsa: ${err?.message || err}`);
  }
  if (lamnad(ctx)) return;
  if ((id || kopia) && !dok) return fel(ctx, host, "Provet finns inte längre.");
  if (id && !kanAndra(dok, role)) return fel(ctx, host, "Bara läraren som skapade provet kan ändra det. Kopiera det i stället.", id);
  const st = {
    id: id || null,
    original: id ? dok : null,
    prov: id ? provFranDok(dok) : kopia ? kopieraProv(dok) : nyttProv(),
    kopiaAv: kopia ? dok.namn : "",
    role,
    oppen: null, // index för frågan vars formulär är öppet, "ny" eller null
  };
  ritaRedigerare(ctx, host, st);
}

function fel(ctx, host, text, kopiaId) {
  host.replaceChildren(enkelYta(tillbaka("Mina prov", HASH), sidhuvud({ rubrik: "Prov" }), felRad(text),
    kopiaId && knapprad(knapp({ text: "Kopiera provet", ikon: "copy", onClick: () => ctx.go(`${HASH}?vy=ny&kopia=${encodeURIComponent(kopiaId)}`) }))));
}

const checked = (on) => (on ? "checked" : "");

function ritaRedigerare(ctx, host, st) {
  const p = st.prov;
  const ins = p.installningar;
  const rubrik = st.id ? `Redigera ”${p.namn}”` : st.kopiaAv ? `Kopia av ”${st.kopiaAv}”` : "Nytt prov";
  const start = st.prov; // Ångra går tillbaka hit
  const vy = el(`<form class="provl-redigera teacher-dark uv-form uv-smal" novalidate>
    <div class="provl-knappar provl-redigera-topp">
      <button type="button" class="btn small ghost" data-act="omrade">${icon("book", 16)}<span>Hämta från område</span></button>
      <button type="button" class="btn small ghost" data-act="ai">${icon("sparkle", 16)}<span>Skapa med AI</span></button>
      <button type="button" class="btn small" data-act="forhand">${icon("eye", 16)}<span>Förhandsvisa som elev</span></button>
      <button type="button" class="btn small ghost" data-act="skrivut">${icon("printer", 16)}<span>Skriv ut</span></button>
    </div>
    ${st.kopiaAv ? `<p class="hint">Kopian är inte sparad än. Ändra det du vill och spara – originalet påverkas inte.</p>` : ""}
    <div class="provl-msg" aria-live="polite">${flash && flash.id === st.id ? flash.html : ""}</div>
    <section class="panel provl-uppgifter" aria-label="Provets uppgifter">
      <div class="provl-grid">
        <label class="provl-falt provl-falt-namn">Namn<input type="text" data-k="namn" maxlength="80" value="${esc(p.namn)}" placeholder="t.ex. Vikingatiden – prov" /></label>
        <label class="provl-falt">Ämne <input type="text" data-k="amne" maxlength="60" value="${esc(p.amne)}" placeholder="t.ex. Historia" /></label>
        <label class="provl-falt">Årskurs<select data-k="arskurs"><option value="">Ingen vald</option>
          ${GRADES.map((g) => `<option value="${g.id}" ${g.id === p.arskurs ? "selected" : ""}>${g.label}</option>`).join("")}</select></label>
        <label class="provl-falt provl-falt-bred">Beskrivning <span class="hint">(valfri – bara lärare ser den)</span>
          <textarea data-k="beskrivning" rows="2" maxlength="1000">${esc(p.beskrivning)}</textarea></label>
      </div>
      <fieldset class="provl-grupp provl-installningar"><legend>Inställningar</legend>
        <label class="provl-check"><input type="checkbox" data-ins="poang" ${checked(ins.poang)} /><span><b>Poängsätt frågorna</b> <span class="hint">– av: bara rätt, fel eller delvis + kommentar</span></span></label>
        <label class="provl-check provl-check-under"><input type="checkbox" data-ins="visaPoangForElev" ${checked(ins.visaPoangForElev !== false)} /><span><b>Visa poängen för eleven</b> <span class="hint">– "(4 p)" vid frågan och "Provet ger högst … poäng" överst</span></span></label>
        <label class="provl-check"><input type="checkbox" data-ins="nivaer" ${checked(ins.nivaer)} /><span><b>Använd nivåerna</b> <span class="hint">EG / G / MG i rättningen</span></span></label>
        <label class="provl-check"><input type="checkbox" data-ins="visaFacit" ${checked(ins.visaFacit)} /><span><b>Visa facit</b> <span class="hint">när provet lämnas tillbaka</span></span></label>
        <label class="provl-check"><input type="checkbox" data-ins="visaKriterier" ${checked(ins.visaKriterier === true)} /><span><b>Visa poängkriterierna</b> <span class="hint">för fritextfrågorna i elevens resultat, efter tillbakalämningen</span></span></label>
        <label class="provl-check"><input type="checkbox" data-ins="stavningskontroll" ${checked(ins.stavningskontroll)} /><span><b>Stavningskontroll</b> <span class="hint">– webbläsarens röda understrykning i elevens svarsrutor</span></span></label>
        <label class="provl-falt provl-tid">Tidsgräns <span class="hint">(minuter, tomt = ingen – standard när provet körs)</span>
          <input type="number" data-ins="tidsgransMin" min="${TIDSGRANS_MIN}" max="${TIDSGRANS_MAX}" step="1" value="${ins.tidsgransMin ?? ""}" placeholder="Ingen" /></label>
      </fieldset>
    </section>
    <section class="provl-fragor" aria-label="Frågor">
      <h3 class="provl-fragor-rubrik"></h3>
      <ol class="provl-fragelista"></ol>
      <div class="provl-lagg-till-host"></div>
    </section>
    <div class="provl-fel-rad" role="alert" hidden></div>
    <div class="provl-radera"></div>
    <div class="uv-spararad">
      <span class="uv-osparat" role="status"></span>
      <button type="submit" class="btn uv-huvud" data-act="spara">${icon("save", 16)}<span>Spara provet</span></button>
      <button type="button" class="btn ghost" data-act="angra" hidden>Ångra</button>
      <button type="button" class="btn ghost" data-act="tillbaka">Tillbaka</button>
      ${st.id ? `<span class="provl-spacer"></span>
        <button type="button" class="btn small" data-act="kor">${icon("users", 16)}<span>Kör i klass</span></button>
        <button type="button" class="btn small ghost" data-act="kopia">${icon("copy", 16)}<span>Kopiera</span></button>
        <button type="button" class="btn small ghost danger" data-act="radera">${icon("trash", 16)}<span>Radera</span></button>` : ""}
    </div>
  </form>`);
  if (flash?.id === st.id) flash = null;
  const $ = (s) => vy.querySelector(s);

  // --- Osparat-läge -------------------------------------------------------------
  let sparadBild = st.kopiaAv ? "" : bild(st.prov);
  let avarmera = null;
  const slappVakt = () => {
    avarmera?.();
    avarmera = null;
  };
  const andrad = () => {
    const smutsig = bild(st.prov) !== sparadBild;
    if (smutsig && !avarmera) avarmera = armeraLamnaVakt({ text: LAMNA_TEXT });
    if (!smutsig && avarmera) slappVakt();
    $(".provl-fel-rad").hidden = true;
    const text = smutsig ? "Du har ändringar som inte är sparade" : "";
    if ($(".uv-osparat").textContent !== text) $(".uv-osparat").textContent = text;
    $('[data-act="angra"]').hidden = !smutsig || !!st.kopiaAv;
  };
  const andra = (ny) => {
    st.prov = ny;
    andrad();
  };

  $('[data-act="angra"]').addEventListener("click", () => {
    slappVakt();
    Object.assign(st, { prov: start, oppen: null });
    ritaRedigerare(ctx, host, st);
    host.querySelector(".lu-sidrubrik").focus();
  });

  vy.querySelectorAll("[data-k]").forEach((inp) => inp.addEventListener("input", () => {
    andra({ ...st.prov, [inp.dataset.k]: inp.dataset.k === "arskurs" ? inp.value || null : inp.value });
  }));
  vy.querySelectorAll("[data-ins]").forEach((inp) => inp.addEventListener(inp.type === "checkbox" ? "change" : "input", () => {
    const k = inp.dataset.ins;
    const v = inp.type === "checkbox" ? inp.checked : tolkaTidsgrans(inp.value);
    andra({ ...st.prov, installningar: { ...st.prov.installningar, [k]: v === undefined ? inp.value : v } });
    if (k === "poang") {
      mynt.sattPoang(inp.checked);
      visaPoangRuta.disabled = !inp.checked;
      ritaFragor();
    }
  }));
  const visaPoangRuta = $('[data-ins="visaPoangForElev"]');
  visaPoangRuta.disabled = ins.poang === false; // utan poäng visas ingen poäng (#762)
  // Pluggmynt (#746) – eget fält under inställningarna.
  const mynt = myntFalt({
    mynt: ins.mynt, poang: ins.poang,
    onAndra: (m) => andra({ ...st.prov, installningar: { ...st.prov.installningar, mynt: m } }),
  });
  $(".provl-installningar").after(mynt.el);
  // Stavfel och färggränser (#759) – under pluggmynten.
  const bedomning = bedomningFalt({
    installningar: ins,
    onAndra: (andring) => andra({ ...st.prov, installningar: { ...st.prov.installningar, ...andring } }),
  });
  mynt.el.after(bedomning.el);

  // --- Frågekorten (provl-fragekort.js) -------------------------------------------
  const visaMsg = (html) => { $(".provl-msg").innerHTML = html; };
  const { rita: ritaFragor } = fragekort({
    st, andra, lista: $(".provl-fragelista"), laggTill: $(".provl-lagg-till-host"), rubrikEl: $(".provl-fragor-rubrik"), msg: $(".provl-msg"),
  });

  // --- Knapparna ----------------------------------------------------------------
  const visaFel = (fel) => {
    const rad = $(".provl-fel-rad");
    rad.innerHTML = `<div class="msg error"><div>Provet kunde inte sparas. Rätta det här:</div>
      <ul class="error-list">${fel.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div>`;
    rad.hidden = false;
    rad.scrollIntoView({ block: "nearest", behavior: "smooth" });
  };

  $('[data-act="forhand"]').addEventListener("click", async () => {
    const { visaForhandsvisning } = await import("./provl-forhandsvisa.js");
    visaForhandsvisning(st.prov);
  });
  $('[data-act="skrivut"]').addEventListener("click", async () => {
    const { skrivUtProvDok } = await import("../prov-utskrift.js");
    skrivUtProvDok(st.prov);
  });
  const lagtTill = (ny, text) => {
    andra(ny);
    st.oppen = null;
    ritaFragor();
    visaMsg(`<div class="msg ok">${esc(text)} Granska frågorna och spara provet.</div>`);
  };
  $('[data-act="omrade"]').addEventListener("click", async () => {
    const { oppnaFranOmrade } = await import("./provl-fran-omrade.js");
    oppnaFranOmrade(st.prov, st.role, lagtTill);
  });
  $('[data-act="ai"]').addEventListener("click", async () => {
    const { oppnaAiRuta } = await import("./provl-ai.js");
    oppnaAiRuta(st.prov, (ny, text) => {
      andra(ny);
      // Uppgifterna AI:n fyllde i (bara tomma fält) och poängvalet syns direkt.
      vy.querySelectorAll("[data-k]").forEach((inp) => { inp.value = st.prov[inp.dataset.k] ?? ""; });
      $('[data-ins="poang"]').checked = st.prov.installningar.poang !== false;
      lagtTill(st.prov, text);
    });
  });

  vy.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (st.oppen !== null || vy.querySelector(".provl-form")) return visaFel(["Du har en fråga öppen – klicka på Klar/Lägg till eller Avbryt först."]);
    const r = tillDokument(st.prov, st.original, st.role);
    if (!r.ok) return visaFel(r.errors);
    const knapp = $('[data-act="spara"]');
    knapp.disabled = true;
    knapp.lastElementChild.textContent = "Sparar…";
    // #796: ändrade färggränser i ett prov som redan körts → fråga om tillfällena (efter sparningen).
    const gamlaGranser = st.id ? granserFor(st.original?.installningar) : null;
    try {
      const nyttId = await sparaProv(st.id, r.value, st.original);
      slappVakt();
      sparadBild = bild(st.prov);
      const varn = r.warnings.length ? `<ul class="error-list">${r.warnings.map((w) => `<li>${esc(w)}</li>`).join("")}</ul>` : "";
      flash = { id: nyttId, html: `<div class="msg ok">Provet är sparat.${varn}</div>` };
      history.replaceState(null, "", `${HASH}?vy=ny&id=${encodeURIComponent(nyttId)}`);
      renderRedigera(ctx, host, { id: nyttId });
      const nyaGranser = granserFor(r.value.installningar);
      if (gamlaGranser && (gamlaGranser.gul !== nyaGranser.gul || gamlaGranser.gron !== nyaGranser.gron)) {
        import("./provl-granser-efter.js").then((m) => m.fragaOmTillfallen(nyttId, nyaGranser)).catch(() => {});
      }
    } catch (err) {
      knapp.disabled = false;
      knapp.lastElementChild.textContent = "Spara provet";
      visaFel([felText(err)]);
    }
  });

  $('[data-act="tillbaka"]').addEventListener("click", () => ctx.go(HASH)); // vakten frågar om osparat
  $('[data-act="kor"]')?.addEventListener("click", () => {
    // Provtillfället kopierar det SPARADE provet – osparade ändringar följer inte med.
    if (bild(st.prov) !== sparadBild) return visaFel(["Spara provet först – annars körs den sparade versionen utan dina senaste ändringar."]);
    korIKlass(ctx, st.id, $(".provl-msg"));
  });
  $('[data-act="kopia"]')?.addEventListener("click", () => ctx.go(`${HASH}?vy=ny&kopia=${encodeURIComponent(st.id)}`));
  $('[data-act="radera"]')?.addEventListener("click", () => {
    fragaRadera($(".provl-radera"), { id: st.id, namn: st.original?.namn || st.prov.namn }, () => {
      slappVakt();
      ctx.go(HASH);
    });
  });

  host.replaceChildren(enkelYta(tillbaka("Mina prov", HASH), sidhuvud({ rubrik }), vy));
  ritaFragor();
  if (!st.id && !st.kopiaAv && !st.prov.fragor.length) $('[data-k="namn"]').focus();
}
