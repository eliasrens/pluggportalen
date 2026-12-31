// ============================================================================
// Fråga klassen (#931, spec §5.2, ny design #996): listan över frågestunderna
// ----------------------------------------------------------------------------
// Det som pågår överst, sedan de förberedda. Stängda ligger hopfällda under Tidigare
// frågor (#/larare/fraga?oppen=tidigare öppnar dem), nyast först. Raden: titel, klass,
// inställningar och läget ("Öppen · 14 av 22 har svarat"). Klick på raden öppnar frågorna
// i detaljytan, ur det som redan är läst. Knapparna följer läget (knappar() i fkl-logik.js):
// Öppna, Redigera, Stäng, Öppna igen, Visa resultat och Projektor på raden, Kopiera (ny
// förberedd kopia, valfri klass) och Radera (bekräftas i sidan) i ⋯.
// Läsningar: en fråga per 30 klasser + svaren för varje ÖPPEN frågestund
// (räknaren "14 av 22"), en gång när listan läses in.
// ============================================================================

import { errText } from "../../teacher-shared.js";
import { avsnitt, bekrafta, detaljyta, fakta, fallbar, h, knapp, knapprad, rader, sidhuvud, tomtLage } from "../../larare-ui/index.js";
import { fokusNara, harFokus } from "../../larare-ui/grund.js";
import { besked, enkelYta, felText } from "../../larare-undervisning/vy.js";
import { detaljknappar, direktknapp, listrad, plats } from "../../larare-undervisning/rad.js";
import {
  hamtaSvar, kopieraFragestund, listaFragestunder, oppnaFragestund, raderaFragestund, stangFragestund,
} from "../fraga-data.js";
import { STATUS, VISNING, harSvarat } from "../fraga-modell.js";
import { fragetyp } from "../fragetyper.js";
import {
  HASH, MALLAR, NY_HASH, antalFragorText, grupperaPerKlass, knappar, projektorHash, redigeraHash, resultatHash, statusText, tillMs,
} from "./fkl-logik.js";
import { minaKlasser } from "./page-larare-fraga.js";

const datum = (ms) => (ms ? new Date(ms).toLocaleDateString("sv-SE", { day: "numeric", month: "short" }) : "");
const nyast = (a, b) => (tillMs(b.skapad) ?? Number.MAX_SAFE_INTEGER) - (tillMs(a.skapad) ?? Number.MAX_SAFE_INTEGER);

/**
 * Listan. `meddelande` (text) visas överst, t.ex. efter att en frågestund skapats i
 * formuläret. `tidigare` = Tidigare frågor är öppen från början.
 */
