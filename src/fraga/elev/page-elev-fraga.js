// ============================================================================
// Fråga klassen (#932, spec §6.2): elevens svarssida.
//   #/elev/fraga          en öppen frågestund → direkt till den; flera → lista
//   #/elev/fraga?id=<fs>  en frågestund: svara (öppen) eller "Frågan är stängd."
//                         + resultatet om läraren valt visaForElever (aldrig namn)
// En fråga i taget med stora tryckytor, "Fråga 2 av 3", Nästa/Tillbaka.
// Autosparning (autosparare, högst en skrivning per ~600 ms) med "Sparat ✓";
// Klar på sista frågan. Inga Pluggmynt.
// Kvot (§8): frågestunderna kommer från menyns bevakare (fraga-watch.js) – sidan
// läser bara elevens eget svar (en gång per besök) och, för en stängd
// frågestund, frågestunden själv.
// Routen ligger i app.js med DYNAMISK import (#271) och grindas aldrig (sparrMal).
// ============================================================================

import { app, go, loading, renderTopbar } from "../../ui.js";
import { currentStudentId } from "../../auth.js";
import { h } from "../delat.js";
import { fragetyp } from "../fragetyper.js";
import { autosparare, STATUS } from "../fraga-modell.js";
import { hamtaFragestund, hamtaMittSvar, sparaSvar } from "../fraga-data.js";
import { fragaForMe, onFragaChange } from "../fraga-watch.js";
import {
  SIDA, TEXT, antalFragorText, antalSvaradeText, fragaAv, sidaFor, stangdLage, startSvar, valjVy,
} from "./fkv-logik.js";

// Det som ska städas när eleven lämnar sidan (lyssnare, timers, sista sparningen).
let gen = 0;
let stad = [];
function stada() {
  gen += 1;
  stad.forEach((fn) => { try { fn(); } catch (e) { console.warn(e); } });
  stad = [];
}
const vidStad = (fn) => stad.push(fn);
const aktuell = (g) => g === gen;

function sida(...innehall) {
  const rot = h("div", { class: "fkv-rot" }, ...innehall);
  app.replaceChildren(rot);
  return rot;
}

const rubrik = (text) => h("h1", { class: "fkv-rubrik" }, h("span", { "aria-hidden": "true", text: "💬 " }), text);
const tillHem = () => h("a", { class: "btn ghost fkv-hem", href: "#/elev/hus", text: "Till Hem" });

export async function pageElevFraga() {
  stada();
  const g = gen;
  // Varje navigering ritar sidan på nytt (routern) – lämnar eleven, städa.
  const vidByte = () => stada();
  window.addEventListener("hashchange", vidByte, { once: true });
  vidStad(() => window.removeEventListener("hashchange", vidByte));

  loading();
  const meId = currentStudentId();
  const id = new URLSearchParams(location.hash.split("?")[1] || "").get("id") || "";
  const [info] = await Promise.all([fragaForMe(meId), renderTopbar()]);
  if (!aktuell(g)) return;

  const val = valjVy(info.oppna, id);
  if (val.vy === "svara") return visaSvara(g, val.fs, meId, info.oppna);
  if (val.vy === "stangd") return visaStangd(g, val.id, meId);

  // Ingen eller flera öppna: rita om när läraren öppnar/stänger.
  vidStad(onFragaChange(() => { if (aktuell(g)) pageElevFraga(); }));
  if (val.vy === "ingen") {
    sida(h("div", { class: "panel fkv-panel" }, rubrik("Fråga klassen"), h("p", { class: "fkv-tom", text: TEXT.ingen }), tillHem()));
    return;
  }
  sida(h("div", { class: "panel fkv-panel" },
    rubrik("Fråga klassen"),
    h("p", { class: "fkv-ingress", text: "Din lärare vill veta vad du tycker. Välj en:" }),
    h("div", { class: "fkv-lista" }, info.oppna.map((fs) => h("button", {
      type: "button", class: "fkv-val", on: { click: () => go(sidaFor(fs.id)) },
    },
    h("span", { class: "fkv-val-titel", text: fs.titel || "Fråga" }),
    h("span", { class: "fkv-val-fakta", text: antalFragorText((fs.fragor || []).length) }))))));
}

