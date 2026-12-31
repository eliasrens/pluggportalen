// ============================================================================
// Pluggporten – lärarsidan: veckoschemat på Schema och fokus (#901, #995)
// ----------------------------------------------------------------------------
// docs/VECKOSCHEMA.md, Del C. Överst reglaget "Aktivera veckoschemat" (alltid synligt,
// ett klick), under det raden om läget just nu, veckan (fem kolumner, en lista per dag
// på smal skärm) och "Lägg till lektion" (ämne, från, till och flera dagar på en gång).
// En lektion öppnas i detaljytan: ändra eller ta bort. EN skrivning per ändring
// (data-class-schema.js), i tur och ordning; går det fel är inget ändrat.
// Vilket ämne spelen hör till fylls i automatiskt; bara när gissningen misslyckas syns
// en rad "Vi vet inte vilket ämne … hör till – välj". Annars är listan hopfälld.
// Krockar nekas här (reglerna prövar inte överlapp). Den rena logiken bor i
// klass-schema.js (B) och klass-schema-larare.js.
//
// Laddas med import() från larare-klassen/schema.js – aldrig i bootgrafen (#271).
// ============================================================================

import { activeLock } from "./class-lock.js";
import { modulesHiddenForStudent, normalizeElevModuler } from "./gamemode-visibility.js";
import {
  KOPPLINGAR,
  MATCHDAGEN_TABELLER,
  SCHEMA_DAGAR,
  amnetsInnehall,
  effektivKoppling,
  normalizeSchema,
  okandaKopplingar,
  tidTillMinuter,
} from "./klass-schema.js";
import { amnesNamn, laggTillLektioner, lageRad, taBortLektion, tidEfter, veckan, visaTid } from "./klass-schema-larare.js";
import { serverNow, syncServerClock } from "./data-class-lock.js";
import { setClassSchema } from "./data-class-schema.js";
import { errText } from "./teacher-shared.js";
import { avsnitt, h, knapp, reglagerad, sparat } from "./larare-ui/index.js";
import { direktval } from "./larare-klassen/direktval.js";
import { fallMedAdress } from "./larare-klassen/sida.js";
import { iTur } from "./larare-klassen/tur.js";

const KORT_DAG = { 1: "Mån", 2: "Tis", 3: "Ons", 4: "Tor", 5: "Fre" };
const LANG_DAG = { 1: "Måndag", 2: "Tisdag", 3: "Onsdag", 4: "Torsdag", 5: "Fredag" };
/** "Läsresan, Bråkresan och Mattematchen" med namnen i fetstil. */
const uppraknat = (namn) => namn.flatMap((n, i) => [i > 0 && (i === namn.length - 1 ? " och " : ", "), h("b", {}, n)]);

/** Det som ska ha ett ämne (Schack aldrig). */
const VALBARA = KOPPLINGAR.filter((k) => k.amnesTips !== null);

/**
 * Veckoschemat för klassen: { el, panel(id), ritaLage, folj, stada }. panel(id) ger detaljytans
 * innehåll för en lektion eller "ny", och folj() öppnar det adressen pekar ut.
 * stang() stänger detaljytan, onChange() anropas efter varje sparning (klassvalet i menyn).
 */
