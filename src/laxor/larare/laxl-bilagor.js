// ============================================================================
// Läxor B (#938, spec §2, §6.3 punkt 3): bilagornas redigerare i formuläret.
//
//   LAGG_TILL  knapparna "+ PDF/bild", "+ Länk", "+ Text", "+ Glosor" (D, #940,
//              laxl-glosor.js, lat), "+ Gångertabell" (E2, laxl-tabell.js,
//              lat), "+ Öva i Plugga"
//              i formulärets ordning. ⚠️ KROKEN för D och E2: en ny bilagetyp i
//              formuläret = EN rad här med { typ, text, ladda } där ladda()
//              ger redigeraren – samma kontrakt som de fyra nedan. D lägger
//              "+ Glosor" och E2 "+ Gångertabell" på de markerade platserna.
//   redigerare(typ) → Promise<rita | null>
//              rita(b, { andra, ersatt, klasser, laxaId }) → HTMLElement
//                andra(patch)  slå ihop fält i bilagan (formuläret ritar inte om)
//                ersatt(b)     byt hela bilagan och rita om kortet
//                klasser()     formulärets valda klasser just nu
//                laxaId        läxan som redigeras (null = ny)
//              Saknas en redigerare (t.ex. en glosbilaga innan D finns) visar
//              formuläret en sammanfattning och behåller bilagan som den är.
// ============================================================================

import { el, esc, icon } from "../../teacher-shared.js";
import { getArea, getAreas, getSubjects } from "../../data-content.js";
import { availableGamemodes } from "../../gamemode-visibility.js";
import { arHttps } from "../typer/lank.js";
import { GRANS } from "../typer/delat.js";
import { laxTextHtml } from "../laxtext.js";
import { formatera, snyggaUrl } from "./laxl-ops.js";
import { FIL_ACCEPT, kontrolleraFil, medValdFil, sniffaMime, storlekText } from "./laxl-fil-ops.js";

const egna = (rita) => () => Promise.resolve(rita);

export const LAGG_TILL = [
  { typ: "pdf", text: "PDF/bild", ladda: egna(ritaPdf) },
  { typ: "lank", text: "Länk", ladda: egna(ritaLank) },
  { typ: "text", text: "Text", ladda: egna(ritaText) },
  { typ: "glosor", text: "Glosor", ladda: () => import("./laxl-glosor.js").then((m) => m.ritaGlosor) },
  { typ: "tabell", text: "Gångertabell", ladda: () => import("./laxl-tabell.js").then((m) => m.ritaTabell) },
  { typ: "plugga", text: "Öva i Plugga", ladda: egna(ritaPlugga) },
];

export async function redigerare(typ) {
  const rad = LAGG_TILL.find((r) => r.typ === typ);
  return rad ? rad.ladda() : null;
}

/** Bilagor utan redigerare (än): en rad som säger vad som finns. */
export function sammanfattning(b) {
  if (b.typ === "glosor") return `${Array.isArray(b.par) ? b.par.length : 0} ordpar (${esc(b.fran || "")} – ${esc(b.till || "")})`;
  if (b.typ === "tabell") return `Tabellerna ${esc((b.tabeller || []).join(", "))}${b.division ? " + division" : ""}`;
  return "";
}

// --- PDF / bild -------------------------------------------------------------------

/** Filens första 12 byte → sniffaMime (null = ingen PDF/bild, undefined = gick inte att läsa). */
async function sniffa(fil) {
  try {
    return sniffaMime(new Uint8Array(await fil.slice(0, 12).arrayBuffer()));
  } catch {
    return undefined;
  }
}

