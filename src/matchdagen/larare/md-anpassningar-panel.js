// ============================================================================
// Lärarsidan – Matchdagens inställningar för en elev eller hela klassen (md-anpassningar-panel.js) · #867
// ----------------------------------------------------------------------------
// Spec §1.2: Matchdagen på/av, frågekällor (Plugga-områden, multiplikationstabeller
// 0–10, Räkna-områden), svarssätt, klocka, lugnt läge, påminnelse om paus och
// Återställ lagnamn. Visas i elevens detaljer (Klassen → Elever) och för klassen.
// #995: reglagen och valen (på/av, lästext, svarssätt, klocka, lugnt läge, paus) sparas direkt,
// en skrivning var. Områden och tabeller har Spara, för dem ändrar man flera åt gången.
// En skrivning i taget: två snabba val skriver aldrig över varandra.
// Plugga-områden = områden med quiz eller par; Räkna = områden med generator
// (areaContentFlags, samma grind som elevens lägen). Klassens tilldelade områden
// och redan valda står överst i sitt ämne, och de ämnena är utfällda.
// Återställ lagnamn (#869): bara klubb.namn i matchdagen/{uid} (md-lagnamn.js) –
// har eleven inte startat något lag än står det i svaret.
// Hela klassen (#876, elev = null): samma formulär för classes/{id}.matchdagenInst och
// Matchdagen för klassen (enabledModules) – md-inst-data.js sparaKlass, sparaKlassPa. En elev utan
// egna inställningar visar klassens (annars tabellerna 0–10) och får egna först när läraren
// ändrar något annat än på/av. "Följ klassens inställningar" raderar elevens egna.
// #899 (Veckoschema A.2–A.3): överst bland frågekällorna "Samma som Plugga" (foljPlugga, standard)
// eller "Välj områden själv". I det senare står ett valt område som är dolt för klassen kvar, gråat
// ("Dolt för klassen – används inte just nu"). Ger valen inga frågor alls efter filtret står det
// överst med knappen "Byt till Samma som Plugga". Synligheten = klassens assignedAreas (tom = allt),
// samma regel som eleven och servern (delat/md-synlighet.js) – räknas ur biblioteket, ingen läsning.
// #905: "Visa lästext till frågorna" (lastext, samma text som Live) – på som standard; avstängd
// ("Inga valda områden har lästexter") när inget av områdena som används (effektivaKallor – dolda
// räknas inte) har frågor med lästext. Ett avstängt val sparas som det var.
// ============================================================================

import { el, esc, errText, icon } from "../../teacher-shared.js";
import { areaContentFlags } from "../../gamemode-visibility.js";
import { osparat, reglage } from "../../larare-ui/index.js";
import { direktval } from "../../larare-klassen/direktval.js";
import { iTur as klassensTur, vantar } from "../../larare-klassen/tur.js";
import {
  KLOCKA_VAL, MAX_OMRADEN, PAUS_VAL, STANDARD_FRAGOR, TABELLER, elevPa, harKallor, klassInst, klassPa, normalizeInst, omradeNyckel,
  sammaInst, sammanfattning,
} from "../md-inst.js";
import { arSynligt, effektivaKallor, pluggaKallor } from "../delat/md-synlighet.js";
import { raderUrBibliotek } from "../md-synlig.js";
import { hasPassage } from "../../live/modes/quiz-passage.js";

export const DOLT_TEXT = "Dolt för klassen – används inte just nu";
export const LASTEXT_TEXT = "Visa lästext till frågorna";
export const LASTEXT_INFO = "Frågor med en kort text att läsa först – från Pluggas Läsförståelse.";
export const LASTEXT_INGA = "Inga valda områden har lästexter";

/** Bibliotekets områden med minst en quizfråga med lästext (#905) – nycklarna "ämne/område". */
function lastextOmraden(library) {
  const ut = new Set();
  for (const subj of library) for (const a of subj.areas || []) {
    if (Array.isArray(a.quiz) && a.quiz.some(hasPassage)) ut.add(omradeNyckel(subj.id, a.id));
  }
  return ut;
}

/** Elev → inställningarna som sparades medan klassens kö väntade: panelen kan ha öppnats igen innan de var framme. */
const nyssSparat = new Map();

