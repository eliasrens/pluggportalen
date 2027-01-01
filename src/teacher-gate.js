// ============================================================================
// Pluggporten – lärarsidan: lärarspärren (teacher-gate.js)
// ----------------------------------------------------------------------------
// Inloggningsvyn för lärare. Efter inloggning landar man på Hem (#803) – eller på
// den lärarsida man försökte öppna. Laddas med import() via renderGate i
// teacher-shared.js (som alla lärarsidor själva laddas lat, #271).
// ============================================================================

import { signInTeacher, takeSessionLostNotice } from "./auth.js";
import { laddaOm, masteLaddaOm, varTappad } from "./larare-ram/omstart.js";
import { glomMal } from "./ui-grund.js";
import { laddaLarareUi } from "./larare-ui/grund.js";
import { lasTema } from "./larare-ui/tema.js";
import { el, esc, icon, lamnad, teacherNav } from "./teacher-shared.js";

/** En sida som bara admin får öppna. */
export async function renderAdminOnly(ctx, text) {
  await laddaLarareUi();
  if (lamnad(ctx)) return;
  const page = el(`<div class="teacher-page teacher-dark larare-ui bara-admin" data-tema="${lasTema()}"><div class="panel"><div class="msg warn">${text}</div></div></div>`);
  page.prepend(teacherNav(ctx, ""));
  ctx.app.replaceChildren(page);
}

export async function renderGate(ctx) {
  const har = location.hash;
  await laddaLarareUi();
  if (masteLaddaOm() && await laddaOm()) return; // en annan lärare har varit inloggad i fliken (#999)
  if (lamnad(ctx) || location.hash !== har) return; // läraren hann vidare
  // Alltid mörk, även när läraren har valt ljust: säsongens bakgrund runt rutan är ritad för det.
  const view = el(`<div class="teacher-page teacher-dark larare-ui gate-sida">
    <a class="back-link" id="back">← Tillbaka</a>
    <div class="panel gate-panel center">
      <span class="gate-icon" aria-hidden="true">${icon("lock", 30)}</span>
      <h1 class="center">Lärarläge</h1>
      <p class="hint center">Logga in med ditt lärarkonto (användarnamn + lösenord) för att komma vidare.</p>
      <div id="msg"></div>
      <form id="form">
        <div class="field">
          <label for="username">Användarnamn</label>
          <input id="username" type="text" autocomplete="username" autocapitalize="none" placeholder="Användarnamn" />
        </div>
        <div class="field">
          <label for="p">Lösenord</label>
          <input id="p" type="password" autocomplete="current-password" placeholder="Lösenord" />
        </div>
        <button class="btn stor gron" type="submit" id="submit">Logga in</button>
      </form>
    </div>
  </div>`);

  const msg = view.querySelector("#msg");
  if ([takeSessionLostNotice(), varTappad()].includes(true)) msg.innerHTML = `<div class="msg error">Du har loggats ut. Logga in igen.</div>`;
  view.querySelector("#back").addEventListener("click", () => ctx.go("#/"));
  view.querySelector("#form").addEventListener("submit", async (e) => {
    e.preventDefault();
    msg.innerHTML = "";
    const btn = view.querySelector("#submit");
    btn.disabled = true;
    const old = btn.textContent;
    btn.textContent = "Loggar in…";
    try {
      if (masteLaddaOm()) {
        const om = await laddaOm();
        msg.innerHTML = `<div class="msg ${om ? "warn" : "error"}">${om ? "Sidan laddas om. Logga in igen." : "Nätverksfel. Kontrollera din uppkoppling och försök igen."}</div>`;
        return;
      }
      const res = await signInTeacher(
        view.querySelector("#username").value,
        view.querySelector("#p").value
      );
      if (res.ok) {
        glomMal(); // en elevs läxlänk från porten ska inte ligga kvar (#982)
        // Spärren visas ofta REDAN på målet (#/larare → redirect → gate); en
        // bar go() till samma hash ger ingen hashchange → tvinga om-routning.
        const h = window.location.hash;
        const target = h.startsWith("#/larare/") ? h : "#/larare/hem";
        if (window.location.hash === target) {
          window.dispatchEvent(new HashChangeEvent("hashchange"));
        } else {
          ctx.go(target);
        }
      } else {
        msg.innerHTML = `<div class="msg error">${esc(res.error)}</div>`;
      }
    } catch (err) {
      msg.innerHTML = `<div class="msg error">Något gick fel: ${esc(err.message)}</div>`;
    } finally {
      btn.disabled = false;
      btn.textContent = old;
    }
  });
  ctx.app.replaceChildren(view);
  // Säsongstemat (#691): dekor runt panelen, panelen själv oförändrad.
  import("./season-world.js").then((m) => view.isConnected && m.mountGateSasong(view)).catch(() => {});
}