function ritaPdf(b, { ersatt }) {
  const vy = el(`<div class="lxl-fil">
    <div class="lxl-drop" tabindex="0" role="button" aria-label="Välj en PDF eller bild">
      <span class="lxl-drop-ic" aria-hidden="true">${icon("upload", 26)}</span>
      <span><b>Dra hit en PDF eller bild</b> – eller <u>välj fil</u></span>
      <small class="hint">PDF, JPG eller PNG · högst 15 MB</small>
      <input type="file" accept="${FIL_ACCEPT}" hidden />
    </div>
    <p class="lxl-fil-fel" role="alert" hidden></p>
  </div>`);
  const drop = vy.querySelector(".lxl-drop");
  const input = vy.querySelector("input[type=file]");
  const fel = vy.querySelector(".lxl-fil-fel");

  if (b.filId) {
    const vald = el(`<div class="lxl-fil-vald">
      <span class="lxl-fil-ikon" aria-hidden="true">${b.mime === "application/pdf" ? "📄" : "🖼️"}</span>
      <span class="lxl-fil-namn"><b>${esc(b.filnamn)}</b> <span class="hint">${esc(storlekText(b.storlek))}${b._fil ? " · laddas upp när du sparar" : ""}</span></span>
      ${b.sokvag && !b._fil ? `<button type="button" class="btn small ghost" data-act="oppna">${icon("eye", 15)}<span>Öppna</span></button>` : ""}
      <button type="button" class="btn small ghost" data-act="byt">${icon("upload", 15)}<span>Byt fil</span></button>
    </div>`);
    if (b._fil && b.mime !== "application/pdf" && typeof URL.createObjectURL === "function") {
      const bild = el(`<img class="lxl-fil-bild" alt="" />`);
      bild.src = URL.createObjectURL(b._fil);
      bild.addEventListener("load", () => URL.revokeObjectURL(bild.src), { once: true });
      vald.prepend(bild);
      vald.querySelector(".lxl-fil-ikon").remove();
    }
    vald.querySelector('[data-act="byt"]').addEventListener("click", () => input.click());
    vald.querySelector('[data-act="oppna"]')?.addEventListener("click", async (e) => {
      const knapp = e.currentTarget;
      const flik = window.open("", "_blank"); // öppnas i klicket (popup-spärren), adressen sätts sedan
      knapp.disabled = true;
      try {
        const { filUrl } = await import("../laxor-storage.js");
        const url = await filUrl(b.sokvag);
        if (flik) flik.location.href = url;
        else window.open(url, "_blank", "noopener");
      } catch (err) {
        flik?.close();
        fel.textContent = "Filen gick inte att öppna just nu.";
        fel.hidden = false;
      } finally {
        knapp.disabled = false;
      }
    });
    drop.hidden = true;
    vy.prepend(vald);
  }

  async function valj(fil) {
    if (!fil) return;
    const sniffad = await sniffa(fil);
    const k = kontrolleraFil(fil, sniffad);
    if (!k.ok) {
      fel.textContent = k.fel;
      fel.hidden = false;
      input.value = ""; // samma fil igen ska ge en ny "change"
      return;
    }
    ersatt(medValdFil(b, fil, k.mime));
  }
  input.addEventListener("change", () => valj(input.files?.[0]));
  drop.addEventListener("click", () => input.click());
  drop.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      input.click();
    }
  });
  for (const t of ["dragenter", "dragover"]) {
    vy.addEventListener(t, (e) => {
      e.preventDefault();
      drop.classList.add("lxl-drop-over");
    });
  }
  vy.addEventListener("dragleave", (e) => {
    if (!vy.contains(e.relatedTarget)) drop.classList.remove("lxl-drop-over");
  });
  vy.addEventListener("drop", (e) => {
    e.preventDefault();
    drop.classList.remove("lxl-drop-over");
    valj(e.dataTransfer?.files?.[0]);
  });
  return vy;
}

// --- Länk -------------------------------------------------------------------------

function ritaLank(b, { andra }) {
  const vy = el(`<div class="lxl-grid">
    <label class="lxl-falt lxl-falt-bred">Adress<input type="url" inputmode="url" data-k="url" maxlength="${GRANS.url}" value="${esc(b.url || "")}" placeholder="https://…" /></label>
    <label class="lxl-falt lxl-falt-bred"><span>Rubrik <span class="hint">(valfri – visas på elevens kort)</span></span><input type="text" data-k="rubrik" maxlength="${GRANS.rubrik}" value="${esc(b.rubrik || "")}" placeholder="t.ex. Lyssna på kapitel 3" /></label>
    <p class="lxl-fil-fel lxl-falt-bred" role="alert" hidden>Adressen måste börja med https://</p>
  </div>`);
  const url = vy.querySelector('[data-k="url"]');
  const fel = vy.querySelector(".lxl-fil-fel");
  const kolla = () => (fel.hidden = !url.value.trim() || arHttps(url.value));
  url.addEventListener("input", () => andra({ url: url.value.trim() }));
  url.addEventListener("change", () => {
    url.value = snyggaUrl(url.value);
    andra({ url: url.value });
    kolla();
  });
  vy.querySelector('[data-k="rubrik"]').addEventListener("input", (e) => andra({ rubrik: e.target.value }));
  return vy;
}

// --- Text -------------------------------------------------------------------------

