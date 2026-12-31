// ============================================================================
// Pluggporten – lärarsidan: Material (teacher-material.js, #806, #994)
// ----------------------------------------------------------------------------
// Två sidor i samma vy: #/larare/material/plugga (Plugga-områden) och
// #/larare/material/spel?flik=<lasresan|ekvationsresan|brakresan|hitta-ratt|schack>
// (Spel och resor), med flikraden, en hopfällbar hjälptext (vad fliken är till, var
// klassinställningarna finns) och en yta där flikens vy ritas. Vyerna är de gamla sidorna:
// materialtabellen (teacher-content.js), Bråkresans testläge, Hitta rätt!-sidan.
// Flikarna står i teacher-material-flikar.js och laddas med import() (#271).
//
// Vyerna ritas i `sub` = lärarkontexten med app = ytan (och embedded: true, så att de
// hoppar över meny och sidhuvud som Materialet redan har). En flik som rollen inte
// har visas inte; en direktlänk till en admin-flik ger det vanliga "bara admin"-beskedet.
// De gamla adresserna (#/larare/material?flik=…, /innehall, /brakresan, /hitta-ratt?prov=…)
// omdirigeras hit via TEACHER_REDIRECTS.
// ============================================================================

import { ADMIN_ONLY, el, esc, icon, isAdmin, isTeacher, renderGate, teacherHead, teacherNav, wireHashLinks } from "./teacher-shared.js";
import { materialFlik, materialFlikar } from "./teacher-material-flikar.js";
import { hjalpRuta } from "./teacher-hjalptext.js";
import { getParams } from "./ui.js";

const SPEL_HASH = "#/larare/material/spel";
const sidan = () => location.hash.split("?")[0];
let visad = null; // adressen (utan parametrar) som vyn hör till
let stada = null; // städar den visade vyn (t.ex. schackmotorns worker) när man byter flik eller lämnar sidan

function lamnar() {
  if (sidan() === visad) return;
  window.removeEventListener("hashchange", lamnar);
  stada?.();
  stada = null;
}

export async function pageLarareMaterial(ctx) {
  stada?.();
  stada = null;
  ctx.renderTopbar();
  if (!isTeacher()) return renderGate(ctx);
  const admin = isAdmin();
  const params = getParams();
  const spel = sidan() === SPEL_HASH;
  const nyckel = spel ? "spel" : "plugga"; // raden i menyn
  const synliga = spel ? materialFlikar(admin).filter((f) => f.key !== "plugga") : [];
  const vald = spel ? materialFlik(params.flik) : materialFlik("plugga");
  const flik = (spel && vald?.key === "plugga" ? null : vald) || synliga[0];
  // Provspelet i Hitta rätt! (?prov=) är en helskärmsvy som styr hela sidan, som förut.
  if (flik.helsida?.(params) && (!flik.admin || admin)) return flik.rita({ ...ctx, embedded: false });

  const sida = el(`<div class="teacher-page teacher-dark mat-sida"></div>`);
  sida.append(teacherNav(ctx, nyckel), teacherHead(ctx, nyckel));
  const flikrad = el(`<nav class="mat-flikar" aria-label="Spel och resor"${spel ? "" : " hidden"}>${synliga.map((f) =>
    `<a class="mat-flik${f.key === flik.key ? " active" : ""}" href="${SPEL_HASH}?flik=${f.key}" data-hash="${SPEL_HASH}?flik=${f.key}"${
      f.key === flik.key ? ' aria-current="page"' : ""}>${icon(f.icon, 16)}<span>${esc(f.label)}</span></a>`).join("")}</nav>`);
  sida.append(flikrad);
  const host = el(`<div class="mat-host"></div>`);
  if (flik.admin && !admin) {
    // En admin-flik via direktlänk: samma besked som förut, inte en tom sida.
    host.append(el(`<div class="panel"><div class="msg warn">${ADMIN_ONLY}</div></div>`));
    sida.append(host);
    wireHashLinks(ctx, flikrad);
    return ctx.app.replaceChildren(sida);
  }
  // Hjälptexten överst (DEL 8): hopfällbar, valet sparas per underflik. Flik utan hint ritas utan ruta (#814).
  if (flik.hint) sida.append(hjalpRuta(`material-${flik.key}`, flik.hint, ctx));
  sida.append(host);
  wireHashLinks(ctx, flikrad);
  ctx.app.replaceChildren(sida);

  visad = sidan();
  window.addEventListener("hashchange", lamnar);
  const sub = { ...ctx, app: host, renderTopbar() {}, embedded: true };
  try {
    const res = await flik.rita(sub, params);
    stada = res?.destroy ? () => res.destroy() : null;
  } catch (err) {
    console.error("Material: fliken kunde inte laddas:", err);
    host.replaceChildren(el(`<div class="panel"><div class="msg error">Kunde inte ladda ${esc(flik.label)} – ladda om sidan om en stund.
      (${esc(err?.message || err)})</div></div>`));
  }
}
