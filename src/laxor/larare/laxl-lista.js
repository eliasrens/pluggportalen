// ============================================================================
// Läxor B (#938, spec §6.2): listan – per klass, vecka för vecka (efter
// slutdatum, nyast först; äldre än förra veckan hopfällt). Varje läxa: titel,
// ämne, slutdatum, bilageikoner, "18 av 24 klara" (.lxl-klara – fylls av
// laxl-klara.js, F #941) och knapparna Redigera, Visa på tavlan, Kopiera till annan
// klass, Arkivera/Återställ och Radera (bekräftas i en ruta på sidan).
// Klassvalet delas med Mina klasser (pp:larare:klass).
// ============================================================================

import { el, emptyState, esc, icon } from "../../teacher-shared.js";
import { filterClasses, myRole } from "../../teacher-role.js";
import { getClasses } from "../../data-classes.js";
import { readSavedClass, saveClass } from "../../teacher-classes-store.js";
import { bilageIkon, bilagetyp } from "../bilagetyper.js";
import { perVecka, tillText } from "../veckans-laxor.js";
import { delaVeckor, larareStatus, synligText, veckoIntervall, veckoRelativ } from "./laxl-ops.js";
import { felText, listaLaxor, raderaLaxa, sattArkiverad } from "./laxl-data.js";
import { HASH } from "./page-larare-laxor.js";

const ARKIV_KEY = "pp:larare:laxor:arkiv";
const lasArkiv = () => {
  try {
    return localStorage.getItem(ARKIV_KEY) === "1";
  } catch {
    return false;
  }
};

export async function renderLista(ctx, host, { klass = "", meddelande = "" } = {}) {
  host.replaceChildren(el(`<div class="spinner">Laddar läxorna…</div>`));
  let mina;
  try {
    const [role, klasser] = await Promise.all([myRole(), getClasses()]);
    mina = filterClasses(klasser, role);
  } catch (err) {
    return host.replaceChildren(el(`<p class="err-inline">Klasserna gick inte att läsa: ${esc(err?.message || err)}</p>`));
  }
  if (!mina.length) {
    return host.replaceChildren(emptyState(ctx, {
      icon: "users", title: "Inga klasser än",
      text: "Läxor läggs upp till en klass. När du har en klass kan du lägga upp läxor här.",
    }));
  }
  const vald = mina.find((c) => c.id === klass) || mina.find((c) => c.id === readSavedClass()) || mina[0];
  saveClass(vald.id);
  const go = (q) => ctx.go(`${HASH}?${q}`);
  const k = `klass=${encodeURIComponent(vald.id)}`;

  const vy = el(`<div class="lxl-lista">
    <div class="lxl-msg" aria-live="polite">${meddelande}</div>
    <div class="lxl-topp">
      <div class="lxl-klassval" role="group" aria-label="Klass">
        ${mina.map((c) => `<button type="button" class="lxl-chip${c.id === vald.id ? " lxl-chip-pa" : ""}" data-klass="${esc(c.id)}" aria-pressed="${c.id === vald.id}">${esc(c.name || c.id)}</button>`).join("")}
      </div>
      <div class="lxl-knappar">
        <button type="button" class="btn gron small" data-act="ny">${icon("plus", 16)}<span>Ny läxa</span></button>
        <button type="button" class="btn small" data-act="mall">${icon("book", 16)}<span>Läsläxa</span></button>
      </div>
    </div>
    <label class="lxl-check lxl-visa-arkiv"><input type="checkbox" data-act="arkiv" ${lasArkiv() ? "checked" : ""} /><span>Visa arkiverade läxor</span></label>
    <div class="lxl-veckor"><div class="spinner">Laddar läxorna…</div></div>
  </div>`);
  const msg = vy.querySelector(".lxl-msg");
  vy.querySelectorAll("[data-klass]").forEach((b) => b.addEventListener("click", () => go(`klass=${encodeURIComponent(b.dataset.klass)}`)));
  vy.querySelector('[data-act="ny"]').addEventListener("click", () => go(`vy=ny&${k}`));
  vy.querySelector('[data-act="mall"]').addEventListener("click", () => go(`vy=ny&mall=laslaxa&${k}`));
  host.replaceChildren(vy);

  let laxor;
  try {
    laxor = await listaLaxor(vald.id);
  } catch (err) {
    vy.querySelector(".lxl-veckor").replaceChildren(el(`<p class="err-inline">${esc(felText(err, "Läxorna gick inte att läsa"))}</p>`));
    return;
  }
  const arkivRuta = vy.querySelector('[data-act="arkiv"]');
  // "18 av 24 klara" (F, #941) – räknarna läses lat och sparas medan listan visas.
  const klara = await import("./laxl-klara.js").then((m) => m.klaraRaknare(vald)).catch(() => null);
  const rita = () => {
    ritaVeckor(ctx, vy, { laxor, klass: vald, visaArkiv: arkivRuta.checked, msg, omrita: rita });
    klara?.fyll(vy.querySelector(".lxl-veckor"), laxor);
  };
  arkivRuta.addEventListener("change", () => {
    try {
      localStorage.setItem(ARKIV_KEY, arkivRuta.checked ? "1" : "0");
    } catch {}
    rita();
  });
  rita();
  // Siffrorna följer elevernas bockar medan listan syns (#945): en gång i minuten
  // och när läraren kommer tillbaka till fliken. Slutar när listan lämnas.
  if (klara?.uppdatera) {
    const vidSynlig = () => {
      if (!vy.isConnected) return sluta();
      klara.uppdatera();
    };
    const timer = setInterval(vidSynlig, 15 * 1000);
    const sluta = () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", vidSynlig);
    };
    document.addEventListener("visibilitychange", vidSynlig);
  }
}