const antalText = (n) => (n ? `${n} ${n === 1 ? "vald" : "valda"}` : "");

const radio = (namn, varde, text, valt) =>
  `<label class="mda-val"><input type="radio" name="${namn}" value="${varde}"${valt ? " checked" : ""} /><span>${text}</span></label>`;

/** Klassens synliga områden (assignedAreas, tom = hela biblioteket → null) – som synligaOmraden. */
function klassensSynliga(cls) {
  const ut = [];
  for (const a of Array.isArray(cls.assignedAreas) ? cls.assignedAreas : []) {
    const k = omradeNyckel(a?.subjectId, a?.areaId);
    if (a?.subjectId && a?.areaId && !ut.includes(k)) ut.push(k);
  }
  return ut.length ? ut : null;
}

/** Ämnesgrupper med de områden som klarar källan (quiz/par eller generator). */
function grupper(library, cls, valda, passar) {
  const tilldelade = new Set((cls.assignedAreas || []).map((a) => omradeNyckel(a.subjectId, a.areaId)));
  const synliga = klassensSynliga(cls);
  return library.map((subj) => {
    const areas = (subj.areas || []).filter((a) => passar(areaContentFlags(a))).map((a) => {
      const nyckel = omradeNyckel(subj.id, a.id);
      return { nyckel, namn: a.name || a.id, klassens: tilldelade.has(nyckel), vald: valda.includes(nyckel), dolt: !arSynligt(nyckel, synliga) };
    }).sort((x, y) => (y.vald - x.vald) || (y.klassens - x.klassens) || x.namn.localeCompare(y.namn, "sv"));
    return { subj, areas };
  }).filter((g) => g.areas.length);
}

function omradesHtml(typ, gs) {
  if (!gs.length) return `<p class="lu-svag">Det finns inga sådana områden än.</p>`;
  return gs.map(({ subj, areas }) => {
    const n = areas.filter((a) => a.vald).length;
    const oppen = areas.some((a) => a.vald || a.klassens);
    return `<details class="mda-amne"${oppen ? " open" : ""}>
      <summary>${esc(subj.icon || "📚")} ${esc(subj.name || subj.id)} <span class="mda-antal" data-antal>${antalText(n)}</span></summary>
      <div class="mda-kryss">${areas.map((a) => `<label class="mda-val${a.dolt ? " mda-dolt" : ""}${a.dolt && a.vald ? " mda-dolt-vald" : ""}"><input type="checkbox" class="lu-kryss" data-${typ}="${esc(a.nyckel)}"${a.vald ? " checked" : ""} />
        <span>${esc(a.namn)}${a.klassens ? ' <small class="mda-tagg">klassens</small>' : ""}${a.dolt ? ` <small class="mda-dolt-text">${DOLT_TEXT}</small>` : ""}</span></label>`).join("")}</div>
    </details>`;
  }).join("");
}

/**
 * Rita panelen för `elev` (null = hela klassen, #876) i `host`.
 * @param {object} ctx
 * @param {{cls:object, elev:object|null, host:HTMLElement, avbryt:{aborted:boolean, spola?:Function, synkaPa?:Function},
 *   loadLibrary:Function, onSaved:Function}} o  avbryt: panelen fyller i spola() (sparar ett val som väntar,
 *   när ytan stängs) och synkaPa() (på/av har ändrats någon annanstans)
 */