// --- Svara ------------------------------------------------------------------------

/** `kollaOppen` = false när frågestunden nyss lästes som öppen direkt ur Firestore (visaStangd). */
async function visaSvara(g, fs, meId, oppna, kollaOppen = true) {
  // Visa adressen till just den här frågestunden (en omladdning efter att den
  // stängts visar då "Frågan är stängd." + resultatet). Ingen ny routning.
  if (!location.hash.includes("?id=")) history.replaceState(null, "", sidaFor(fs.id));
  let sparat;
  try {
    sparat = await hamtaMittSvar(fs.id, meId);
  } catch (err) {
    // Aldrig autospara ovanpå en start som inte gick att läsa – då skrivs de gamla svaren över.
    console.warn("Fråga klassen: ditt svar kunde inte läsas", err);
    if (!aktuell(g)) return;
    sida(h("div", { class: "panel fkv-panel" }, rubrik(fs.titel || "Fråga klassen"),
      h("p", { class: "fkv-tom", text: TEXT.lasfel }),
      h("button", { type: "button", class: "btn", on: { click: () => pageElevFraga() } }, "Försök igen")));
    return;
  }
  if (!aktuell(g)) return;
  // Stängd medan svaret lästes (bevakaren hann före lyssnaren nedan)?
  if (kollaOppen && !(await fragaForMe(meId)).oppna.some((x) => x.id === fs.id)) return void (aktuell(g) && visaStangd(g, fs.id, meId));
  if (!aktuell(g)) return;

  const fragor = (fs.fragor || []).filter((f) => fragetyp(f.typ));
  const svar = startSvar(fs, sparat);
  let index = 0;
  let forsok = 0;
  let stangd = false; // läraren har stängt – reglerna tar inte emot fler svar

  const status = h("p", { class: "fkv-status", role: "status", "aria-live": "polite" });
  const sparare = autosparare((s) => sparaSvar(fs, meId, s), {
    onStatus: (lage) => {
      if (!aktuell(g)) return;
      status.textContent = TEXT[lage] || "";
      status.dataset.lage = lage;
      if (lage === "sparat") forsok = 0;
      // Ett misslyckat försök sparas om efter en stund (högst tre gånger i rad).
      if (lage === "fel" && !stangd && forsok < 3) {
        forsok += 1;
        const t = setTimeout(() => sparare.flush().catch(() => {}), 3000);
        vidStad(() => clearTimeout(t));
      }
    },
  });
  // Lämnar eleven sidan: spara det som väntar direkt.
  vidStad(() => { if (!stangd) sparare.flush().catch(() => {}); });

  const fler = h("a", { class: "fkv-fler", href: SIDA, hidden: oppna.length < 2, text: "← Alla frågor" });
  const ruta = h("div", { class: "fkv-fraga-ruta" });
  const panel = h("div", { class: "panel fkv-panel fkv-svara" },
    h("div", { class: "fkv-topp" }, h("span", { class: "fkv-titel", text: fs.titel || "Fråga klassen" }), fler),
    ruta, status);
  sida(panel);

  function visaFraga() {
    const f = fragor[index];
    const sist = index === fragor.length - 1;
    const typ = fragetyp(f.typ);
    const tillbaka = h("button", {
      type: "button", class: "btn ghost fkv-nav-knapp", disabled: index === 0,
      on: { click: () => { index -= 1; visaFraga(); } },
    }, "← Tillbaka");
    const fram = sist
      ? h("button", { type: "button", class: "btn gron fkv-nav-knapp", on: { click: klar } }, "Klar ✓")
      : h("button", { type: "button", class: "btn fkv-nav-knapp", on: { click: () => { index += 1; visaFraga(); } } }, "Nästa →");
    ruta.replaceChildren(
      fragaAv(index, fragor.length) ? h("p", { class: "fkv-steg", text: fragaAv(index, fragor.length) }) : "",
      h("h1", { class: "fkv-fragetext", text: f.text }),
      typ.renderElev(f, svar[f.id], { onChange: (v) => { svar[f.id] = v; sparare.andra({ ...svar }); } }),
      h("div", { class: "fkv-nav" }, fragor.length > 1 ? tillbaka : "", fram),
    );
  }

  async function klar(e) {
    const knapp = e.currentTarget;
    knapp.disabled = true;
    try {
      await sparare.flush();
    } catch {
      knapp.disabled = false;
      return; // status visar redan felet
    }
    if (!aktuell(g)) return;
    ruta.replaceChildren(h("div", { class: "fkv-tack" },
      h("div", { class: "fkv-tack-emoji", "aria-hidden": "true", text: "🎉" }),
      h("p", { class: "fkv-tack-text", text: TEXT.tack }),
      h("div", { class: "fkv-nav" },
        h("button", { type: "button", class: "btn ghost fkv-nav-knapp", on: { click: () => { index = 0; visaFraga(); } } }, "Ändra mina svar"),
        tillHem())));
  }

  // Läraren stänger (eller öppnar fler) medan eleven står här.
  const av = onFragaChange(({ oppna: nu }) => {
    if (!aktuell(g)) return;
    fler.hidden = nu.length < 2;
    if (!nu.some((x) => x.id === fs.id)) {
      av();
      stangd = true;
      sparare.avbryt();
      visaStangd(g, fs.id, meId);
    }
  });
  vidStad(av);

  if (!fragor.length) ruta.replaceChildren(h("p", { class: "fkv-tom", text: TEXT.ingen }));
  else visaFraga();
}

