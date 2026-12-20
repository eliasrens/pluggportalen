// ============================================================================
// Läxor E (#943, §4.2 steg 3): "Skriv" – ordet visas, eleven skriver
// översättningen. Rättningen: src/laxor/glosor-rattning.js (ett tecken fel =
// "Nästan! Rätt stavning: …", räknas inte som rätt). Om och om igen: varje
// omgång blandas och orden eleven missade kommer en gång extra (skrivOmgang).
// Steg-gränssnittet: lxe-glosor-delat.js, plus
//   ctx.basta()                   bästa hittills (procent) – visas i slutrutan
//   ctx.ratt(myntRad)             varje rätt svar (skalet kallar myntkroken)
//   ctx.omgangKlar(pr, myntRad)   → nyttResultat(…) – skalet sparar och kallar myntkroken
// ============================================================================

import { escHtml } from "../../ui.js";
import { rattaGlosa } from "../glosor-rattning.js";
import { procent, skrivOmgang } from "./lxe-glosor-logik.js";
import { STANG_KNAPP, klartRuta, langAttr, langFran, langTill, stapel, talKnapp } from "./lxe-glosor-delat.js";

// Specialtecken under svarsrutan för språk vars bokstäver inte finns på en svensk Chromebook.
const TECKEN = {
  "es-ES": ["á", "é", "í", "ó", "ú", "ñ", "ü", "¿", "¡"],
  "de-DE": ["ä", "ö", "ü", "ß"],
  "fr-FR": ["à", "â", "ç", "é", "è", "ê", "ë", "î", "ï", "ô", "ù", "û", "œ"],
};

let nastaId = 0;