export async function renderPanel(ctx, o) {
  const { cls, elev, host, avbryt, loadLibrary, onSaved } = o;
  host.replaceChildren(el(`<p class="lu-svag" role="status">Laddar inställningar…</p>`));
  let inst, library, data;
  try {
    data = await import("../md-inst-data.js");
    // Klassens inställningar ligger på klassdokumentet – ingen läsning.
    [inst, library] = await Promise.all([elev ? data.lasInst(elev.id) : klassInst(cls), loadLibrary()]);
  } catch (err) {
    if (!avbryt.aborted) host.replaceChildren(el(`<p class="lu-fel" role="alert">Kunde inte ladda inställningarna: ${esc(errText(err))}</p>`));
    return;
  }
  if (avbryt.aborted) return;
  if (elev && !vantar(cls.id)) nyssSparat.delete(elev.id);
  let egna = !!inst;
  const arvd = elev && !egna ? klassInst(cls) : null; // vad en elev utan egna spelar med
  let i = inst || arvd || normalizeInst(STANDARD_FRAGOR); // det som gäller just nu
  // Utan några inställningar alls blir det tabellerna 0–10 om klassen inte ser något med underlag.
  let standard = elev ? !egna && !arvd : !inst;
  const namn = elev ? esc(elev.namn || elev.username || elev.id) : "";
  const kallaHtml = () => (egna
    ? `${namn} har egna inställningar, som gäller före klassens.
        <button type="button" class="lu-knapp lu-knapp-lank" data-folj><span class="lu-knapp-text">Följ klassens inställningar</span></button>`
    : `${namn} följer ${arvd ? "klassens inställningar" : "standard (Samma som Plugga) – klassen har inga inställningar än"}.
        Ändrar du något av det här nedanför får ${namn} egna.`);
  const paText = elev
    ? `<b>Matchdagen</b> för ${namn}<span class="lu-hjalp" data-pa-hjalp></span>`
    : `<b>Matchdagen</b> för hela ${esc(cls.name || cls.id)}<span class="lu-hjalp">Alla elever i klassen ser den under Öva.
        Inställningarna gäller elever utan egna.</span>`;
  // "Samma som Plugga" för klassen (#899): de synliga områdena med underlag, ur biblioteket.
  const synliga = klassensSynliga(cls);
  const plugga = pluggaKallor(raderUrBibliotek(library, synliga));
  const reglagerad = (namnet, text) => `<div class="lu-reglagerad" data-reglage="${namnet}"><span class="lu-vaxer">${text}</span></div>`;
  const box = el(`<form class="mda-form" novalidate>
    ${reglagerad("pa", paText)}
    ${elev ? `<p class="lu-svag mda-kalla" data-kalla></p>` : ""}
    <div class="mda-tom" data-tom role="status" hidden>
      <span data-tom-valj><b>Inga frågor just nu.</b> Inget av det som är valt syns för klassen, så eleven kan inte spela.</span>
      <span data-tom-folj hidden><b>Inga frågor just nu.</b> Klassen ser inga områden med frågor. Välj multiplikationstabeller
        eller områden under Vad eleverna ser.</span>
      <button type="button" class="lu-knapp" data-byt-plugga><span class="lu-knapp-text">Byt till Samma som Plugga</span></button>
    </div>

    <fieldset class="mda-del mda-fragor"><legend>Frågekällor</legend>
      <div class="mda-rad-val mda-folj">
        ${radio("folj", "1", "Samma som Plugga – frågor från de områden eleven ser just nu <small>(rekommenderat)</small>", i.foljPlugga)}
        ${radio("folj", "0", "Välj områden själv", !i.foljPlugga)}
      </div>
      <p class="lu-hjalp mda-folj-info" data-folj-info>${esc(pluggaInfo(plugga))}</p>
      <div data-valj-sjalv>
        <h4>Plugga-områden</h4>${omradesHtml("omrade", grupper(library, cls, i.omraden, (h) => h.quiz || h.pairs))}
        <h4>Räkna</h4>${omradesHtml("rakna", grupper(library, cls, i.rakna, (h) => h.generator))}
      </div>
      <h4>Multiplikationstabeller</h4>
      <div class="mda-kryss mda-tabeller">${TABELLER.map((t) => `<label class="mda-val mda-tal"><input type="checkbox" class="lu-kryss" data-tabell="${t}"${i.tabeller.includes(t) ? " checked" : ""} /><span>${t}</span></label>`).join("")}</div>
    </fieldset>
    <p class="lu-svag mda-resultat" role="status"></p>
    ${reglagerad("lastext", `${LASTEXT_TEXT}<span class="lu-hjalp" data-lastext-info>${LASTEXT_INFO}</span>`)}

    <fieldset class="mda-del" data-direkt="svarssatt"><legend>Svarssätt</legend>
      <div class="mda-rad-val">${radio("svarssatt", "flerval", "Flerval <small>(standard)</small>", i.svarssatt === "flerval")}${radio("svarssatt", "skriv", "Skriv själv", i.svarssatt === "skriv")}</div>
      <p class="lu-hjalp">Skriv själv gäller där källan stödjer det, annars blir det flerval.</p>
    </fieldset>
    <fieldset class="mda-del" data-direkt="klocka"><legend>Klocka på frågorna</legend>
      <div class="mda-rad-val">${KLOCKA_VAL.map((k) => radio("klocka", k, k ? `${k} sekunder` : "Av <small>(standard)</small>", i.klocka === k)).join("")}</div>
    </fieldset>
    <fieldset class="mda-del" data-direkt="paus"><legend>Påminnelse om paus</legend>
      <div class="mda-rad-val">${PAUS_VAL.map((p) => radio("paus", p, p ? `${p} minuter${p === 60 ? " <small>(standard)</small>" : ""}` : "Av", i.paus === p)).join("")}</div>
      <p class="lu-hjalp">"Bra jobbat! Dags för en paus." visas efter nästa slutsignal. Den spärrar ingenting.</p>
    </fieldset>
    ${reglagerad("lugnt", `Lugnt läge<span class="lu-hjalp">Färre effekter, ingen publik som jublar och inga skakningar</span>`)}
    ${elev ? `<div class="mda-lagnamn">
      <button type="button" class="lu-knapp" data-lagnamn disabled>${icon("pencil", 16)}<span class="lu-knapp-text">Återställ lagnamn</span></button>
      <span class="mda-lagnamn-status" role="status"></span>
      <p class="lu-hjalp">Om eleven skriver något olämpligt. Lagnamnet blir då Pluggporten FC.</p>
    </div>` : ""}
  </form>`);
  box.addEventListener("submit", (e) => e.preventDefault());

  // --- Sparningen: en i taget, och alltid utifrån det som senast sparades ------
  const vem = elev ? "eleven" : "eleverna";
  const resultat = box.querySelector(".mda-resultat");
  let kedja = Promise.resolve();
  const iTur = (gor) => {
    const p = kedja.then(gor);
    kedja = p.catch(() => {});
    return p;
  };
  /** Spara en ändring av inställningarna. En elev utan egna får egna nu. */
  const senast = () => (elev ? nyssSparat.get(elev.id) : klassInst(cls)) || i;
  const val = (vad) => ({ vad: `${vad} för ${elev ? elev.namn || elev.username || elev.id : "hela klassen"}`, vid: box });
  const spara = (andring) => iTur(async () => {
    i = await klassensTur(cls, async () => {
      const inst = { ...senast(), ...andring };
      if (!elev) return data.sparaKlass(cls, { pa: klassPa(cls), inst });
      const sparad = await data.sparaAnpassning(cls, elev.id, { pa: elevPa(cls, elev.id), inst });
      nyssSparat.set(elev.id, sparad);
      return sparad;
    }, val("Matchdagens inställningar"));
    egna = true;
    standard = false;
    ritaKalla();
    onSaved();
  });
  const sparaPa = (pa) => iTur(async () => {
    if (elev) await klassensTur(cls, () => data.sparaAnpassning(cls, elev.id, { pa, inst: null }), val("Matchdagen")); // bara på/av – eleven följer klassen vidare
    else await klassensTur(cls, () => data.sparaKlassPa(cls, pa), val("Matchdagen"));
    onSaved();
    resultat.textContent = pa && !harKallor(anvands(i)) ? `Välj frågor, annars kan ${vem} inte spela.` : "";
  });

  const satta = (namnet, r) => box.querySelector(`[data-reglage="${namnet}"]`).append(r.sparat, r.knapp, r.fel);
  const pa = reglage({ namn: elev ? `Matchdagen för ${elev.namn || elev.username || elev.id}` : "Matchdagen för hela klassen", pa: elev ? elevPa(cls, elev.id) : klassPa(cls), spara: sparaPa });
  const lastext = reglage({ namn: LASTEXT_TEXT, pa: i.lastext, spara: (ja) => spara({ lastext: ja }).finally(() => setTimeout(synka)) }); // områdena kan ha ändrats under tiden
  const lugnt = reglage({ namn: "Lugnt läge", pa: i.lugnt, spara: (ja) => spara({ lugnt: ja }) });
  satta("pa", pa);
  satta("lastext", lastext);
  satta("lugnt", lugnt);
  const synkaPa = () => {
    pa.satt(elev ? elevPa(cls, elev.id) : klassPa(cls));
    const hjalp = box.querySelector("[data-pa-hjalp]");
    if (hjalp) hjalp.textContent = klassPa(cls) ? "Matchdagen är redan på för hela klassen." : "Syns under Öva i elevens meny. Klasskamraterna ser den inte.";
  };
  synkaPa();

  const vald = (n) => box.querySelector(`input[name="${n}"]:checked`)?.value;
  const direkta = [["svarssatt", String], ["klocka", Number], ["paus", Number]].map(([n, typ]) => {
    const falt = box.querySelector(`[data-direkt="${n}"]`);
    const v = direktval(falt, {
      las: () => typ(vald(n)),
      satt: (varde) => (falt.querySelector(`input[value="${varde}"]`).checked = true),
      spara: (varde) => spara({ [n]: varde }),
    });
    falt.append(v.kvitto, v.fel);
    return v;
  });
  Object.assign(avbryt, { synkaPa: () => { synkaPa(); synkaInst(); }, spola: () => direkta.forEach((v) => v.spola()) });

  // --- Frågorna: Samma som Plugga eller egna områden, och tabellerna, med Spara --
  const kryss = (attr) => [...box.querySelectorAll(`input[data-${attr}]:checked`)].map((c) => c.dataset[attr]);
  // Ett sparat område som inte visas (borttaget eller utan innehåll just nu) behålls –
  // läraren kan inte ha bockat ur det. md-fragor.js (1b) hoppar över det som saknas.
  const dolda = (attr, sparade) => {
    const visade = new Set([...box.querySelectorAll(`input[data-${attr}]`)].map((c) => c.dataset[attr]));
    return sparade.filter((k) => !visade.has(k));
  };
  const las = () => ({
    foljPlugga: vald("folj") === "1",
    omraden: [...kryss("omrade"), ...dolda("omrade", i.omraden)], rakna: [...kryss("rakna"), ...dolda("rakna", i.rakna)],
    tabeller: kryss("tabell").map(Number),
  });
  const visaSparat = () => {
    box.querySelector(`input[name="folj"][value="${i.foljPlugga ? 1 : 0}"]`).checked = true;
    for (const [attr, lista] of [["omrade", i.omraden], ["rakna", i.rakna], ["tabell", i.tabeller.map(String)]]) {
      box.querySelectorAll(`input[data-${attr}]`).forEach((c) => (c.checked = lista.includes(c.dataset[attr])));
    }
    synka();
  };
  const sparaFragor = async () => {
    const falt = [...box.querySelectorAll(".mda-fragor input")].filter((f) => !f.disabled);
    falt.forEach((f) => (f.disabled = true)); // det som sparas är det som syns
    try {
      await spara(las());
    } finally {
      falt.forEach((f) => (f.disabled = false));
    }
    resultat.textContent = `Nu: ${sammanfattning(i)}${harKallor(anvands(i)) ? "" : ` – välj frågor, annars kan ${vem} inte spela`}`;
    synka();
  };
  const osparad = osparat({ onSpara: sparaFragor, onAngra: visaSparat });
  box.querySelector(".mda-fragor").append(osparad.el);

  // Läget (Samma som Plugga / Välj själv), de gråade dolda och "Inga frågor just nu" följer formuläret.
  const medLastext = lastextOmraden(library);
  const anvands = (v) => effektivaKallor(normalizeInst(v), { synliga, plugga, standard: standard && sammaInst(v, i) });
  const tom = box.querySelector("[data-tom]");
  function synka() {
    const v = { ...i, ...las() };
    const kallor = anvands(v);
    box.querySelector("[data-valj-sjalv]").hidden = v.foljPlugga;
    box.querySelector("[data-folj-info]").hidden = !v.foljPlugga;
    box.querySelectorAll(".mda-dolt").forEach((l) => l.classList.toggle("mda-dolt-vald", l.querySelector("input").checked));
    // Antalet valda per ämne följer kryssen.
    box.querySelectorAll(".mda-amne").forEach((a) => (a.querySelector("[data-antal]").textContent = antalText(a.querySelectorAll("input:checked").length)));
    // Lästexten: bara områdena som faktiskt används (inte de dolda) räknas.
    const har = kallor.omraden.some((k) => medLastext.has(k));
    lastext.knapp.disabled = !har;
    lastext.satt(har && i.lastext);
    box.querySelector("[data-lastext-info]").textContent = har ? LASTEXT_INFO : LASTEXT_INGA;
    tom.hidden = harKallor(kallor);
    tom.querySelector("[data-tom-valj]").hidden = v.foljPlugga;
    tom.querySelector("[data-tom-folj]").hidden = !v.foljPlugga;
    tom.querySelector("[data-byt-plugga]").hidden = v.foljPlugga;
  }
  box.querySelector(".mda-fragor").addEventListener("change", () => {
    resultat.textContent = "";
    osparad.andrat(!sammaInst({ ...i, ...las() }, i));
    synka();
  });
  box.querySelector("[data-byt-plugga]").addEventListener("click", async (e) => {
    const knapp = e.currentTarget;
    knapp.disabled = true;
    box.querySelector('input[name="folj"][value="1"]').checked = true;
    try {
      await sparaFragor();
      osparad.andrat(false);
    } catch (err) {
      osparad.andrat(true);
      resultat.textContent = `Det gick inte att spara. ${errText(err)}`;
    }
    knapp.disabled = false;
    synka();
  });

  // --- Elevens egna inställningar eller klassens, och lagnamnet ------------------
  function ritaKalla() {
    const rad = box.querySelector("[data-kalla]");
    if (rad) rad.innerHTML = kallaHtml();
  }
  ritaKalla();
  /** Något sparades från en sida som läraren har lämnat: visa det. Frågor som läraren håller på att ändra står kvar. */
  function synkaInst() {
    const nu = senast();
    if (sammaInst(nu, i)) return;
    const orord = sammaInst({ ...i, ...las() }, i);
    i = nu;
    egna = true;
    standard = false;
    ritaKalla();
    lugnt.satt(i.lugnt);
    direkta.forEach((v, nr) => v.satt([i.svarssatt, i.klocka, i.paus][nr]));
    if (orord) visaSparat(); else synka();
  }
  box.addEventListener("click", async (e) => {
    const knapp = e.target.closest("[data-folj]");
    if (!knapp || !osparad.farLamna()) return;
    knapp.disabled = true;
    try {
      await iTur(() => klassensTur(cls, async () => {
        await data.foljKlassen(elev.id);
        nyssSparat.delete(elev.id);
      }, val("Följ klassens inställningar")));
      if (avbryt.aborted) return;
      await renderPanel(ctx, o);
      host.querySelector('[data-reglage="pa"] button')?.focus();
    } catch (err) {
      knapp.disabled = false;
      resultat.textContent = `Kunde inte ändra: ${errText(err)}`;
    }
  });
  if (elev) import("./md-lagnamn.js").then(({ kopplaAterstall }) => kopplaAterstall(box.querySelector("[data-lagnamn]"),
    { uid: elev.id, elevNamn: elev.namn || "Eleven", status: box.querySelector(".mda-lagnamn-status") }));
  synka();
  host.replaceChildren(box);
}

/** Raden under "Samma som Plugga": vad den ger just nu, och taket. */
function pluggaInfo(p) {
  const delar = [];
  if (p.omraden.length) delar.push(`${p.omraden.length} ${p.omraden.length === 1 ? "Plugga-område" : "Plugga-områden"}`);
  if (p.rakna.length) delar.push(`${p.rakna.length} ${p.rakna.length === 1 ? "Räkna-område" : "Räkna-områden"}`);
  const just = delar.length ? `Just nu: ${delar.join(" och ")} som klassen ser.` : "Klassen ser inga områden med frågor just nu.";
  return p.fler ? `${just} Klassen ser fler än ${MAX_OMRADEN} områden – de ${MAX_OMRADEN} första används.` : just;
}
