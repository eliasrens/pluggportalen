// ============================================================================
// Pluggporten – Lärarkonton: ett konto i detaljytan (teacher-accounts-manage.js, #677, #997)
// ----------------------------------------------------------------------------
// Spec §3.3. Varje del är ett eget anrop:
//   Namn och klasser   adminUpdateTeacher { displayName, classIds }
//   Byt lösenord       adminSetTeacherPassword
//   Roll               adminUpdateTeacher { role } (med fråga i sidan)
//   Stäng av/aktivera  adminSetTeacherActive (stäng av med fråga)
//   Radera             adminDeleteTeacher (skriv användarnamnet – materialet blir admins)
// På sitt EGET konto visas inte roll, stäng av eller radera (servern nekar också).
// Bara dynamiskt laddad, med teacher-accounts.js (#271).
// ============================================================================

import { errText } from "./teacher-shared.js";
import { bekrafta, fallbar, h, knapp, osparat } from "./larare-ui/index.js";
import { detaljknappar, plats } from "./larare-undervisning/rad.js";
import { egetFormular, farLamna } from "./larare-material/vakt.js";
import { ROLE_LABEL, classPicker, passwordField } from "./teacher-accounts-parts.js";

/**
 * @param {object} api  data-teacher-accounts.js
 * @param {object} acc  { uid, displayName, username, role, classIds, active }
 * @param {object[]} classes
 * @param {{ me:string, klasstext:string, klar:(text, uid, nytt, { losen }?)=>Promise<void>, kvitto?:HTMLElement }} opts
 *   klar(text, uid, nytt) visar beskedet och läser om kontona; den kastar aldrig, för ändringen är gjord. nytt är det
 *   som ändrades, null när kontot är raderat. losen = beskedet innehåller ett nytt lösenord. kvitto är beskedet, när det gäller det här kontot.
 * @returns detaljen till detaljyta()
 */
export function kontoDetalj(api, acc, classes, { me, klasstext, klar, kvitto }) {
  const self = acc.uid === me;
  const name = acc.displayName || acc.username;
  const form = h("div", { class: "teacher-dark uv-form ma-falt" }, namnDel(api, acc, classes, { klar, name }));
  return {
    rubrik: name,
    under: [ROLE_LABEL[acc.role] || acc.role, klasstext, acc.active === false && "avstängt", self && "ditt eget konto"].filter(Boolean).join(" · "),
    innehall: [
      kvitto,
      h("p", { class: "lu-brod" }, "Inloggning: ", h("code", {}, acc.username || "")),
      !self && kontoDel(api, acc, { klar, name }),
      form,
      h("div", {}, fallbar({ rubrik: "Byt lösenord", innehall: h("div", { class: "teacher-dark uv-form" }, losenDel(api, acc, klar)) })),
    ].filter(Boolean),
  };
}

function namnDel(api, acc, classes, { klar, name }) {
  const arskurs = acc.role === "arskurs";
  const namn = h("input", { id: "tah-namn", type: "text", maxlength: "60", value: acc.displayName || "", autocomplete: "off" });
  const picker = arskurs ? classPicker(classes, acc.classIds || [], { digitFrom: () => namn.value || acc.username }) : null;
  const lage = () => JSON.stringify([namn.value.trim(), picker?.selected()]);
  const fore = lage();
  const spara = osparat({
    onSpara: async () => {
      const displayName = namn.value.trim();
      if (!displayName) throw new Error("Skriv ett visningsnamn.");
      const nytt = { displayName, ...(picker ? { classIds: picker.selected() } : {}) };
      await api.updateTeacher({ uid: acc.uid, ...nytt });
      spara.andrat(false); // innan listan läses om, så att detaljerna får ritas om
      await klar(`${displayName} är sparat.${picker ? " Klasserna gäller direkt – läraren behöver inte logga ut." : ""}`, acc.uid, nytt);
    },
    onAngra: () => {
      namn.value = acc.displayName || "";
      const valda = new Set(acc.classIds || []);
      picker?.node.querySelectorAll('input[type="checkbox"]').forEach((k) => (k.checked = valda.has(k.value)));
      picker?.refresh();
    },
  });
  const koll = () => spara.andrat(lage() !== fore);
  if (picker) namn.addEventListener("input", picker.refresh);
  return h("form", { class: "ma-falt", novalidate: true, "aria-label": `Namn och klasser för ${name}`, on: {
    input: koll, change: koll,
    submit: (e) => {
      e.preventDefault();
      spara.el.querySelector(".lu-osparat:not([hidden]) .lu-knapp-huvud")?.click();
    },
  } }, h("div", { class: "field" }, h("label", { for: "tah-namn" }, "Visningsnamn"), namn), picker?.node, spara.el);
}

