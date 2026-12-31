// ============================================================================
// Pluggporten – lärarsidan: Admin → Klasser (teacher-admin.js)
// ----------------------------------------------------------------------------
// #805, ny design #997. #/larare/admin/klasser = listan med alla klasser. Namnet
// leder till klassens elever, och menyn ⋯ har Döp om och Ta bort. Båda sker i raden:
// ett fält, eller en fråga (aldrig prompt() eller confirm()). Skapa klass är en egen
// sida, ?vy=ny. De gamla adresserna ?verktyg=dopom|tabort visar listan med en rad om
// var valet finns.
//
// Skapa klass = samma formulär och kontoeditor som förut (teacher-classes-
// create.js); efteråt landar läraren på klassens Elever med lösenorden kvar
// (OVERLAMNING i teacher-classes-store.js). Lärarkonton och Säsong är egna rader i
// menyn, liksom Hitta rätt! (Spel och resor) och Mattematchen, som hade kort här förut.
//
// Läsningar: klasserna när sidan öppnas, elevkontona bara för Skapa klass (lediga
// användarnamn). Laddas med import() (#271). Bara admin når sidan (lazyPage i
// teacher-shared.js); reglerna spärrar på riktigt.
// ============================================================================

import * as data from "./data.js";
import { errText, isTeacher, renderGate, teacherNav } from "./teacher-shared.js";
import { OVERLAMNING, countLabel, klasserAndrade, readSavedClass, saveClass, sortClasses, studentCount } from "./teacher-classes-store.js";
import { klassHash } from "./teacher-mina-val.js";
import { bekrafta, h, knapp, rader, sparat, tomtLage } from "./larare-ui/index.js";
import { besked, enkelYta, felText, tillbaka } from "./larare-undervisning/vy.js";
import { listrad, plats } from "./larare-undervisning/rad.js";
import { huvud, oppnaSida } from "./larare-material/sida.js";
import { egetFormular, farLamna } from "./larare-material/vakt.js";

export const ADMIN_BASE = "#/larare/admin/klasser";
const HJALP = `Här skapar, döper om och tar du bort klasser. Det som gäller en klass – elever, mynt och Klasscentret – finns under
  Klassen: <a data-hash="#/larare/klassen/elever" href="#/larare/klassen/elever">Elever</a> och
  <a data-hash="#/larare/klassen/klasscentret" href="#/larare/klassen/klasscentret">Klasscentret</a>.`;
const VERKTYG = { dopom: "Välj ⋯ till höger om klassen och sedan Döp om.", tabort: "Välj ⋯ till höger om klassen och sedan Ta bort. Elevkontona finns kvar." };
const namnPa = (c) => c.name || c.id;

export async function pageLarareAdmin(ctx) {
  ctx.renderTopbar();
  if (!isTeacher()) return renderGate(ctx);
  const q = new URLSearchParams(location.hash.split("?")[1] || "");
  const ny = q.get("vy") === "ny";
  teacherNav(ctx, "klasser");
  const rot = await oppnaSida(ctx, { cls: "adm-sida", laddar: "Laddar klasser…" });
  if (!rot) return;
  try {
    await (ny ? visaSkapa(ctx, rot) : visaLista(ctx, rot, VERKTYG[q.get("verktyg")]));
  } catch (err) {
    if (rot.isConnected) rot.replaceChildren(enkelYta(huvud(ctx, { rubrik: ny ? "Skapa klass" : "Klasser" }), felText(`Kunde inte ladda klasser: ${errText(err)}`)));
  }
}

/** Skapa klass. "Välj klassen" = gå till klassens Elever, där lösenorden ligger kvar. */
async function visaSkapa(ctx, rot) {
  const [cls, students, m] = await Promise.all([data.getClasses(), data.getStudents(), import("./teacher-classes-create.js")]);
  if (!rot.isConnected) return;
  const host = h("div", { class: "teacher-dark uv-form uv-smal" });
  rot.replaceChildren(enkelYta(tillbaka("Klasser", ADMIN_BASE), huvud(ctx, { rubrik: "Skapa klass" }), host));
  m.renderCreateClass(ctx, {
    classes: cls,
    state: { students },
    creds: OVERLAMNING.creds,
    flashes: OVERLAMNING.flashes,
    addClass: (c) => {
      cls.push(c);
      klasserAndrade();
    },
    notify: () => {},
    select: (id) => (saveClass(id), ctx.go(klassHash(id, "elever"))),
  }, host);
}