export function skrivSteg({ yta, g, ritaTal, basta, ratt: vidRatt, omgangKlar: vidKlar }) {
  let lista = skrivOmgang(g.kort);
  let i = 0;
  let ratt = 0;
  let missade = [];
  let svarat = false;
  let timer = 0;
  const fran = langFran(g);
  const till = langTill(g);
  const tecken = TECKEN[till] || [];
  const inId = `lxe-glos-in-${++nastaId}`;

  function fraga() {
    clearTimeout(timer);
    svarat = false;
    const k = g.kort[lista[i]];
    yta.innerHTML = `
      <div class="lxe-glos-skriv">
        <p class="lxe-glos-status">Ord <b>${i + 1}</b> av ${lista.length} · <b>${ratt}</b> rätt</p>
        ${stapel(i / lista.length)}
        <p class="lxe-glos-mynt" data-mynt hidden></p>
        <div class="lxe-glos-fraga">
          <small>${escHtml(g.fran)}</small>
          <span class="lxe-glos-fraga-ord"><b ${langAttr(fran)}>${escHtml(k.fram)}</b>${talKnapp(k.fram, fran)}</span>
        </div>
        <form class="lxe-glos-svar" data-form autocomplete="off">
          <label class="lxe-glos-svar-etikett" for="${inId}">På ${escHtml(g.till.toLocaleLowerCase("sv"))}:</label>
          <div class="lxe-glos-svar-rad">
            <input id="${inId}" class="lxe-glos-in" data-in type="text" ${langAttr(till)}
              autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="120" />
            <button type="submit" class="lxe-knapp" data-svara>Svara</button>
          </div>
          ${tecken.length ? `<div class="lxe-glos-tecken" aria-label="Specialtecken">${tecken.map((t) => `<button type="button" class="lxe-glos-tecken-knapp" data-tecken="${t}">${t}</button>`).join("")}</div>` : ""}
        </form>
        <div class="lxe-glos-besked" data-besked aria-live="polite"></div>
        ${STANG_KNAPP}
      </div>`;
    ritaTal();
    yta.querySelector("[data-in]").focus();
  }

  function svara() {
    if (svarat) return nasta();
    const inp = yta.querySelector("[data-in]");
    if (!inp.value.trim()) return inp.focus();
    svarat = true;
    const k = g.kort[lista[i]];
    const svar = k.godtar.map((f) => rattaGlosa(inp.value, f));
    const ok = svar.some((s) => s.ratt);
    const nastan = !ok && svar.find((s) => s.nastan);
    inp.readOnly = true;
    inp.classList.add(ok ? "ratt" : nastan ? "nastan" : "fel");
    for (const x of yta.querySelectorAll("[data-tecken]")) x.disabled = true;
    yta.querySelector("[data-svara]").textContent = "Nästa →";
    const besked = yta.querySelector("[data-besked]");
    if (ok) {
      ratt++;
      const annan = k.bak.toLocaleLowerCase("sv") !== inp.value.trim().toLocaleLowerCase("sv");
      besked.innerHTML = `<p class="lxe-glos-ratt">✅ Rätt!${annan ? ` <span ${langAttr(till)}>${escHtml(k.bak)}</span>` : ""}</p>`;
      vidRatt(yta.querySelector("[data-mynt]"));
      timer = setTimeout(nasta, 900);
    } else {
      if (!missade.includes(k.id)) missade.push(k.id);
      const facit = nastan ? nastan.facit : k.bak;
      besked.innerHTML = nastan
        ? `<p class="lxe-glos-nastan">🟡 Nästan! Rätt stavning: <b ${langAttr(till)}>${escHtml(facit)}</b>${talKnapp(facit, till)}</p>`
        : `<p class="lxe-glos-fel">❌ Rätt svar: <b ${langAttr(till)}>${escHtml(facit)}</b>${talKnapp(facit, till)}</p>`;
      ritaTal();
    }
    yta.querySelector("[data-svara]").focus();
  }

  function nasta() {
    clearTimeout(timer);
    i++;
    if (i < lista.length) fraga();
    else klar();
  }

  function klar() {
    const pr = procent(ratt, lista.length);
    const fore = basta();
    const fel = missade.map((id) => g.kort[id]);
    yta.innerHTML = klartRuta({
      emoji: pr === 100 ? "🏆" : pr >= 80 ? "🎉" : "💪",
      rubrik: `${ratt} av ${lista.length} rätt – <b>${pr} %</b>`,
      mer: `<p>${pr > fore ? "Nytt rekord!" : `Bästa hittills: ${fore} %`}</p>
        <p class="lxe-glos-mynt" data-mynt hidden></p>
        ${fel.length ? `<div class="lxe-glos-ova-mer"><p>Öva lite mer på:</p><ul>${fel.map((k) => `<li><b>${escHtml(k.fram)}</b> – ${escHtml(k.bak)}</li>`).join("")}</ul>
          <p class="lxe-tyst">De kommer en gång extra i nästa omgång.</p></div>` : ""}`,
      knappar: `<button type="button" class="lxe-knapp lxe-knapp-stor" data-act="skriv-igen">Kör igen</button>
        <button type="button" class="lxe-knapp lxe-knapp-stor lxe-knapp-ljus" data-act="lista">Klar</button>`,
    });
    vidKlar(pr, yta.querySelector("[data-mynt]"));
    yta.querySelector('[data-act="skriv-igen"]').focus();
  }

  function igen() {
    lista = skrivOmgang(g.kort, missade);
    i = 0;
    ratt = 0;
    missade = [];
    fraga();
  }

  function klick(e) {
    const t = e.target.closest("[data-tecken]");
    if (t) {
      const inp = yta.querySelector("[data-in]");
      if (!inp || inp.readOnly) return;
      inp.setRangeText(t.dataset.tecken, inp.selectionStart ?? inp.value.length, inp.selectionEnd ?? inp.value.length, "end");
      inp.focus();
      return;
    }
    if (e.target.closest("[data-act]")?.dataset.act === "skriv-igen") igen();
  }
  function skicka(e) {
    if (!e.target.matches("[data-form]")) return;
    e.preventDefault();
    svara();
  }

  yta.addEventListener("click", klick);
  yta.addEventListener("submit", skicka);
  fraga();
  return () => {
    clearTimeout(timer);
    yta.removeEventListener("click", klick);
    yta.removeEventListener("submit", skicka);
  };
}
