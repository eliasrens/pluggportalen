// ============================================================================
// Pluggporten – lärarsidan: Klassen → Elever (teacher-elever-tabell.js)
// ----------------------------------------------------------------------------
// #805 (epic #802 §3.4), #995. Elevlistan på sidan Elever, EN rad per elev:
//   ☐ · Namn · Användarnamn · Lösenord (Visa) · Mynt (admin, Visa) · Matchdagen · ⋯
// Namnet öppnar elevens detaljer till höger (larare-klassen/elev-panel.js). Kryssrutan
// väljer elever för "Slå på/av för valda" (matchdagen/larare/md-anpassningar.js).
// Menyn ⋯: Byt lösenord (alla; admin även användarnamn) och för admin Ändra
// namn och avatar, Ge mynt, Ta ur klassen, Ta bort konto. Samma val finns i elevens
// detaljer (gorVal). Destruktiva val bekräftas i en ruta på sidan (aldrig confirm()).
// Överst knappar för hela klassen: Skriv ut inloggningskort, Ge hela klassen
// mynt (admin) – och ett sökfält för namn. Lägg till elev (admin) ligger i sidhuvudet.
//
// Läsningar: inga nya när fliken öppnas (eleverna kommer ur sidans store).
// Lösenord och mynt hämtas först när läraren klickar Visa, ett dokument för
// just den eleven (samma läsning som Redigera inloggning gjorde förut).
// Behörigheterna är oförändrade – reglerna och Cloud Functionen spärrar på
// riktigt; `admin` styr bara vad som visas. Laddas med import() (#271) från
// teacher-classes-sections.js via larare-klassen/elever.js.
// ============================================================================

import * as data from "./data.js";
import { el, errText, esc, icon } from "./teacher-shared.js";
import { avatarEmoji } from "./avatars.js";
import { coinIcon } from "./icons.js";
import { tomtLage } from "./larare-ui/index.js";
import { credentialsPanel } from "./teacher-login-cards.js";
import { byNamn } from "./teacher-class-accounts.js";
import { KLASSKNAPPAR, matcharSok, menyFor } from "./teacher-elever-val.js";
import { oppnaKlasspanel, oppnaRadpanel } from "./teacher-elever-atgarder.js";
import { farLamna } from "./larare-klassen/vakt.js";

/**
 * Rita elevtabellen för klassen `cls` i `host`.
 * @param {object} ctx
 * @param {{cls, state:{students:Array}, host:HTMLElement, admin?:boolean,
 *   onChange?:Function, creds?:{initial, save, clear}, laggTill?:HTMLElement, verktyg?:HTMLElement,
 *   ritad?:Function, sokt?:Function, andrad?:Function}} o
 *   creds = nyss skapade lösenord som ligger kvar över klassbyten (X-08).
 *   laggTill = sidans egen knapp Lägg till elev, verktyg = en rad till ovanför listan.
 *   ritad() när raderna har ritats om, sokt() när sökningen ändrat vilka som syns och
 *   andrad(elev) när en elevs namn, avatar, inloggning eller mynt har ändrats.
 * @returns {{lista:HTMLElement, elev:(id:string)=>object|undefined, gorVal:Function, val:Array, synka:Function}}
 *   synka() = klassens elever kan ha ändrats av en sparning från en sida som läraren har lämnat
 */