export async function renderLista(ctx, rot, { meddelande = "", tidigare = false } = {}) {
  const route = window.location.hash;
  let klasser, role, stunder = [];
  const svarat = new Map(); // id → antal elever som svarat (bara öppna)
  const las = async () => { stunder = klasser.length ? await listaFragestunder(klasser.map((c) => c.id)) : []; };
  try {
    ({ role, klasser } = await minaKlasser());
    await las();
  } catch (err) {
    rot.replaceChildren(enkelYta(sidhuvud({ rubrik: "Fråga klassen" }), felText(`Kunde inte läsa frågestunderna: ${errText(err)}`)));
    return;
  }
  if (window.location.hash !== route || !rot.isConnected) return;

  const kvitto = besked(), fel = h("div", {}), lista = h("div", {});
  if (meddelande) kvitto.visa(meddelande);
  const st = { tidigareOppen: tidigare || null };
  const vy = h("div", {}, kvitto.el,
    sidhuvud({ rubrik: "Fråga klassen", knappar: [knapp({ text: "Ny fråga", ikon: "plus", typ: "huvud", onClick: () => ctx.go(NY_HASH) })] }),
    h("div", { class: "fkl-snabbstart" }, h("span", { class: "lu-svag" }, "Börja från en mall:"),
      MALLAR.map((m) => knapp({ text: m.namn, onClick: () => ctx.go(`${NY_HASH}&mall=${m.key}`) }))),
    fel, lista);
  const yta = detaljyta({ lista: vy, sidnamn: "Fråga klassen", visa: (id) => {
    const fs = stunder.find((x) => x.id === id);
    return fs ? detalj(fs) : null;
  } });
  const klassFor = (fs) => klasser.find((c) => c.id === fs.classId);
  const klassnamn = (fs) => klassFor(fs)?.name || fs.classId;
  const lage = (fs) => statusText(fs, { svarat: svarat.get(fs.id), elever: (klassFor(fs)?.studentIds || []).length });

  // --- Vad knapparna gör ------------------------------------------------------------
  async function laddaOm(text) {
    fel.replaceChildren();
    if (text) kvitto.visa(text);
    try {
      await las();
    } catch (err) {
      fel.replaceChildren(felText(`Kunde inte läsa frågestunderna: ${errText(err)}`));
    }
    if (!rot.isConnected) return;
    rita();
    lasSvar();
  }
  let upptagen = false;
  /** Öppna eller stäng direkt. Går det fel står det överst, och listan läses om. */
  async function andra(gor, text, felrubrik) {
    if (upptagen) return;
    upptagen = true;
    try {
      await gor();
      await laddaOm(text);
    } catch (err) {
      console.warn(felrubrik, err);
      await laddaOm("");
      kvitto.visa("");
      fel.replaceChildren(felText(`${felrubrik}: ${errText(err)}`));
    }
    upptagen = false;
  }
  const oppna = (fs) => andra(() => oppnaFragestund(fs), `"${fs.titel}" är öppen. Eleverna i ${klassnamn(fs)} kan svara nu.`, "Frågan kunde inte öppnas");
  // Med "Visa resultatet för eleverna" skriver stangFragestund också resultatet (utan namn).
  const stang = (fs) => andra(() => stangFragestund(fs), `"${fs.titel}" är stängd.${fs.visaForElever === true ? " Eleverna kan se resultatet." : ""}`, "Frågan kunde inte stängas");
  /** Radera (§3): bekräftelse först; alla svar raderas också. */
  const radera = (fs, svar) => bekrafta(svar, {
    text: `Radera "${fs.titel}"? Alla svar raderas också. Det går inte att ångra.`, knapp: "Radera",
    onJa: async () => { await raderaFragestund(fs); await laddaOm(`"${fs.titel}" är raderad.`); },
  }).scrollIntoView({ block: "nearest" });
  /** Kopiera (§5.2): en ny förberedd kopia – samma klass eller en annan. */
  function kopiera(fs, svar) {
    const fore = document.activeElement;
    const klass = h("select", { "aria-label": `Kopiera ${fs.titel} till` }, klasser.map((c) => h("option", { value: c.id, selected: c.id === fs.classId }, c.name || c.id)));
    const felrad = h("p", { class: "lu-fel", role: "alert" });
    const stangRuta = () => { ruta.remove(); if (fore?.isConnected) fore.focus(); };
    const ja = knapp({ text: "Kopiera", onClick: async () => {
      if (ja.disabled) return;
      ja.disabled = true;
      felrad.textContent = "";
      try {
        await kopieraFragestund(fs, klass.value, role.uid);
        const till = klasser.find((c) => c.id === klass.value)?.name || klass.value;
        await laddaOm(`En kopia av "${fs.titel}" ligger nu som förberedd i ${till}.`);
      } catch (err) {
        ja.disabled = false;
        felrad.textContent = `Kopian kunde inte skapas: ${err?.fel ? Object.values(err.fel)[0] : errText(err)}`;
      }
    } });
    const ruta = h("div", { class: "fkl-kopiera teacher-dark uv-form", role: "group", "aria-label": "Kopiera frågan", on: { keydown: (e) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      stangRuta();
    } } }, h("label", {}, `Kopiera "${fs.titel}" till`, klass),
    h("p", { class: "lu-svag" }, "Kopian blir förberedd. Du öppnar den när du vill."), knapprad(ja, knapp({ text: "Avbryt", onClick: stangRuta })), felrad);
    svar.replaceChildren(ruta);
    klass.focus();
  }

  /** Knapparna i den ordning som knappar() ger dem: { direkt, mer }. */
  function valFor(fs, svar) {
    const till = (hash) => () => ctx.go(hash);
    const alla = {
      oppna: { text: "Öppna", onClick: () => oppna(fs) },
      oppnaIgen: { text: "Öppna igen", onClick: () => oppna(fs) },
      stang: { text: "Stäng frågan", onClick: () => stang(fs) },
      redigera: { text: "Redigera", ikon: "pencil", onClick: till(redigeraHash(fs.id)) },
      resultat: { text: "Visa resultat", ikon: "chart", onClick: till(resultatHash(fs.id)) },
      projektor: { text: "Projektor", ikon: "eye", onClick: till(projektorHash(fs.id)) },
      kopiera: { text: "Kopiera", ikon: "copy", onClick: () => kopiera(fs, svar) },
      radera: { text: "Radera", ikon: "trash", tabort: true, onClick: () => radera(fs, svar) },
    };
    const mer = ["kopiera", "radera"], k = knappar(fs);
    return { direkt: k.filter((a) => !mer.includes(a)).map((a) => alla[a]), mer: k.filter((a) => mer.includes(a)).map((a) => alla[a]) };
  }

  // --- Raden och detaljerna ------------------------------------------------------------
  function rad(fs) {
    const svar = plats(), { direkt, mer } = valFor(fs, svar);
    return listrad({
      id: fs.id, namn: fs.titel, plats: svar, val: mer, data: { "data-fs": fs.id },
      under: [klassnamn(fs), antalFragorText((fs.fragor || []).length), datum(tillMs(fs.oppnad) ?? tillMs(fs.skapad))].filter(Boolean).join(" · "),
      lage: fs.status === STATUS.OPPEN ? h("span", { class: "lu-pagar", "data-status": true }, lage(fs)) : "",
      direkt: direkt.map((k) => direktknapp(k.text, `${fs.titel}, ${klassnamn(fs)}`, k.onClick)),
    });
  }
  function detalj(fs) {
    const svar = plats(), { direkt, mer } = valFor(fs, svar), flera = (fs.fragor || []).length > 1;
    return {
      rubrik: fs.titel, under: `${klassnamn(fs)} · ${lage(fs)}`,
      innehall: [
        h("div", {}, detaljknappar(direkt.map((k) => knapp(k)), mer, fs.titel), svar),
        fakta([
          ["Svaren", fs.visning === VISNING.TYST ? "Tyst, bara du ser dem" : "Live på projektorn"],
          ["Namn", fs.anonym !== false ? "Anonymt" : "Med namn"],
          ["Eleverna", fs.visaForElever === true ? "Ser resultatet när du stänger" : "Ser inte resultatet"],
        ]),
        ...(fs.fragor || []).map((f, i) => h("section", { class: "fkl-detaljfraga" },
          h("p", { class: "lu-svag" }, `${flera ? `Fråga ${i + 1} · ` : ""}${fragetyp(f.typ)?.namn || f.typ}`),
          h("p", { class: "lu-brod" }, f.text),
          f.alternativ?.length > 0 && h("ul", {}, f.alternativ.map((a) => h("li", {}, [a.emoji, a.text].filter(Boolean).join(" ")))))),
      ],
    };
  }

  // --- Listan ----------------------------------------------------------------------------
  function rita() {
    const hade = vy.contains(document.activeElement);
    // Frågestunder i klasser som läraren inte har hoppas över.
    const alla = grupperaPerKlass(stunder, klasser).flatMap((g) => g.lista).sort(nyast);
    const med = (status) => alla.filter((fs) => fs.status === status);
    const oppna = med(STATUS.OPPEN), forberedda = med(STATUS.FORBEREDD), stangda = med(STATUS.STANGD);
    const del = (rubrik, info, l) => l.length > 0 && h("section", { class: "uv-del", "aria-label": rubrik }, avsnitt(rubrik, info), rader(...l.map(rad)));
    lista.replaceChildren(...[
      del("Pågår", "eleverna kan svara nu", oppna),
      del("Förberedda", "eleverna ser dem inte än", forberedda),
      stangda.length > 0 && h("div", { class: "uv-del" }, fallbar({
        rubrik: "Tidigare frågor", info: `${stangda.length} stängda`, niva: 2, innehall: rader(...stangda.map(rad)),
        oppen: st.tidigareOppen ?? !(oppna.length + forberedda.length), // finns inget nytt är det gamla framme (val 11)
        onVaxla: (ny) => {
          st.tidigareOppen = ny;
          history.replaceState(history.state, "", ny ? `${HASH}?oppen=tidigare` : HASH); // så att sökningen kan öppna dem igen (#998)
        },
      })),
      !alla.length && tomtLage({ ikon: "chat", rubrik: "Inga frågor än",
        text: klasser.length ? "Låt klassen rösta, önska eller tycka till. Tryck Ny fråga eller börja från en mall." : "Du har inga klasser än." }),
    ].filter(Boolean));
    yta.uppdatera();
    if (hade && !harFokus()) fokusNara([vy]);
  }
  /** "14 av 22 har svarat": svaren läses en gång för de öppna. */
  function lasSvar() {
    for (const fs of stunder.filter((x) => x.status === STATUS.OPPEN && klassFor(x))) {
      hamtaSvar(fs.id).then((svar) => {
        svarat.set(fs.id, svar.filter((s) => harSvarat(s.svar, fs.fragor)).length);
        const mal = lista.querySelector(`[data-fs="${CSS.escape(fs.id)}"] [data-status]`);
        if (mal) mal.textContent = lage(fs);
        if (yta.vald === fs.id) yta.uppdatera();
      }, (err) => console.warn("Fråga klassen: svaren", err));
    }
  }
  rita();
  rot.replaceChildren(yta.el);
  lasSvar();
}
