// ============================================================================
// Pluggporten – lärarsidan: Lärarkonton (teacher-accounts.js, #677, ny design #997)
// ----------------------------------------------------------------------------
// #/larare/konton – BARA för admin (spec docs/UTVECKLINGSUPPDRAG_LARARKONTON.md §3):
//   * listan med alla lärarkonton (namn, användarnamn, roll, klasser, avstängt).
//     En rad öppnar detaljytan (?konto=<uid>) → teacher-accounts-manage.js: namn,
//     klasser, lösenord, stäng av/aktivera, roll, radera
//   * "Nytt konto" är en egen sida, ?vy=ny: visningsnamn + användarnamn (förslag ur
//     namnet), roll, lösenord eller "Skapa ett lösenord åt mig", klasser med "Välj
//     klasser som börjar på 4" → Cloud Functionen adminCreateTeacher
// Registreras i TEACHER_TABS med admin: true (raden syns bara för admin) och
// laddas DYNAMISKT (#271). Servern spärrar oavsett (functions + firestore.rules).
// ============================================================================

import { el, errText, esc, isTeacher, renderGate, teacherNav } from "./teacher-shared.js";
import { getClasses } from "./data-classes.js";
import { detaljyta, h, knapp, rader, tomtLage } from "./larare-ui/index.js";
import { besked, enkelYta, felText, tillbaka } from "./larare-undervisning/vy.js";
import { listrad } from "./larare-undervisning/rad.js";
import { huvud, oppnaSida } from "./larare-material/sida.js";
import { egetFormular, farLamna, harOsparat } from "./larare-material/vakt.js";
import { ROLE_LABEL, classNames, classPicker, passwordField, suggestUsername } from "./teacher-accounts-parts.js";
import { kontoDetalj } from "./teacher-accounts-manage.js";
import { onAuthChange } from "./auth.js";

const HASH = "#/larare/konton";
const HJALP = `Admin kan allt. Ett <b>årskurskonto</b> delas av lärarna i en årskurs och arbetar bara med klasserna du ger det:
  statistik, material, vad klassen ser, fokusläge, elevlösenord och Live.`;
/** Varför listan inte gick att läsa. Tjänstens "Försök igen – inget ändrades" gäller en ändring och får inte stå här. */
const lasfel = (err) => (/försök igen|inget ändrades/i.test(errText(err)) ? "Kontotjänsten svarar inte." : errText(err));
/** Beskedet när listan inte gick att läsa. losen = ett nytt lösenord står på sidan: det finns bara där och försvinner när den laddas om. */
export const listfel = (err, { gjort = false, losen = false } = {}) => [
  losen && "Skriv upp lösenordet ovanför först. Det försvinner när du laddar om sidan.",
  gjort ? `Ändringen är gjord, men listan kunde inte läsas om: ${lasfel(err)} Ladda om sidan om något annat ser gammalt ut.`
    : `Kunde inte ladda lärarkontona: ${lasfel(err)} Ladda om sidan om en stund.`,
].filter(Boolean).join(" ");
let nyss = null; // inloggningen till kontot som just skapats, till listan
onAuthChange(() => (nyss = null)); // nästa lärare i samma flik (#999)

/** Route-handler (TEACHER_TABS). */
export async function pageLarareKonton(ctx) {
  ctx.renderTopbar();
  if (!isTeacher()) return renderGate(ctx);
  const q = new URLSearchParams(location.hash.split("?")[1] || "");
  const ny = q.get("vy") === "ny";
  teacherNav(ctx, "konton");
  const rot = await oppnaSida(ctx, { cls: "ta-page", laddar: "Laddar lärarkonton…" });
  if (!rot) return;
  // Inloggningen till ett nytt konto går inte att få fram igen, så den visas även när listan inte går att läsa.
  const fel = (text) => rot.replaceChildren(enkelYta(huvud(ctx, { rubrik: "Lärarkonton" }), nyss && h("div", { class: "uv-besked", role: "status" }, nyss), felText(text)));
  try {
    const api = await import("./data-teacher-accounts.js");
    // Färska claims: en nyss migrerad admin ska inte behöva logga ut och in.
    const claims = await api.refreshClaims().catch(() => ({}));
    if (!rot.isConnected) return;
    if (claims.admin !== true) return fel("Det här kan bara admin göra.");
    if (ny) return await visaNytt(ctx, rot, api);
    const me = (await import("./firebase-config.js")).auth.currentUser?.uid || "";
    await visaLista(ctx, rot, api, { me, oppen: q.get("konto") });
  } catch (err) {
    if (rot.isConnected) fel(listfel(err, { losen: !!nyss }));
  }
}