function losenDel(api, acc, klar) {
  const pw = passwordField("tah-pw", "Nytt lösenord");
  const fel = h("p", { class: "lu-fel", role: "alert" });
  const byt = h("button", { type: "submit", class: "btn" }, "Byt lösenord");
  let sparat = false;
  const form = h("form", { class: "ma-falt", novalidate: true, on: { submit: async (e) => {
    e.preventDefault();
    const password = pw.value();
    if (password.length < 6) return void (fel.textContent = "Lösenordet måste vara minst 6 tecken.");
    byt.disabled = true;
    try {
      await api.setTeacherPassword(acc.uid, password);
      sparat = true;
      koll();
      await klar(h("span", {}, "Nytt lösenord för ", h("b", {}, acc.username), ": ", h("b", {}, password), " – skriv upp det nu, det sparas inte."), acc.uid, {}, { losen: true });
    } catch (err) {
      fel.textContent = errText(err);
      byt.disabled = false;
    }
  } } }, pw.node, h("div", {}, byt), fel);
  const koll = egetFormular(form, { osparat: () => !sparat && pw.value() !== "", text: "Byt lösenord eller töm fältet innan du går vidare.", knapp: byt, fel });
  return form;
}

/** Roll, stäng av och radera. Frågorna står i sidan (aldrig confirm() eller prompt()). */
function kontoDel(api, acc, { klar, name }) {
  const svar = plats();
  const del = h("div", {});
  const till = acc.role === "arskurs" ? "admin" : "arskurs";
  const fraga = (opt, gor) => {
    if (!farLamna(del.closest(".lu-detalj"))) return; // namnet, klasserna eller lösenordet är inte sparat
    bekrafta(svar, { ...opt, onJa: gor }).scrollIntoView({ block: "nearest" });
  };
  const roll = () => fraga({
    text: till === "admin" ? `Göra ${name} till admin? Kontot får då full behörighet: lärarkonton, klasser, elevkonton, ekonomi och allt material.`
      : `Göra ${name} till årskurskonto? Kontot förlorar adminbehörigheten och får bara arbeta med de klasser du väljer (inga klasser just nu – välj dem efteråt).`,
    knapp: till === "admin" ? "Gör till admin" : "Gör till årskurskonto", tabort: false,
  }, async () => {
    await api.updateTeacher({ uid: acc.uid, role: till });
    await klar(`${name} är nu ${ROLE_LABEL[till].toLowerCase()}. Ändringen gäller när kontot loggar in nästa gång.`, acc.uid, { role: till, classIds: [] });
  });
  const av = () => fraga({ text: `Stänga av ${name}? Kontot kan inte logga in förrän du aktiverar det igen.`, knapp: "Stäng av kontot", tabort: false }, async () => {
    await api.setTeacherActive(acc.uid, false);
    await klar(`${name} är avstängt.`, acc.uid, { active: false });
  });
  const aktivera = async (e) => {
    if (!farLamna(del.closest(".lu-detalj"))) return;
    const k = e.currentTarget;
    k.disabled = true;
    try {
      await api.setTeacherActive(acc.uid, true);
      await klar(`${name} är aktiverat igen.`, acc.uid, { active: true });
    } catch (err) {
      k.disabled = false;
      svar.replaceChildren(h("p", { class: "lu-fel", role: "alert" }, errText(err)));
    }
  };
  const radera = () => {
    const skrivet = h("input", { class: "lu-inmatning", type: "text", autocomplete: "off", spellcheck: "false" });
    fraga({
      text: [`Radera ${name} för alltid? Inloggningen tas bort. Material som kontot skapat raderas inte – det blir admins.`,
        h("label", { class: "lu-falt" }, `Skriv användarnamnet (${acc.username}) för att bekräfta:`, skrivet)],
      knapp: "Radera kontot",
    }, async () => {
      if (skrivet.value.trim().toLowerCase() !== String(acc.username).toLowerCase()) throw new Error("Användarnamnet stämde inte – inget raderades.");
      await api.deleteTeacher(acc.uid);
      await klar(`${name} är raderat. Materialet finns kvar och ägs nu av admin.`, acc.uid, null);
    });
  };
  del.append(detaljknappar([
    acc.active === false ? knapp({ text: "Aktivera kontot", ikon: "check", onClick: aktivera }) : knapp({ text: "Stäng av kontot", ikon: "lock", onClick: av }),
    knapp({ text: till === "admin" ? "Gör till admin" : "Gör till årskurskonto", ikon: "shuffle", onClick: roll }),
  ], [{ text: "Radera kontot", ikon: "trash", tabort: true, onClick: radera }], name), svar);
  return del;
}