async function visaLista(ctx, rot, tips) {
  const alla = await data.getClasses();
  if (!rot.isConnected) return;
  const kvitto = besked(), lista = h("div", { class: "uv-del" });

  function rita() {
    lista.replaceChildren(alla.length ? rader(...sortClasses(alla).map(klassrad))
      : tomtLage({ ikon: "school", rubrik: "Inga klasser än", text: "Skapa den första, gärna med elevkonton på en gång." }));
  }

  function klassrad(c) {
    const ruta = plats();
    const li = listrad({
      id: c.id, namn: namnPa(c), lage: countLabel(studentCount(c)), hash: klassHash(c.id, "elever"), plats: ruta, data: { "data-klass": c.id },
      val: [
        { text: "Döp om", ikon: "pencil", onClick: () => dopOm(c, li, ruta) },
        { text: "Ta bort", ikon: "trash", tabort: true, onClick: () => taBort(c, ruta) },
      ],
    });
    return li;
  }

  function dopOm(c, li, ruta) {
    if (ruta.querySelector("input")) return ruta.querySelector("input").focus();
    const input = h("input", { class: "lu-inmatning", value: c.name || "", placeholder: c.id, autocomplete: "off" });
    const fel = h("p", { class: "lu-fel", role: "alert" });
    const spara = knapp({ text: "Spara namnet", onClick: () => form.requestSubmit() });
    const stang = () => {
      ruta.replaceChildren();
      li.querySelector(".lu-meny button").focus();
    };
    const form = h("form", { class: "ma-radform", novalidate: true, on: {
      submit: async (e) => {
        e.preventDefault();
        const name = input.value.trim();
        if (!name) return void (fel.textContent = "Skriv ett namn.");
        if (name === c.name) return stang();
        spara.disabled = true;
        try {
          await data.upsertClass(c.id, { name });
          c.name = name;
          klasserAndrade();
          const nyRad = klassrad(c), ok = sparat();
          nyRad.querySelector(".uv-atgard").prepend(ok.el);
          li.replaceWith(nyRad);
          ok.visa();
          nyRad.querySelector(".lu-meny button").focus();
        } catch (err) {
          fel.textContent = `Kunde inte döpa om: ${errText(err)}`;
          spara.disabled = false;
        }
      },
      keydown: (e) => {
        if (e.key !== "Escape") return;
        e.preventDefault();
        stang();
      },
    } }, h("label", {}, h("span", { class: "uv-dold" }, `Nytt namn på ${namnPa(c)}`), input), spara, knapp({ text: "Avbryt", typ: "tyst", onClick: stang }), fel);
    egetFormular(form, { osparat: () => input.value.trim() !== (c.name || ""), text: "Spara namnet eller avbryt innan du går vidare.", knapp: spara, fel });
    ruta.replaceChildren(form);
    input.focus();
    input.select();
  }

  function taBort(c, ruta) {
    if (!farLamna(ruta)) return; // ett nytt namn i raden är inte sparat
    rot.querySelectorAll(".lu-bekrafta").forEach((e) => e.remove()); // bara en fråga åt gången (#805 F3)
    bekrafta(ruta, {
      text: `Ta bort klassen ${namnPa(c)}? Elevkontona finns kvar – bara grupperingen försvinner.`,
      knapp: "Ta bort klassen",
      onJa: async () => {
        await data.deleteClass(c.id);
        const li = ruta.closest("li"), nasta = li.nextElementSibling || li.previousElementSibling;
        alla.splice(alla.indexOf(c), 1);
        if (readSavedClass() === c.id) saveClass(null);
        else klasserAndrade();
        kvitto.visa(`Klassen "${namnPa(c)}" togs bort. Elevkontona finns kvar.`);
        if (!alla.length) return rita();
        li.remove();
        nasta.querySelector(".lu-meny button").focus();
      },
    }).scrollIntoView({ block: "nearest" });
  }

  rita();
  rot.replaceChildren(enkelYta(
    huvud(ctx, { rubrik: "Klasser", hjalp: HJALP, knappar: [knapp({ text: "Skapa klass", ikon: "plus", typ: "huvud", onClick: () => ctx.go(`${ADMIN_BASE}?vy=ny`) })] }),
    kvitto.el, tips && h("p", { class: "lu-svag" }, tips), lista));
}