export async function visaLista(ctx, rot, api, { me, oppen }) {
  let konton = [], klasser = [];
  const las = () => Promise.all([api.listTeacherAccounts(), getClasses().catch(() => klasser)]);
  [konton, klasser] = await las();
  if (!rot.isConnected) return;
  const kvitto = besked(), lista = h("div", { class: "uv-del" }), kvittoplats = h("div", {}, kvitto.el);
  let kvittoFor = null; // kontot som beskedet gäller: då står det i detaljerna
  const hitta = (uid) => konton.find((a) => a.uid === uid);
  const klasstext = (a) => (a.role === "admin" ? "alla klasser" : classNames(a.classIds, klasser).join(", ") || "inga klasser");

  const rad = (a) => listrad({
    id: a.uid, namn: `${a.displayName || a.username}${a.uid === me ? " (du)" : ""}`, under: a.username,
    lage: [a.active === false && "Avstängt", ROLE_LABEL[a.role] || a.role, klasstext(a)].filter(Boolean).join(" · "),
  });

  /**
   * Servern har sagt ja: visa beskedet direkt där läraren står, med ändringen i listan. Sedan läses kontona om.
   * Går det inte sägs det för sig, för ändringen är gjord. `nytt` är det som har ändrats, null = kontot är raderat.
   * losen = beskedet innehåller ett nytt lösenord.
   */
  async function klar(text, uid, nytt, { losen = false } = {}) {
    konton = nytt ? konton.map((a) => (a.uid === uid ? { ...a, ...nytt } : a)) : konton.filter((a) => a.uid !== uid);
    kvittoFor = nytt ? uid : null;
    kvittoplats.append(kvitto.el);
    kvitto.visa(text);
    rita();
    kvitto.el.scrollIntoView({ block: "nearest" });
    const visas = JSON.stringify([konton, klasser]);
    try {
      [konton, klasser] = await las();
    } catch (err) {
      return kvitto.visa(text, [listfel(err, { gjort: true, losen })]);
    }
    // Har läraren hunnit skriva något eller fått en fråga ritas detaljerna inte om under händerna.
    if (rot.isConnected && JSON.stringify([konton, klasser]) !== visas && !harOsparat(yta.el) && !yta.el.querySelector(".lu-bekrafta")) rita();
  }

  const vy = h("div", {}, huvud(ctx, { rubrik: "Lärarkonton", hjalp: HJALP,
    knappar: [knapp({ text: "Nytt konto", ikon: "plus", typ: "huvud", onClick: () => ctx.go(`${HASH}?vy=ny`) })] }), kvittoplats, lista);
  const yta = detaljyta({
    lista: vy, sidnamn: "Lärarkonton",
    farLamna: () => farLamna(yta.el.querySelector(".lu-detalj")),
    visa: (uid) => {
      const a = hitta(uid);
      if (!a) return null;
      if (kvittoFor !== uid) kvittoplats.append(kvitto.el);
      return kontoDetalj(api, a, klasser, { me, klasstext: klasstext(a), klar, kvitto: kvittoFor === uid && kvitto.el });
    },
    onByt: (uid) => {
      if (!uid) kvittoplats.append(kvitto.el);
      history.replaceState(history.state, "", uid ? `${HASH}?konto=${encodeURIComponent(uid)}` : HASH);
    },
  });
  function rita() {
    lista.replaceChildren(konton.length ? rader(...konton.map(rad))
      : tomtLage({ ikon: "key", rubrik: "Inga lärarkonton än", text: "Kör migreringsskriptet (docs/ADMIN.md)." }));
    yta.uppdatera();
  }
  rita();
  rot.replaceChildren(yta.el);
  if (nyss) kvitto.visa(nyss);
  nyss = null;
  if (oppen) yta.oppna(oppen);
}