// --- Stängd -----------------------------------------------------------------------

async function visaStangd(g, id, meId) {
  let fs = await hamtaFragestund(id).catch(() => null);
  if (!aktuell(g)) return;
  // Öppen igen (eller bevakaren hann inte med): svara som vanligt.
  if (fs?.status === STATUS.OPPEN) return visaSvara(g, fs, meId, (await fragaForMe(meId)).oppna, false);

  // Öppnar läraren den igen medan eleven står här → tillbaka till svaren.
  vidStad(onFragaChange(({ oppna }) => { if (aktuell(g) && oppna.some((x) => x.id === id)) pageElevFraga(); }));

  // Läraren skriver resultatet strax efter att frågestunden stängts – läs igen en stund till.
  for (let forsok = 0; ; forsok += 1) {
    if (fs?.status === STATUS.OPPEN) return void pageElevFraga(); // öppnad igen under väntan
    if (!fs || fs.status !== STATUS.STANGD) {
      sida(h("div", { class: "panel fkv-panel" }, rubrik("Fråga klassen"), h("p", { class: "fkv-tom", text: TEXT.borta }), tillHem()));
      return;
    }
    const lage = stangdLage(fs);
    sida(h("div", { class: "panel fkv-panel fkv-stangd" },
      h("p", { class: "fkv-titel", text: fs.titel || "" }),
      rubrik(TEXT.stangd),
      lage === "resultat" ? resultat(fs) : lage === "vantar" ? h("p", { class: "fkv-tom", text: TEXT.resultatSnart }) : "",
      tillHem()));
    if (lage !== "vantar" || forsok >= 4) return;
    await new Promise((klart) => setTimeout(klart, 2500));
    if (!aktuell(g)) return;
    fs = await hamtaFragestund(id).catch(() => fs);
    if (!aktuell(g)) return;
  }
}

/** Resultatet som läraren publicerat (fragestunder.resultat – bara antal, aldrig namn). */
function resultat(fs) {
  const r = fs.resultat;
  return h("div", { class: "fkv-resultat" },
    h("p", { class: "fkv-ingress", text: antalSvaradeText(Number(r.antalSvar) || 0) }),
    (fs.fragor || []).map((f) => {
      const typ = fragetyp(f.typ);
      if (!typ) return null;
      return h("section", { class: "fkv-resultat-fraga" },
        h("h2", { class: "fkv-resultat-rubrik" }, h("span", { "aria-hidden": "true", text: `${typ.ikon} ` }), f.text),
        typ.renderResultat(f, r.fragor?.[f.id], {}));
    }));
}