function ritaVeckor(ctx, vy, { laxor, klass, visaArkiv, msg, omrita }) {
  const nu = Date.now();
  const host = vy.querySelector(".lxl-veckor");
  const synliga = laxor.filter((l) => visaArkiv || l.arkiverad !== true);
  if (!synliga.length) {
    const arkiverade = laxor.length - synliga.length;
    host.replaceChildren(emptyState(null, {
      icon: "clipboard", title: `Inga läxor för ${klass.name || klass.id} än`,
      text: `Lägg upp en läxa med en PDF, en länk eller en text – eller börja från mallen Läsläxa.${arkiverade ? ` (${arkiverade} arkiverade är dolda.)` : ""}`,
    }));
    return;
  }
  const { veckor, aldre } = delaVeckor(perVecka(synliga), nu);
  const veckaHtml = (v) => {
    const rel = veckoRelativ(v.start, nu);
    return `<section class="lxl-vecka" aria-label="${esc(v.rubrik)}">
      <h3 class="lxl-vecka-rubrik">${esc(v.rubrik)} <span class="hint">${rel ? `${esc(rel)} · ` : ""}${esc(veckoIntervall(v.start))}</span></h3>
      <div class="lxl-kortlista">${v.laxor.map((l) => kortHtml(l, nu)).join("")}</div>
    </section>`;
  };
  host.innerHTML = veckor.map(veckaHtml).join("") +
    (aldre.length ? `<details class="lxl-aldre"><summary><b>Äldre läxor</b> <span class="hint">(${aldre.reduce((s, v) => s + v.laxor.length, 0)})</span></summary>${aldre.map(veckaHtml).join("")}</details>` : "");

  const go = (q) => ctx.go(`${HASH}?${q}`);
  host.querySelectorAll(".lxl-kort[data-id]").forEach((kort) => {
    const id = kort.dataset.id;
    const laxa = laxor.find((l) => l.id === id);
    const knapp = (act) => kort.querySelector(`[data-act="${act}"]`);
    knapp("redigera").addEventListener("click", () => go(`vy=ny&id=${encodeURIComponent(id)}`));
    knapp("visa").addEventListener("click", () => ctx.go(`#/larare/laxor/visa?id=${encodeURIComponent(id)}`));
    knapp("kopia").addEventListener("click", () => go(`vy=ny&kopia=${encodeURIComponent(id)}`));
    knapp("arkiv").addEventListener("click", async (e) => {
      const b = e.currentTarget;
      b.disabled = true;
      try {
        const ny = laxa.arkiverad !== true;
        await sattArkiverad(id, ny);
        laxa.arkiverad = ny;
        msg.innerHTML = `<div class="msg ok">"${esc(laxa.titel)}" är ${ny ? "arkiverad – eleverna ser den inte längre" : "återställd"}.</div>`;
        omrita();
      } catch (err) {
        b.disabled = false;
        msg.innerHTML = `<div class="msg error">${esc(felText(err, "Läxan kunde inte arkiveras"))}</div>`;
      }
    });
    knapp("radera").addEventListener("click", () => {
      host.querySelector(".lxl-bekrafta")?.remove();
      const ruta = raderaRuta(laxa.titel, async () => {
        try {
          await raderaLaxa(laxa);
          laxor.splice(laxor.indexOf(laxa), 1);
          msg.innerHTML = `<div class="msg ok">"${esc(laxa.titel)}" är raderad.</div>`;
          omrita();
        } catch (err) {
          ruta.remove();
          msg.innerHTML = `<div class="msg error">${esc(felText(err, "Läxan kunde inte raderas"))}</div>`;
        }
      });
      kort.appendChild(ruta);
      ruta.querySelector('[data-act="ja"]').focus();
    });
  });
}