export async function klassensVeckoschema(vy, library, { stang, onChange } = {}) {
  const { cls } = vy;
  await syncServerClock().catch(() => 0);
  const subjects = library.map(({ areas, ...s }) => s);
  const finnsAmne = new Set(subjects.map((s) => s.id));
  const amnenMedOmraden = library.filter((s) => (s.areas || []).length).map((s) => s.id);
  // Det klassens elever annars ser (dolda + opt-in som inte är påslagna) – klassen som en elev.
  const dolda = new Set(modulesHiddenForStudent([{ ...cls, studentIds: ["_"] }], "_"));
  const matchdagenFinns = !dolda.has("matchdagen") || Object.keys(normalizeElevModuler(cls.elevModuler)).length > 0;
  const relevant = (k) => (k.id === MATCHDAGEN_TABELLER ? matchdagenFinns : !dolda.has(k.id));

  let s = normalizeSchema(cls.schema) || { pa: false, lektioner: [], koppling: {} };
  const senast = { amne: subjects[0]?.id || "", start: "08:00", slut: "09:00" };

  // --- Sparandet: en skrivning per ändring, på det som senast sparades ------------
  const rubrik = avsnitt("Veckoschema");
  function spara(andra, vid = rubrik) {
    return iTur(cls, async () => {
      s = await setClassSchema(cls.id, andra(normalizeSchema(cls.schema) || s));
      cls.schema = s;
      onChange?.();
      rita();
    }, { vad: "Veckoschemat", vid });
  }

  /** Lektionens ämne har inget i klassen → eleverna ser allt (B.4). */
  const filtrerarInget = (amne) => {
    const inn = amnetsInnehall({ ...cls, schema: s }, amne, { amnenMedOmraden, subjects, dolda: [...dolda] });
    return !inn.omraden && !inn.moduler.length;
  };

  const lage = h("p", { class: "kl-vecka-lage lu-svag" }), vecka = h("div", { class: "kl-vecka" }), okanda = h("p", { class: "lu-brod kl-okanda" });
  const kvitto = sparat();
  const reglage = reglagerad({ namn: "Aktivera veckoschemat", hjalp: "Under lektionstid ser eleverna bara lektionens ämne.", pa: s.pa, spara: (pa) => spara((x) => ({ ...x, pa })) });

  function ritaLage() {
    const now = serverNow();
    const r = lageRad(s, now, { subjects, fokus: !!activeLock(cls, now), filtrerarInget });
    lage.hidden = !s.lektioner.length && !s.pa;
    if (lage.textContent !== r.text) lage.replaceChildren(...(r.delar ? [r.delar.fore, h("b", {}, r.delar.amne), r.delar.efter] : [r.text]));
  }

  function lektionsrad(l) {
    const borta = !finnsAmne.has(l.amne), vald = vy.nu.oppen === l.id;
    const not = borta ? "ämnet finns inte längre" : filtrerarInget(l.amne) ? "inga områden valda – allt syns" : "";
    return h("li", { class: `kl-lektion${vald ? " lu-vald" : ""}` },
      h("button", { type: "button", class: "kl-lektion-knapp", "data-lu-valj": l.id, "aria-current": vald && "true" },
        h("span", { class: "lu-radnamn" }, amnesNamn(subjects, l.amne)), " ",
        h("span", { class: "lu-svag lu-tal" }, `${visaTid(l.start)}–${visaTid(l.slut)}`),
        not && h("span", { class: `lu-hjalp${borta ? " kl-varna" : ""}` }, not)));
  }

  function rita() {
    const har = s.lektioner.length > 0;
    ritaLage();
    vecka.hidden = !har;
    vecka.classList.toggle("kl-vecka-av", !s.pa);
    const dagar = veckan(s.lektioner);
    vecka.replaceChildren(...(har ? SCHEMA_DAGAR.map((d) => h("section", { class: "kl-dag" },
      h("h3", { class: "kl-dagnamn" }, LANG_DAG[d]),
      dagar[d].length ? h("ul", { class: "kl-lektioner" }, dagar[d].map(lektionsrad)) : h("p", { class: "lu-svag kl-dag-tom" }, "–"))) : []));
    const saknas = har ? okandaKopplingar(s, subjects).map((id) => VALBARA.find((k) => k.id === id)).filter((k) => k && relevant(k)) : [];
    okanda.hidden = !saknas.length;
    okanda.replaceChildren(...(saknas.length ? ["Vi vet inte vilket ämne ", ...uppraknat(saknas.map((k) => k.label)).filter(Boolean), " hör till. ",
      knapp({ text: "Välj", typ: "lank", namn: "Välj ämne", onClick: () => {
        amnen.oppna();
        amnen.el.querySelector(`[data-koppling="${saknas[0].id}"]`)?.focus();
      } })] : []));
    amnen.el.hidden = !har;
  }

  // --- Vilket ämne hör spelen till? --------------------------------------------------
  const direkta = [];
  const amnen = fallMedAdress(vy, "amnen", {
    rubrik: "Vilket ämne hör Läsresan, Mattematchen och de andra till?",
    rita: () => {
      const eff = effektivKoppling(s, subjects);
      return VALBARA.map((k) => {
        const valj = h("select", { class: "lu-inmatning", "data-koppling": k.id, "aria-label": `Ämne för ${k.label}` },
          h("option", { value: "" }, "Inget ämne"), subjects.map((x) => h("option", { value: x.id }, x.name || x.id)));
        valj.value = eff[k.id] || "";
        const d = direktval(valj, { las: () => valj.value, satt: (v) => (valj.value = v),
          spara: (v) => spara((x) => ({ ...x, koppling: { ...x.koppling, [k.id]: v || null } })) });
        direkta.push(d);
        return h("div", { class: "kl-valrad kl-koppling" }, h("span", { class: "lu-vaxer" }, k.label), d.kvitto, valj, d.fel);
      });
    },
  });

  // --- Detaljytan: en ny lektion, eller ändra en -----------------------------------------
  function panel(id) {
    const l = s.lektioner.find((x) => x.id === id);
    if (!l && id !== "ny") return null;
    amnen.slapp();
    const forr = l || senast;
    const amne = h("select", { class: "lu-inmatning", "aria-label": "Ämne" }, subjects.length
      ? subjects.map((x) => h("option", { value: x.id }, x.name || x.id)) : h("option", { value: "", disabled: true }, "Det finns inga ämnen än"));
    amne.value = forr.amne;
    if (!amne.value && subjects.length) amne.value = subjects[0].id;
    const tid = (namn, v) => {
      const e = h("input", { type: "time", step: "60", class: "lu-inmatning", "aria-label": namn });
      e.value = v;
      return e;
    };
    const fran = tid("Från", forr.start), till = tid("Till", forr.slut);
    // Ny lektion: alla dagar är ikryssade (en lektion varje dag = inga extra klick).
    const dagar = SCHEMA_DAGAR.map((d) => {
      const ruta = h("input", { type: "checkbox", class: "lu-kryss", "aria-label": LANG_DAG[d] });
      ruta.checked = l ? d === l.dag : true;
      return ruta;
    });
    const fel = h("p", { class: "lu-fel", role: "alert" });
    const las = () => ({ id: l?.id, amne: amne.value, start: fran.value, slut: till.value, dagar: SCHEMA_DAGAR.filter((d, i) => dagar[i].checked) });
    const fore = JSON.stringify(las());
    const slapp = () => form.removeAttribute("data-osparat");
    const andrat = () => {
      if (JSON.stringify(las()) === fore) slapp();
      else form.setAttribute("data-osparat", `${l ? "Spara" : "Lägg till lektionen"} eller avbryt innan du går vidare.`);
    };
    /** Spara ändringen, och stäng när den är sparad. Går det fel är formuläret kvar. */
    async function klar(andra) {
      fel.textContent = "";
      knappar.forEach((b) => (b.disabled = true));
      try {
        await spara(andra, form);
        slapp();
        if (form.isConnected) stang();
        kvitto.visa();
      } catch (err) {
        fel.textContent = err.besked || `Det gick inte att spara. ${errText(err)}`;
      }
      knappar.forEach((b) => (b.disabled = false));
    }
    const ok = knapp({ text: l ? "Spara" : "Lägg till", typ: "huvud" });
    ok.type = "submit";
    const knappar = [ok, knapp({ text: "Avbryt", typ: "tyst", onClick: () => { slapp(); stang(); } })];
    if (l) knappar.push(knapp({ text: "Ta bort", typ: "tabort", namn: "Ta bort lektionen", onClick: () => klar((x) => ({ ...x, lektioner: taBortLektion(x.lektioner, l.id) })) }));
    const form = h("form", { class: "kl-lektionsform", on: { input: andrat, submit: (e) => {
      e.preventDefault();
      const val = las();
      klar((x) => {
        const r = laggTillLektioner(x.lektioner, val, { subjects });
        if (r.fel) throw Object.assign(new Error(r.fel), { besked: r.fel });
        // Nästa lektion börjar där den här slutade, lika lång.
        const langd = Math.max(5, tidTillMinuter(val.slut) - tidTillMinuter(val.start));
        Object.assign(senast, { amne: val.amne, start: val.slut, slut: tidEfter(val.slut, langd) });
        return { ...x, lektioner: r.lektioner };
      });
    } } },
      h("label", { class: "lu-falt" }, h("span", {}, "Ämne"), amne),
      h("div", { class: "kl-falt" }, h("label", { class: "lu-falt" }, h("span", {}, "Från"), fran), h("label", { class: "lu-falt" }, h("span", {}, "Till"), till)),
      h("div", { class: "kl-dagval", role: "group", "aria-label": "Dagar" }, dagar.map((r, i) => h("label", { class: "kl-kryss" }, r, h("span", { class: "kl-kryssnamn" }, KORT_DAG[SCHEMA_DAGAR[i]])))),
      fel, h("div", { class: "lu-knappar" }, knappar));
    return { rubrik: l ? amnesNamn(subjects, l.amne) : "Ny lektion", under: l && `${LANG_DAG[l.dag]} ${visaTid(l.start)}–${visaTid(l.slut)}`, innehall: [form] };
  }

  rita();
  const tick = setInterval(ritaLage, 15000); // raden om läget följer klockan
  const ny = knapp({ text: "Lägg till lektion", ikon: "plus" });
  ny.setAttribute("data-lu-valj", "ny");
  rubrik.append(kvitto.el);
  return {
    el: h("section", { class: "kl-schema" }, rubrik, reglage, lage, vecka, okanda, h("div", { class: "lu-knappar" }, ny), amnen.el),
    panel,
    /** Schemat har sparats från en sida som läraren har lämnat. */
    synka() {
      const nytt = normalizeSchema(cls.schema);
      if (!nytt || JSON.stringify(nytt) === JSON.stringify(s)) return;
      s = nytt;
      reglage.satt(s.pa);
      rita();
      amnen.om();
    },
    ritaLage, // fokusläget gäller före schemat, så raden följer med när klassen låses
    folj: amnen.folj,
    stada: () => { clearInterval(tick); direkta.forEach((d) => d.spola()); },
  };
}