export function renderElevTabell(ctx, { cls, state, host, admin = false, onChange, creds, laggTill, verktyg, ritad, sokt, andrad }) {
  const students = state.students;
  const klassnamn = cls.name || cls.id;
  let sok = "";
  const credsHost = el(`<div class="mm-creds"></div>`);
  const besked = el(`<div class="et-besked" role="alert"></div>`); // fel som gäller tabellen (t.ex. Ta bort konto, #805 F4)
  const showCreds = (created) =>
    credsHost.replaceChildren(credentialsPanel(klassnamn, created, creds && (() => (creds.clear(), credsHost.replaceChildren()))));
  if (creds?.initial) showCreds(creds.initial);

  const wrap = el(`<div class="et">
    <div class="et-verktyg">
      <div class="et-knappar" role="group" aria-label="För hela klassen"></div>
      <label class="et-sok"><span class="sr-only">Sök elev</span>
        <input type="search" class="et-sok-falt lu-inmatning" placeholder="Sök elev…" autocomplete="off" /></label>
    </div>
    <div class="et-klasspanel" hidden></div>
    <div class="et-lista"></div>
  </div>`);
  if (verktyg) wrap.querySelector(".et-verktyg").after(verktyg);
  const knappar = wrap.querySelector(".et-knappar");
  const klasspanel = wrap.querySelector(".et-klasspanel");
  const lista = wrap.querySelector(".et-lista");

  const medlemmar = () => {
    const ids = new Set(cls.studentIds || []);
    return students.filter((s) => ids.has(s.id)).sort(byNamn);
  };
  const andrat = () => {
    if (onChange) onChange();
    draw();
  };

  // --- Knapparna för hela klassen ------------------------------------------
  const KNAPPIKON = { "skriv-ut": icon("printer", 16), mynt: coinIcon("1em"), "lagg-till": icon("plus", 16) };
  function ritaKnappar() {
    const n = medlemmar().length;
    // Utskrift och mynt kräver elever i klassen; admin-knapparna finns inte alls för årskurslärare.
    knappar.innerHTML = KLASSKNAPPAR.filter((k) => (admin || !k.admin) && (k.key === "lagg-till" ? !laggTill : n))
      .map((k) => k.key === "skriv-ut"
        ? `<button type="button" class="lu-knapp et-skriv-ut">${KNAPPIKON[k.key]}<span class="lu-knapp-text">${esc(k.label)}</span></button>`
        : `<button type="button" class="lu-knapp" data-klass="${k.key}" aria-expanded="false">${KNAPPIKON[k.key]}<span class="lu-knapp-text">${esc(k.label)}</span></button>`)
      .join("");
  }
  knappar.addEventListener("click", klassval);
  laggTill?.addEventListener("click", klassval);
  function klassval(e) {
    if (e.target.closest(".et-skriv-ut")) {
      import("./teacher-login-print.js").then((m) => m.openPrintPicker(klassnamn, medlemmar()));
      return;
    }
    const b = e.target.closest("[data-klass]");
    if (!b || !admin) return;
    const typ = b.dataset.klass;
    const redanOppen = klasspanel.dataset.typ === typ && !klasspanel.hidden;
    if (!farLamna(wrap)) return; // nya konton, ett belopp eller ett namn är inte sparat
    stangKlasspanel();
    lista.querySelectorAll(".et-elev").forEach(stangPanel); // ett formulär i taget: raderna ritas om när elever läggs till
    if (redanOppen) return;
    b.setAttribute("aria-expanded", "true");
    klasspanel.dataset.typ = typ;
    klasspanel.hidden = false;
    oppnaKlasspanel(klasspanel, typ, {
      cls, students, medlemmar,
      stang: () => {
        stangKlasspanel();
        (typ === "lagg-till" && laggTill || knappar.querySelector(`[data-klass="${typ}"]`))?.focus(); // knapparna kan ha ritats om
      },
      // Ge hela klassen mynt: nya saldon syns i Mynt-kolumnen.
      saldo: (id, nytt) => nyttSaldo(id, nytt),
      skapade: (created, fel) => {
        if (creds) creds.save(created);
        showCreds(created);
        andrat();
        if (fel) visaKlassfel(fel);
        else credsHost.querySelector(".cred-warn").focus(); // formuläret är borta: läs vad som blev gjort
      },
      tillagda: andrat,
    });
    klasspanel.scrollIntoView({ block: "nearest" });
  }
  function stangKlasspanel() {
    klasspanel.hidden = true;
    klasspanel.replaceChildren();
    delete klasspanel.dataset.typ;
    [...knappar.querySelectorAll("[data-klass]"), laggTill].forEach((b) => b?.setAttribute("aria-expanded", "false"));
  }
  function visaKlassfel(html) {
    besked.replaceChildren(el(`<p class="lu-fel" tabindex="-1">${html}</p>`));
    besked.firstElementChild.focus();
  }

  // --- Sök ------------------------------------------------------------------
  const sokFalt = wrap.querySelector(".et-sok-falt");
  sokFalt.addEventListener("input", () => {
    sok = sokFalt.value;
    filtrera();
  });
  function filtrera() {
    let synliga = 0;
    lista.querySelectorAll(".et-elev").forEach((rad) => {
      const s = students.find((x) => x.id === rad.dataset.id);
      const syns = !!s && matcharSok(s, sok);
      rad.hidden = !syns;
      if (syns) synliga++;
    });
    const tom = lista.querySelector(".et-ingen");
    if (tom) tom.hidden = synliga > 0 || !lista.querySelector(".et-elev");
    sokt?.();
  }

  // --- Tabellen -------------------------------------------------------------
  /** Rita listan. Rader som finns står kvar, med det som är skrivet, ikryssat och visat i dem. */
  function draw() {
    stangMeny();
    ritaKnappar();
    const rader = medlemmar();
    if (!rader.length) {
      lista.replaceChildren(tomtLage({ ikon: "grad", rubrik: "Inga elever i klassen än", text: admin ? "Lägg till dem med Lägg till elev." : "Elevkonton skapas av admin." }));
      return void ritad?.();
    }
    const finns = lista.querySelector(".et-tabell");
    if (finns) {
      uppdateraRader(finns, rader);
      ritad?.();
      return filtrera();
    }
    const tabell = el(`<div class="et-tabell${admin ? " et-admin" : ""}" role="table" aria-label="Elever i ${esc(klassnamn)}">
      <div class="et-rad et-huvud" role="row">
        <span role="columnheader"><span class="sr-only">Välj</span></span><span role="columnheader">Namn</span><span role="columnheader">Användarnamn</span>
        <span role="columnheader">Lösenord</span>${admin ? `<span role="columnheader">Mynt</span>` : ""}
        <span role="columnheader">Matchdagen</span><span role="columnheader"><span class="sr-only">Fler val</span></span>
      </div>
    </div>`);
    rader.forEach((s) => tabell.append(elevRad(s)));
    lista.replaceChildren(tabell, el(`<p class="lu-svag et-ingen" hidden>Ingen elev matchar sökningen.</p>`));
    ritad?.();
    filtrera();
  }

  function uppdateraRader(tabell, elever) {
    const fokus = document.activeElement;
    const ids = new Set(elever.map((s) => s.id));
    tabell.querySelectorAll(".et-elev").forEach((r) => ids.has(r.dataset.id) || r.remove());
    let fore = tabell.firstElementChild; // rubrikraden
    for (const s of elever) {
      const rad = radFor(s.id) || elevRad(s);
      if (fore.nextElementSibling !== rad) fore.after(rad);
      fore = rad;
    }
    if (fokus !== document.activeElement && tabell.contains(fokus)) fokus.focus({ preventScroll: true }); // raden bytte plats
  }
  const visadeRader = () => [...lista.querySelectorAll(".et-elev")].map((r) => r.dataset.id).join();
  const synka = () => { if (visadeRader() !== medlemmar().map((s) => s.id).join()) draw(); };

  /** Elevens namn, avatar och användarnamn på raden. */
  function namnge(rad, s) {
    const namn = s.namn || s.username || s.id;
    rad.querySelector(".et-namn-txt").textContent = namn;
    rad.querySelector(".et-ava").textContent = avatarEmoji(s.avatarId);
    rad.querySelector(".et-anv-txt").textContent = s.username || "–";
    rad.querySelector(".et-panel").setAttribute("aria-label", namn);
    rad.querySelector("[data-valj]").setAttribute("aria-label", `Välj ${namn}`);
    rad.querySelectorAll(".et-meny-knapp, .et-meny").forEach((e) => e.setAttribute("aria-label", `Fler val för ${namn}`));
    for (const [cell, vad] of [[".et-los", "lösenord"], [".et-mynt", "mynt"]]) rad.querySelector(`${cell} .et-visa`)?.setAttribute("aria-label", `Visa ${vad} för ${namn}`);
  }
  function elevRad(s) {
    const namn = s.namn || s.username || s.id;
    const val = menyFor(admin);
    const rad = el(`<div class="et-elev" data-id="${esc(s.id)}" role="presentation" data-lu-rad>
      <div class="et-rad" role="row">
        <span class="et-kryss" role="cell"><input type="checkbox" class="lu-kryss" data-valj="${esc(s.id)}" aria-label="Välj ${esc(namn)}" /></span>
        <span class="et-namn" role="cell"><button type="button" class="lu-radknapp" data-lu-valj="${esc(s.id)}"><span class="et-ava" aria-hidden="true">${avatarEmoji(s.avatarId)}</span><span class="et-namn-txt lu-radnamn"></span></button></span>
        <span class="et-anv" role="cell"><span class="et-lbl">Användarnamn: </span><span class="et-anv-txt"></span></span>
        <span class="et-los" role="cell"><span class="et-lbl">Lösenord: </span><span class="et-varde"></span></span>
        ${admin ? `<span class="et-mynt" role="cell"><span class="et-lbl">Mynt: </span><span class="et-varde"></span></span>` : ""}
        <span class="et-md" role="cell"><span class="et-lbl">Matchdagen: </span><span data-md-status="${esc(s.id)}"></span></span>
        <span class="et-mer" role="cell">
          <button type="button" class="lu-ikonknapp et-meny-knapp" aria-haspopup="menu" aria-expanded="false"
            aria-label="Fler val för ${esc(namn)}" title="Fler val">⋯</button>
          <div class="et-meny lu-menylista" role="menu" aria-label="Fler val för ${esc(namn)}" hidden>${val.map((v) =>
            `<button type="button" role="menuitem" class="et-menyval lu-menyval${v.farlig ? " lu-menyval-tabort" : ""}" data-val="${v.key}" tabindex="-1">${icon(v.icon, 16)}<span>${esc(admin && v.adminLabel ? v.adminLabel : v.label)}</span></button>`).join("")}</div>
        </span>
      </div>
      <div class="et-panel" role="region" aria-label="${esc(namn)}" hidden></div>
    </div>`);
    namnge(rad, s);
    visaKnapp(rad.querySelector(".et-los .et-varde"), "lösenord", namn, () => hamtaLosen(s));
    if (admin) visaKnapp(rad.querySelector(".et-mynt .et-varde"), "mynt", namn, () => hamtaMynt(s));

    // Okänt lösenord (gamla konton): "Sätt nytt" öppnar samma dialog som ⋯ → Byt lösenord.
    rad.querySelector(".et-los").addEventListener("click", (e) => {
      if (e.target.closest(".et-satt-nytt")) bytLosen(s);
    });
    rad.querySelector(".et-meny-knapp").addEventListener("click", (e) => {
      e.stopPropagation();
      const oppen = e.currentTarget.getAttribute("aria-expanded") === "true";
      stangMeny();
      if (!oppen) oppnaMeny(rad);
    });
    rad.querySelector(".et-meny").addEventListener("click", (e) => {
      const b = e.target.closest("[data-val]");
      if (!b) return;
      stangMeny(true);
      gorVal(s, b.dataset.val, rad.querySelector(".et-panel"), () => { stangPanel(rad); rad.querySelector(".et-meny-knapp").focus(); });
    });
    return rad;
  }
  const radFor = (id) => lista.querySelector(`.et-elev[data-id="${CSS.escape(id)}"]`);

  function stangPanel(rad) {
    const p = rad.querySelector(".et-panel");
    p.hidden = true;
    p.replaceChildren();
  }
  /** Ett val i menyn ⋯, på raden eller i elevens detaljer. Formuläret öppnas i `plats`. */
  function gorVal(s, val, plats, stang) {
    if (val === "losen") return bytLosen(s);
    if (!farLamna(wrap) || !farLamna(plats)) return;
    if (wrap.contains(plats)) stangKlasspanel();
    lista.querySelectorAll(".et-elev").forEach((r) => r.contains(plats) || stangPanel(r));
    oppnaRadpanel(plats, val, {
      cls, s, students, klasser: state.classes, stang,
      namnAndrat: () => {
        if (radFor(s.id)) namnge(radFor(s.id), s);
        andrad?.(s);
      },
      saldo: (nytt) => nyttSaldo(s.id, nytt),
      borta: andrat,
      fel: visaKlassfel,
    });
  }
  function nyttSaldo(id, nytt) {
    visaVarde(radFor(id)?.querySelector(".et-mynt .et-varde"), `${nytt} ${coinIcon("1em")}`);
    andrad?.(students.find((s) => s.id === id), { mynt: nytt });
  }

  /** Byt lösenord (och för admin användarnamn) – samma dialog som förut (teacher-login-edit.js). */
  function bytLosen(s) {
    import("./teacher-login-edit.js").then((m) =>
      m.openLoginEditor(s, {
        passwordOnly: !admin,
        onSaved: () => {
          const rad = radFor(s.id);
          if (rad) {
            namnge(rad, s);
            visaKnapp(rad.querySelector(".et-los .et-varde"), "lösenord", s.namn || s.username || s.id, () => hamtaLosen(s));
          }
          andrad?.(s);
        },
      })
    );
  }

  // --- ⋯-menyn: en öppen i taget; klick utanför, Esc eller Tab stänger ------
  let menyRad = null;
  function oppnaMeny(rad) {
    const knapp = rad.querySelector(".et-meny-knapp");
    const meny = rad.querySelector(".et-meny");
    knapp.setAttribute("aria-expanded", "true");
    meny.hidden = false;
    // Får menyn inte plats under knappen öppnas den uppåt.
    meny.classList.remove("lu-upp");
    const nere = Math.min(innerHeight, rad.closest(".lu-lista")?.getBoundingClientRect().bottom ?? innerHeight);
    meny.classList.toggle("lu-upp", meny.getBoundingClientRect().bottom > nere);
    menyRad = rad;
    meny.querySelector("[data-val]")?.focus();
  }
  function stangMeny(fokusTillbaka = false) {
    if (!menyRad) return;
    const knapp = menyRad.querySelector(".et-meny-knapp");
    knapp.setAttribute("aria-expanded", "false");
    menyRad.querySelector(".et-meny").hidden = true;
    menyRad = null;
    if (fokusTillbaka) knapp.focus();
  }
  const utanfor = (e) => {
    if (!wrap.isConnected) return document.removeEventListener("click", utanfor), document.removeEventListener("keydown", tangent);
    if (menyRad && !menyRad.querySelector(".et-mer").contains(e.target)) stangMeny();
  };
  const tangent = (e) => {
    if (!wrap.isConnected) return document.removeEventListener("click", utanfor), document.removeEventListener("keydown", tangent);
    if (!menyRad) return;
    const items = [...menyRad.querySelectorAll(".et-menyval")];
    const i = items.indexOf(document.activeElement);
    if (e.key === "Escape") return e.preventDefault(), stangMeny(true);
    if (e.key === "Tab") return stangMeny();
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key) || i < 0) return;
    e.preventDefault();
    const j = e.key === "Home" ? 0 : e.key === "End" ? items.length - 1 : (i + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
    items[j].focus();
  };
  document.addEventListener("click", utanfor);
  document.addEventListener("keydown", tangent);

  host.replaceChildren(credsHost, besked, wrap);
  draw();
  return { lista, gorVal, synka, val: menyFor(admin), elev: (id) => medlemmar().find((s) => s.id === id) };
}