function kortHtml(l, nu) {
  const status = larareStatus(l, nu);
  const typer = (l.bilagor || []).map((b) => bilagetyp(b.typ)?.namn || b.typ);
  return `<article class="lxl-kort${status === "arkiverad" ? " lxl-kort-arkiv" : ""}" data-id="${esc(l.id)}">
    <div class="lxl-kort-topp">
      <h4 class="lxl-kort-titel">${esc(l.titel)}</h4>
      ${l.amne ? `<span class="lxl-amne">${esc(l.amne)}</span>` : ""}
    </div>
    <p class="lxl-kort-meta">
      <span class="lxl-till">${esc(tillText(l.klarTill))}</span>
      <span class="lxl-ikoner" role="img" aria-label="Bilagor: ${esc(typer.join(", "))}" title="${esc(typer.join(", "))}">${(l.bilagor || []).map((b) => esc(bilageIkon(b))).join(" ")}</span>
      ${status === "schemalagd" ? `<span class="lxl-status lxl-status-sen">${esc(synligText(l))}</span>` : ""}
      ${status === "arkiverad" ? `<span class="lxl-status">Arkiverad</span>` : ""}
      <span class="lxl-klara" data-laxa="${esc(l.id)}" hidden></span>
    </p>
    <div class="lxl-kort-knappar">
      <button type="button" class="btn small" data-act="redigera">${icon("pencil", 15)}<span>Redigera</span></button>
      <button type="button" class="btn small ghost" data-act="visa">${icon("eye", 15)}<span>Visa på tavlan</span></button>
      <button type="button" class="btn small ghost" data-act="kopia">${icon("copy", 15)}<span>Kopiera till annan klass</span></button>
      <button type="button" class="btn small ghost" data-act="arkiv">${icon("inbox", 15)}<span>${status === "arkiverad" ? "Återställ" : "Arkivera"}</span></button>
      <button type="button" class="btn small ghost danger" data-act="radera" aria-label="Radera ${esc(l.titel)}">${icon("trash", 15)}<span>Radera</span></button>
    </div>
  </article>`;
}

/** "Radera läxan?" som en ruta på sidan (ingen confirm()). */
export function raderaRuta(titel, radera) {
  const ruta = el(`<div class="msg warn lxl-bekrafta" role="alertdialog" aria-label="Radera läxan">
    <span>Radera <b>${esc(titel)}</b>? Filerna och elevernas bockar raderas också. Det går inte att ångra.</span>
    <span class="lxl-knappar">
      <button type="button" class="btn small danger" data-act="ja">${icon("trash", 15)}<span>Radera</span></button>
      <button type="button" class="btn small ghost" data-act="nej">Avbryt</button>
    </span>
  </div>`);
  const ja = ruta.querySelector('[data-act="ja"]');
  ruta.querySelector('[data-act="nej"]').addEventListener("click", () => ruta.remove());
  ja.addEventListener("click", async () => {
    ja.disabled = true;
    ja.lastElementChild.textContent = "Raderar…";
    await radera();
  });
  return ruta;
}