function ritaText(b, { andra }) {
  const vy = el(`<div class="lxl-text">
    <div class="lxl-verktyg" role="toolbar" aria-label="Formatering">
      <button type="button" class="btn small ghost" data-fmt="fet" title="Fetstil: **text**"><b>F</b><span class="sr-only"> Fetstil</span></button>
      <button type="button" class="btn small ghost" data-fmt="lista" title="Punktlista: - rad">• Lista</button>
      <span class="hint">**fetstil** · rader som börjar med - blir en lista</span>
    </div>
    <textarea data-k="text" rows="4" maxlength="${GRANS.text}" placeholder="t.ex. Läs sidorna 12–14 och svara på frågorna.">${esc(b.text || "")}</textarea>
    <div class="lxl-forhand" aria-label="Så ser eleven texten"></div>
  </div>`);
  const ta = vy.querySelector("textarea");
  const forhand = vy.querySelector(".lxl-forhand");
  const visa = () => {
    forhand.innerHTML = ta.value.trim() ? `<span class="hint">Så ser eleven den:</span>${laxTextHtml(ta.value)}` : "";
  };
  ta.addEventListener("input", () => {
    andra({ text: ta.value });
    visa();
  });
  vy.querySelectorAll("[data-fmt]").forEach((k) => k.addEventListener("click", () => {
    const r = formatera(ta.value, ta.selectionStart, ta.selectionEnd, k.dataset.fmt);
    ta.value = r.varde;
    ta.focus();
    ta.setSelectionRange(r.start, r.slut);
    andra({ text: ta.value });
    visa();
  }));
  visa();
  return vy;
}

// --- Öva i Plugga: ämne → område → (spelläge) ------------------------------------

function ritaPlugga(b, { andra }) {
  const vy = el(`<div class="lxl-grid">
    <label class="lxl-falt">Ämne<select data-k="subjectId"><option value="">Laddar…</option></select></label>
    <label class="lxl-falt">Område<select data-k="areaId" disabled><option value="">Välj ämne först</option></select></label>
    <label class="lxl-falt"><span>Spelläge <span class="hint">(valfritt)</span></span><select data-k="mode" disabled><option value="">Eleven väljer själv</option></select></label>
    <p class="lxl-fil-fel lxl-falt-bred" role="alert" hidden></p>
  </div>`);
  const [amne, omrade, lage] = ["subjectId", "areaId", "mode"].map((k) => vy.querySelector(`[data-k="${k}"]`));
  const fel = vy.querySelector(".lxl-fil-fel");
  const visaFel = (t) => {
    fel.textContent = t;
    fel.hidden = !t;
  };
  const alternativ = (lista, vald, tom) =>
    `<option value="">${esc(tom)}</option>` + lista.map((x) => `<option value="${esc(x.id)}" ${x.id === vald ? "selected" : ""}>${esc(x.name || x.title || x.id)}</option>`).join("");

  async function fyllLagen() {
    lage.disabled = true;
    lage.innerHTML = `<option value="">Eleven väljer själv</option>`;
    if (!b.subjectId || !b.areaId) return;
    try {
      const area = await getArea(b.subjectId, b.areaId);
      lage.innerHTML = alternativ(availableGamemodes(area || {}), b.mode, "Eleven väljer själv");
      lage.disabled = false;
    } catch {
      /* lägena är valfria – utan dem väljer eleven själv */
    }
  }
  async function fyllOmraden() {
    omrade.disabled = true;
    omrade.innerHTML = `<option value="">${b.subjectId ? "Laddar…" : "Välj ämne först"}</option>`;
    if (!b.subjectId) return fyllLagen();
    try {
      omrade.innerHTML = alternativ(await getAreas(b.subjectId), b.areaId, "Välj område");
      omrade.disabled = false;
    } catch (err) {
      visaFel(`Områdena gick inte att läsa: ${err?.message || err}`);
    }
    return fyllLagen();
  }
  getSubjects().then((amnen) => {
    amne.innerHTML = alternativ(amnen, b.subjectId, "Välj ämne");
    return fyllOmraden();
  }, (err) => visaFel(`Ämnena gick inte att läsa: ${err?.message || err}`));

  amne.addEventListener("change", () => {
    Object.assign(b, { subjectId: amne.value, areaId: "", mode: null });
    andra({ subjectId: amne.value, areaId: "", mode: null });
    fyllOmraden();
  });
  omrade.addEventListener("change", () => {
    Object.assign(b, { areaId: omrade.value, mode: null });
    andra({ areaId: omrade.value, mode: null });
    fyllLagen();
  });
  lage.addEventListener("change", () => andra({ mode: lage.value || null }));
  return vy;
}