// --- Visa lösenord / mynt: en läsning för EN elev, först vid klick ----------

/** "Visa" i en cell: hamta() läser först när man klickar. */
export function visaKnapp(cell, vad, namn, hamta) {
  cell.innerHTML = `<button type="button" class="lu-knapp et-visa" aria-label="Visa ${vad} för ${esc(namn)}">${icon("eye", 14)}<span class="lu-knapp-text">Visa</span></button>`;
  cell.querySelector("button").addEventListener("click", async (e) => {
    e.currentTarget.disabled = true;
    cell.innerHTML = `<span class="lu-svag">Hämtar…</span>`;
    try {
      cell.innerHTML = await hamta();
    } catch (err) {
      cell.innerHTML = `<span class="lu-fel" title="${esc(errText(err))}">Kunde inte hämta</span>`;
    }
  });
}

export function visaVarde(cell, html) {
  if (cell) cell.innerHTML = `<span class="et-visat">${html}</span>`;
}

export async function hamtaLosen(s) {
  const m = await import("./data-student-login.js");
  const pw = (await m.getStudentCredentials([s.id])).get(s.id)?.password;
  return pw
    ? `<code class="et-visat et-kod">${esc(pw)}</code>`
    : `<span class="et-okant">okänt</span> <button type="button" class="lu-knapp et-satt-nytt">${icon("key", 14)}<span class="lu-knapp-text">Sätt nytt</span></button>`;
}

export async function hamtaMynt(s) {
  data.invalidateStudentData(s.id); // färskt saldo, inte en gammal cachad läsning
  return `<span class="et-visat">${await data.getCoins(s.id)} ${coinIcon("1em")}</span>`;
}