/** "Nytt konto" (§3.2). Skapar inloggning, claims och dokument via adminCreateTeacher. */
async function visaNytt(ctx, rot, api) {
  const klasser = await getClasses().catch(() => []);
  if (!rot.isConnected) return;
  const form = el(`<form class="ma-falt" novalidate>
    <div class="field"><label for="ta-namn">Visningsnamn</label>
      <input id="ta-namn" type="text" maxlength="60" placeholder="Årskurs 4" autocomplete="off" /></div>
    <div class="field"><label for="ta-user">Användarnamn <small>(för inloggningen)</small></label>
      <input id="ta-user" type="text" maxlength="40" placeholder="arskurs4" autocomplete="off" spellcheck="false" /></div>
    <fieldset><legend>Roll</legend><div class="ma-valrad">
      <label class="ma-val"><input type="radio" name="ta-roll" value="arskurs" checked /> <span>${ROLE_LABEL.arskurs} – bara valda klasser</span></label>
      <label class="ma-val"><input type="radio" name="ta-roll" value="admin" /> <span>${ROLE_LABEL.admin} – full behörighet</span></label>
    </div></fieldset>
    <div class="ta-losen-host"></div>
    <div class="ta-klass-host"></div>
    <div class="ta-fel" role="alert"></div>
    <div class="lu-knappar">
      <button type="submit" class="btn uv-huvud">Skapa konto</button>
      <button type="button" class="btn ghost" data-avbryt="1">Avbryt</button>
    </div>
  </form>`);
  const $ = (s) => form.querySelector(s);
  const namn = $("#ta-namn");
  const user = $("#ta-user");
  const pw = passwordField("ta-pw");
  $(".ta-losen-host").appendChild(pw.node);
  const picker = classPicker(klasser, [], { digitFrom: () => namn.value || user.value });
  $(".ta-klass-host").appendChild(picker.node);
  const role = () => form.querySelector('input[name="ta-roll"]:checked').value;
  const syncRole = () => ($(".ta-klass-host").hidden = role() === "admin");
  form.querySelectorAll('input[name="ta-roll"]').forEach((r) => r.addEventListener("change", syncRole));

  // Användarnamnet följer visningsnamnet tills läraren skriver ett eget.
  let egetNamn = false;
  user.addEventListener("input", () => (egetNamn = user.value !== ""));
  namn.addEventListener("input", () => {
    if (!egetNamn) user.value = suggestUsername(namn.value);
    picker.refresh();
  });

  let slapp = false; // skapat eller avbrutet: inget att varna för
  const koll = egetFormular(form, {
    osparat: () => !slapp && !!(namn.value.trim() || user.value.trim() || pw.value() || picker.selected().length),
    text: "Skapa kontot eller avbryt innan du går vidare.", knapp: $('[type="submit"]'),
  });
  const tillListan = () => {
    slapp = true;
    koll();
    ctx.go(HASH);
  };
  $("[data-avbryt]").addEventListener("click", tillListan);

  let saving = false;
  form.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    if (saving) return;
    const fel = $(".ta-fel");
    const data = {
      displayName: namn.value.trim(),
      username: user.value.trim().toLowerCase(),
      password: pw.value(),
      role: role(),
      classIds: role() === "arskurs" ? picker.selected() : [],
    };
    const problem = !data.displayName ? "Skriv ett visningsnamn."
      : !/^[a-z0-9._-]{3,40}$/.test(data.username) ? "Användarnamnet ska vara 3–40 tecken: a–z, 0–9, . _ -"
      : data.password.length < 6 ? "Lösenordet måste vara minst 6 tecken – eller tryck Skapa ett lösenord åt mig."
      : "";
    if (problem) {
      fel.innerHTML = `<div class="msg error">${esc(problem)}</div>`;
      return;
    }
    saving = true;
    fel.innerHTML = `<div class="msg">Skapar kontot…</div>`;
    try {
      await api.createTeacher(data);
      nyss = h("span", {}, `${data.displayName} är skapat. Inloggning: `, h("b", {}, data.username), " · lösenord ", h("b", {}, data.password), " – skriv upp det nu, det sparas inte.");
      if (rot.isConnected) tillListan();
    } catch (err) {
      saving = false;
      fel.innerHTML = `<div class="msg error">${esc(err.message)}</div>`;
    }
  });
  rot.replaceChildren(enkelYta(tillbaka("Lärarkonton", HASH), huvud(ctx, { rubrik: "Nytt konto" }),
    h("div", { class: "teacher-dark uv-form uv-smal" }, form)));
  namn.focus();
}
