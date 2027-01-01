// ============================================================================
// Läxor B (#938, spec §0.1): projektorvyn #/larare/laxor/visa?id=<laxaId> –
// en FAST adress som läraren kan lägga som knapp eller bokmärke i
// Klassrumsverktyget. Stor text, PDF:en stort (webbläsarens inbyggda visare,
// ingen pdf.js – docs/LAXOR.md beslut 3), bilder med <img>, glosorna som en
// lista (ur bilagans data – D/E behöver inte ändra något här), tabellerna,
// länkar och Plugga-området. Knappen Helskärm (helskarm.js).
// Route i app.js (som /larare/prov/tillfalle); laddas DYNAMISKT (#271).
// ============================================================================

import { laddaLarareUi } from "../../larare-ui/grund.js";
import { el, esc, icon, isTeacher, lamnad, renderGate } from "../../teacher-shared.js";
import { getParams } from "../../ui.js";
import { createFullscreenButton } from "../../helskarm.js";
import { bilagetyp } from "../bilagetyper.js";
import { arHttps } from "../typer/lank.js";
import { laxTextHtml } from "../laxtext.js";
import { tillText } from "../veckans-laxor.js";
import { hamtaLaxa } from "./laxl-data.js";
import { HASH } from "./page-larare-laxor.js";

export async function pageLaxaVisa(ctx) {
  ctx.renderTopbar();
  if (!isTeacher()) return renderGate(ctx);
  const { id } = getParams();
  await laddaLarareUi(); // projektorns färger (.larare-projektor i tokens.css)
  if (lamnad(ctx)) return;
  const sida = el(`<div class="teacher-page teacher-dark larare-projektor lxl-visa"><div class="spinner">Laddar läxan…</div></div>`);
  ctx.app.replaceChildren(sida);
  let laxa = null;
  try {
    laxa = id ? await hamtaLaxa(id) : null;
  } catch (err) {
    console.warn("Projektorvyn", err);
  }
  if (lamnad(ctx)) return;
  if (!laxa) {
    sida.replaceChildren(el(`<div class="panel lxl-fel" role="alert"><p>Läxan finns inte – eller så hör den till en klass som du inte har.</p>
      <button class="btn" data-hash="${HASH}">← Läxor</button></div>`));
    sida.querySelector("[data-hash]").addEventListener("click", () => ctx.go(HASH));
    return;
  }

  const vy = el(`<div class="lxl-visa-yta">
    <div class="lxl-visa-rad">
      <button type="button" class="btn small ghost" data-act="tillbaka">← Läxor</button>
      <span class="lxl-spacer"></span>
    </div>
    <header class="lxl-visa-huvud">
      <h1 class="lxl-visa-titel">${esc(laxa.titel)}</h1>
      <p class="lxl-visa-meta">${laxa.amne ? `<span class="lxl-amne">${esc(laxa.amne)}</span>` : ""}<span>${esc(tillText(laxa.klarTill))}</span></p>
      ${laxa.beskrivning ? `<p class="lxl-visa-beskrivning">${esc(laxa.beskrivning)}</p>` : ""}
    </header>
    <div class="lxl-visa-bilagor"></div>
  </div>`);
  vy.querySelector('[data-act="tillbaka"]').addEventListener("click", () => ctx.go(`${HASH}?klass=${encodeURIComponent(laxa.classId)}`));
  const helskarm = createFullscreenButton(vy, { cls: "btn small lxl-helskarm", text: true });
  if (helskarm) vy.querySelector(".lxl-visa-rad").appendChild(helskarm.el);
  const host = vy.querySelector(".lxl-visa-bilagor");
  for (const b of laxa.bilagor || []) host.appendChild(bilagaVy(b));
  sida.replaceChildren(vy);
}

function bilagaVy(b) {
  const typ = bilagetyp(b.typ);
  const ruta = el(`<section class="lxl-visa-bilaga lxl-visa-${esc(b.typ)}" aria-label="${esc(typ?.namn || b.typ)}"></section>`);
  if (b.typ === "text") ruta.innerHTML = `<div class="lxl-visa-text">${laxTextHtml(b.text)}</div>`;
  else if (b.typ === "lank") {
    ruta.innerHTML = arHttps(b.url)
      ? `<a class="lxl-visa-lank" href="${esc(b.url)}" target="_blank" rel="noopener noreferrer"><span aria-hidden="true">🔗</span> <b>${esc(b.rubrik || b.url)}</b>${b.rubrik ? `<small>${esc(b.url)}</small>` : ""}</a>`
      : `<p class="hint">Länken är inte giltig.</p>`;
  } else if (b.typ === "glosor") {
    const par = Array.isArray(b.par) ? b.par : [];
    ruta.innerHTML = `<table class="lxl-visa-glosor"><thead><tr><th>${esc(b.fran || "")}</th><th>${esc(b.till || "")}</th></tr></thead>
      <tbody>${par.map((p) => `<tr><td>${esc(p.a)}</td><td>${esc(p.b)}</td></tr>`).join("")}</tbody></table>`;
  } else if (b.typ === "tabell") {
    const t = Array.isArray(b.tabeller) ? b.tabeller : [];
    ruta.innerHTML = `<p class="lxl-visa-stor"><span aria-hidden="true">✖️</span> Gångertabell: <b>${esc(t.map((x) => `${x}:an`).join(", "))}</b>${b.division ? " – även division" : ""}</p>
      <p class="hint">Mål: ${esc(b.mal ?? 20)} rätt i rad</p>`;
  } else if (b.typ === "plugga") {
    ruta.innerHTML = `<p class="lxl-visa-stor"><span aria-hidden="true">🎯</span> Öva i Plugga: <b class="lxl-plugga-namn">${esc(b.areaId)}</b></p>`;
    import("../../data-content.js").then(async (d) => {
      const [amnen, omraden] = await Promise.all([d.getSubjects(), d.getAreas(b.subjectId)]);
      const amne = amnen.find((x) => x.id === b.subjectId);
      const omr = omraden.find((x) => x.id === b.areaId);
      ruta.querySelector(".lxl-plugga-namn").textContent = [amne?.name, omr?.name || omr?.title].filter(Boolean).join(" → ") || b.areaId;
    }).catch(() => {});
  } else if (b.typ === "pdf") ritaFil(ruta, b);
  return ruta;
}

/** PDF:en stort i en <iframe>, en bild med <img>; "Öppna i ny flik" som reserv. */
function ritaFil(ruta, b) {
  ruta.innerHTML = `<div class="spinner">Hämtar ${esc(b.filnamn || "filen")}…</div>`;
  import("../laxor-storage.js").then((m) => m.filUrl(b.sokvag)).then((url) => {
    const bild = b.mime !== "application/pdf";
    ruta.innerHTML = `${bild
      ? `<img class="lxl-visa-img" src="${esc(url)}" alt="${esc(b.filnamn || "Bild")}" />`
      : `<iframe class="lxl-visa-pdf" src="${esc(url)}" title="${esc(b.filnamn || "PDF")}"></iframe>`}
      <p class="lxl-knappar"><a class="btn small ghost" href="${esc(url)}" target="_blank" rel="noopener">${icon("eye", 15)}<span>Öppna i ny flik</span></a>
      <span class="hint">${esc(b.filnamn || "")}</span></p>`;
  }, (err) => {
    console.warn("Läxans fil", err);
    ruta.innerHTML = `<p class="err-inline">Filen ”${esc(b.filnamn || "")}” gick inte att hämta.</p>`;
  });
}
