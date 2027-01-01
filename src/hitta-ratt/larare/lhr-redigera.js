// ============================================================================
// Hitta rätt! – skapa / redigera ett eget område (src/hitta-ratt/larare/lhr-redigera.js) · #634
// ----------------------------------------------------------------------------
//   …&vy=ny                skapa nytt
//   …&vy=ny&id=e-…         redigera (bara ägaren – andra får duplicera)
//   …&vy=ny&kopia=<packId> duplicera (officiellt eller eget) → osparad kopia
// Arkitektur §11.9 punkt 3. Spara = hittaRattSparaPack (servern validerar
// igen, höjer versionen vid ändrat facit och skriver katalogen). Geo och typ
// är låsta när packet sparats. Osparade ändringar → vakten (larare-material/vakt.js)
// stannar kvar, och Avbryt frågar. Alla frågor står i sidan, aldrig confirm().
// Kryssrutan "Skoltopplista / Gör till skolutmaning" (#635, §11.5) hör till
// formuläret (lämna-vakten ser den) men skickas efter sparningen via
// hittaRattSattTopplista – bara om den ändrats.
// Bilder (#637): frivillig per fråga (lhr-bilder.js). En kopia av ett eget
// pack skickar kopieraFran vid första sparningen – servern kopierar bilderna.
// ============================================================================

import { el, esc, icon } from "../../teacher-shared.js";
import { auth } from "../../firebase-config.js";
import { getClasses } from "../../data-classes.js";
import { IKONER, GRANS, nyttPackId } from "../delat/egna.js";
import { arEget } from "../hr-egna.js";
import { bekrafta, h, knapp, knapprad } from "../../larare-ui/index.js";
import { fokusNara, harFokus } from "../../larare-ui/grund.js";
import { felText } from "../../larare-undervisning/vy.js";
import { bytbarVy, html } from "../../larare-material/sida.js";
import { egetFormular } from "../../larare-material/vakt.js";
import {
  GEOER, TYPER, FACIT_VARNING, LAMNA_TEXT, TOPPLISTA_TEXT, VAKT_TEXT, bytKarta, dupliceraPack, facitAndras, formularFranPack,
  klassText, kontrollera, nyttFormular, raderaText, tillIndata, topplistaAndras, topplistaKvitto,
} from "./lhr-modell.js";
import { hamtaOfficielltPack, hamtaPack, laddaOmraden, raderaPack, sattTopplista, sparaPack } from "./lhr-data.js";
import { ritaFragor } from "./lhr-fragor.js";
import { skapaKartval } from "./lhr-kartval.js";
import { onAuthChange } from "../../auth.js";

const HASH = "#/larare/material/spel?flik=hitta-ratt"; // Material → Hitta rätt! (#806)
let flash = null; // { id, html } – meddelande efter sparning, visas en gång
onAuthChange(() => (flash = null)); // nästa lärare i samma flik (#999)

/** Svarar { destroy }: kartan har egna lyssnare som städas när sidan lämnas. */
export async function renderRedigera(ctx, host, { id, kopia } = {}) {
  host.replaceChildren(h("p", { class: "lu-svag", role: "status" }, "Laddar…"));
  const uid = auth.currentUser?.uid || "";
  let f, original = null, klasser = [];
  try {
    const kalla = id ? hamtaPack(id) : kopia ? (arEget(kopia) ? hamtaPack(kopia) : hamtaOfficielltPack(kopia)) : null;
    const [pack, k] = await Promise.all([kalla, getClasses().catch(() => [])]);
    klasser = k;
    if ((id || kopia) && !pack) return fel(ctx, host, "Kartan finns inte längre.");
    if (id && pack.ownerUid !== uid) return fel(ctx, host, "Bara läraren som skapade kartan kan ändra den. Duplicera den i stället.", pack.id);
    if (id) {
      original = pack;
      f = formularFranPack(pack);
    } else {
      f = kopia ? dupliceraPack(pack, nyttPackId()) : nyttFormular(nyttPackId());
    }
  } catch (err) {
    console.error("Kartan kunde inte läsas:", err); // felets egen text är en kod eller på engelska
    if (!id || flash?.id !== id) return fel(ctx, host, "Kartan gick inte att läsa just nu. Kontrollera nätet och ladda om sidan om en stund.");
    // Nyss sparad: det sägs först, och för sig att den inte gick att läsa om.
    fel(ctx, host, "Kartan är sparad, men den gick inte att läsa om just nu. Kontrollera nätet och ladda om sidan om en stund för att fortsätta ändra.");
    host.prepend(html("div", { class: "lhr-msg", role: "status" }, flash.html));
    flash = null;
    return;
  }
  return ritaFormular(ctx, host, { f, original, klasser });
}

function fel(ctx, host, text, kopiaId) {
  host.replaceChildren(felText(text), knapprad(
    kopiaId && knapp({ text: "Duplicera", ikon: "copy", onClick: () => ctx.go(`${HASH}&vy=ny&kopia=${encodeURIComponent(kopiaId)}`) }),
    knapp({ text: "Till Mina områden", onClick: () => ctx.go(`${HASH}&vy=mina`) })));
}

function ritaFormular(ctx, host, { f, original, klasser }) {
  const st = { f, omraden: null };
  const las = f.sparad ? "disabled" : "";
  const vy = el(`<form class="lhr-form" novalidate>
    <div class="lhr-form-topp">
      <h2>${f.sparad ? `Redigera ”${esc(f.title)}”` : f.kopiaAv ? `Kopia av ”${esc(f.kopiaAv)}”` : "Skapa nytt område"}</h2>
      ${f.kopiaAv ? `<p class="hint">Kopian är inte sparad än. Klasserna följer inte med – välj klasser och spara.</p>` : ""}
    </div>
    <div class="lhr-msg" aria-live="polite">${flash?.id === f.id ? flash.html : ""}</div>
    <div class="lhr-form-grid">
      <label class="field"><span>Namn</span><input type="text" data-k="title" maxlength="${GRANS.titel}" value="${esc(f.title)}" placeholder="t.ex. Gästrikland runt" required /></label>
      <label class="field"><span>Kort beskrivning <span class="hint">(valfri)</span></span>
        <textarea data-k="description" maxlength="${GRANS.beskrivning}" rows="2" placeholder="Vad eleverna ska hitta">${esc(f.description)}</textarea></label>
      <fieldset class="lhr-falt"><legend>Ikon</legend><div class="lhr-ikoner">
        ${IKONER.map((ik) => `<label class="lhr-ikon"><input type="radio" name="lhr-ikon" value="${ik}" ${ik === f.ikon ? "checked" : ""} /><span>${ik}</span></label>`).join("")}
      </div></fieldset>
      <fieldset class="lhr-falt"><legend>Karta</legend>
        <select data-k="geo" aria-label="Karta" ${las}>${GEOER.map((g) => `<option value="${g.geo}" ${g.geo === f.geo ? "selected" : ""}>${esc(g.namn)}</option>`).join("")}</select>
        <div class="lhr-byt" data-fraga="geo"></div>
        <p class="hint">${f.sparad ? "Kartan och frågetypen går inte att byta efter att området sparats – duplicera det i stället." : "Kartan och frågetypen väljs bara nu. De går inte att byta efter att området sparats."}</p>
      </fieldset>
      <fieldset class="lhr-falt"><legend>Frågetyp</legend><div class="lhr-val">
        ${Object.entries(TYPER).map(([t, v]) => `<label class="lhr-radio"><input type="radio" name="lhr-typ" value="${t}" ${t === f.type ? "checked" : ""} ${las} />
          <span>${v.namn}<span class="hint">${v.hint}</span></span></label>`).join("")}
      </div><div class="lhr-byt" data-fraga="typ"></div></fieldset>
      <fieldset class="lhr-falt"><legend>Startvy</legend><div class="lhr-val">
        <label class="lhr-radio"><input type="radio" name="lhr-startvy" value="auto" ${f.startvy !== "hel" ? "checked" : ""} /><span>Anpassad<span class="hint">Kartan startar inzoomad där frågorna finns (minst 4 frågor).</span></span></label>
        <label class="lhr-radio"><input type="radio" name="lhr-startvy" value="hel" ${f.startvy === "hel" ? "checked" : ""} /><span>Hela kartan</span></label>
      </div></fieldset>
      <fieldset class="lhr-falt"><legend>Klasser som ser området</legend>
        ${klasser.length ? `<div class="lhr-klasser">${klasser.map((k) => `<label class="lhr-check"><input type="checkbox" value="${esc(k.id)}" ${f.classIds.includes(k.id) ? "checked" : ""} /><span>${esc(k.name || k.id)}</span></label>`).join("")}</div>`
          : `<p class="hint">Det finns inga klasser ännu.</p>`}
        <p class="hint">Ingen klass vald = bara lärare ser området.</p>
      </fieldset>
    </div>
    <div class="lhr-fragor-host"></div>
    <fieldset class="lhr-falt lhr-topplista" data-plats="topplista"><legend>Topplista</legend>
      <label class="lhr-check"><input type="checkbox" data-k-topplista ${f.leaderboard ? "checked" : ""} />
        <span>Skoltopplista / Gör till skolutmaning</span></label>
      <p class="hint lhr-topplista-text">${esc(f.leaderboard ? TOPPLISTA_TEXT.pa : TOPPLISTA_TEXT.av)}</p>
      <p class="hint">${esc(TOPPLISTA_TEXT.vem)}</p>
    </fieldset>
    <div class="uv-spararad lhr-form-knappar">
      <div class="lhr-fraga-spara"></div>
      <p class="hint lhr-facit-varning" role="status" hidden>${esc(FACIT_VARNING)}</p>
      <p class="uv-osparat lhr-fel-rad" role="alert"></p>
      <button type="submit" class="btn uv-huvud" data-act="spara">Spara</button>
      <button type="button" class="btn ghost" data-act="avbryt">Avbryt</button>
      ${f.sparad ? `<button type="button" class="btn ghost" data-act="prov">${icon("eye", 16)}<span>Provspela</span></button>
        <button type="button" class="btn ghost" data-act="kopia">${icon("copy", 16)}<span>Duplicera</span></button>
        <button type="button" class="btn danger" data-act="radera">${icon("trash", 16)}<span>Radera</span></button>` : ""}
    </div>
  </form>`);
  if (flash?.id === f.id) flash = null;
  const $ = (s) => vy.querySelector(s);

  // Osparat-läge: jämför med det som senast sparades/laddades.
  const bild = () => JSON.stringify([tillIndata(st.f), st.f.leaderboard === true]);
  let sparadBild = f.kopiaAv ? "" : bild();
  const felRad = $(".lhr-fel-rad"), svarplats = $(".lhr-fraga-spara");
  const koll = egetFormular(vy, { osparat: () => bild() !== sparadBild, text: VAKT_TEXT, fel: felRad, knapp: $('[data-act="spara"]') });
  const andrad = () => {
    koll();
    $(".lhr-facit-varning").hidden = !facitAndras(original, st.f, st.omraden?.geoOmraden);
    felRad.textContent = "";
    svarplats.replaceChildren(); // en fråga om sparningen gäller inte längre
  };
  const slappVakt = () => {
    sparadBild = bild();
    koll();
  };

  let dod = false; // sidan är lämnad: rita ingen karta som ingen städar
  async function ritaFragorna() {
    const fh = $(".lhr-fragor-host");
    st.omraden = null;
    st.kartval?.destroy();
    st.kartval = null;
    if (st.f.type === "area") {
      fh.replaceChildren(h("p", { class: "lu-svag", role: "status" }, "Laddar områdena…"));
      try {
        st.omraden = await laddaOmraden(st.f.geo);
      } catch {
        fh.replaceChildren(felText("Områdena gick inte att ladda. Ladda om sidan."));
        return;
      }
    }
    if (dod) return;
    // Kartvalet (#636) ritas EN gång per karta/typ; listan ritas om runt det.
    const kartvalHost = el(`<div class="lhr-kartval-host"></div>`);
    const andradOchSynka = () => {
      st.kartval?.synka();
      andrad();
    };
    const visaLista = () => {
      ritaFragor(fh, st, { omraden: st.omraden, andrad: andradOchSynka, kartval: st.kartval, kartvalHost });
      andradOchSynka();
    };
    st.kartval = skapaKartval(kartvalHost, st, { omraden: st.omraden, andrad: andradOchSynka, omritaLista: visaLista });
    visaLista();
  }

  vy.querySelectorAll("[data-k]").forEach((inp) => inp.addEventListener("input", () => {
    if (inp.dataset.k === "geo") return;
    st.f[inp.dataset.k] = inp.value;
    andrad();
  }));
  vy.querySelectorAll('[name="lhr-ikon"]').forEach((r) => r.addEventListener("change", () => { st.f.ikon = r.value; andrad(); }));
  vy.querySelectorAll('[name="lhr-startvy"]').forEach((r) => r.addEventListener("change", () => { st.f.startvy = r.value; andrad(); }));
  $("[data-k-topplista]").addEventListener("change", (e) => {
    st.f.leaderboard = e.target.checked;
    $(".lhr-topplista-text").textContent = st.f.leaderboard ? TOPPLISTA_TEXT.pa : TOPPLISTA_TEXT.av;
    andrad();
  });
  vy.querySelectorAll(".lhr-klasser input").forEach((c) => c.addEventListener("change", () => {
    st.f.classIds = [...vy.querySelectorAll(".lhr-klasser input:checked")].map((x) => x.value);
    andrad();
  }));

  // Byte av karta/typ (bara osparade). Frågor som inte passar tas bort efter en fråga.
  async function byt(nytt, plats, aterstall) {
    const nycklar = nytt.geo && nytt.geo !== st.f.geo && st.f.type === "area" ? (await laddaOmraden(nytt.geo).catch(() => null))?.nycklar || {} : {};
    const { form, borttagna } = bytKarta(st.f, nytt, nycklar);
    const genomfor = () => {
      st.f = form;
      ritaFragorna();
    };
    vy.querySelectorAll(".lhr-byt").forEach((p) => p.replaceChildren());
    if (!borttagna) return genomfor();
    aterstall(); // valet ändras först när läraren har svarat ja
    bekrafta(plats, {
      text: `${borttagna} ${borttagna === 1 ? "fråga passar" : "frågor passar"} inte på den nya kartan eller frågetypen och tas bort. Fortsätta?`,
      knapp: borttagna === 1 ? "Byt och ta bort frågan" : "Byt och ta bort frågorna",
      onJa: () => {
        genomfor();
        $('[data-k="geo"]').value = st.f.geo;
        $(`[name="lhr-typ"][value="${st.f.type}"]`).checked = true;
      },
    });
  }
  $('[data-k="geo"]').addEventListener("change", (e) => byt({ geo: e.target.value }, $('[data-fraga="geo"]'), () => { e.target.value = st.f.geo; }));
  vy.querySelectorAll('[name="lhr-typ"]').forEach((r) => r.addEventListener("change", () =>
    byt({ type: r.value }, $('[data-fraga="typ"]'), () => { $(`[name="lhr-typ"][value="${st.f.type}"]`).checked = true; })
  ));

  const visaFel = (text) => {
    felRad.textContent = text;
    felRad.scrollIntoView({ block: "nearest" });
  };

  vy.addEventListener("submit", (e) => {
    e.preventDefault();
    const k = kontrollera(st.f, st.omraden?.geoOmraden);
    if (!k.ok) return visaFel(k.fel);
    if (!facitAndras(original, st.f, st.omraden?.geoOmraden)) return spara();
    bekrafta(svarplats, { text: `${FACIT_VARNING} Spara ändå?`, knapp: "Spara och börja om från noll", tabort: false, onJa: spara });
  });

  async function spara() {
    const sparaKnapp = $('[data-act="spara"]');
    sparaKnapp.disabled = true;
    sparaKnapp.textContent = "Sparar…";
    try {
      const svar = await sparaPack(tillIndata(st.f), { kopieraFran: st.f.sparad ? null : st.f.kopieraFran });
      const klasstext = klassText(st.f.classIds, klasser);
      const delad = st.f.classIds.length ? `Eleverna i ${esc(klasstext)} ser området.` : "Ingen klass ser området ännu.";
      let toppText = "";
      if (topplistaAndras(original, st.f)) {
        try {
          await sattTopplista(svar.id, st.f.leaderboard);
          toppText = ` ${esc(topplistaKvitto(st.f.leaderboard, klasstext))}`;
        } catch (err) {
          toppText = `</div><div class="msg error">Området sparades, men topplistan kunde inte ${st.f.leaderboard ? "slås på" : "stängas av"}: ${esc(err?.message || "okänt fel")} Försök igen.`;
        }
      }
      slappVakt();
      flash = {
        id: svar.id,
        html: `<div class="msg ok">Sparat! ${svar.nollstalld ? "Rekorden och topplistan började om från noll." : delad}${toppText}</div>`,
      };
      const hash = `${HASH}&vy=ny&id=${encodeURIComponent(svar.id)}`;
      history.replaceState(history.state, "", hash);
      await vyn.byt(() => renderRedigera(ctx, host, { id: svar.id }));
      if (!harFokus()) fokusNara([host.querySelector(".lhr-msg")].filter(Boolean)); // knappen är borta: läs beskedet
    } catch (err) {
      sparaKnapp.disabled = false;
      sparaKnapp.textContent = "Spara";
      visaFel(err?.message || "Något gick fel – inget sparades.");
      if (!harFokus()) sparaKnapp.focus();
    }
  }

  const tillMina = () => {
    slappVakt();
    ctx.go(`${HASH}&vy=mina`);
  };
  $('[data-act="avbryt"]').addEventListener("click", () => {
    if (bild() === sparadBild) return tillMina();
    bekrafta(svarplats, { text: LAMNA_TEXT, knapp: "Lämna utan att spara", tabort: false, onJa: tillMina });
  });
  $('[data-act="prov"]')?.addEventListener("click", () => ctx.go(`${HASH}&prov=${encodeURIComponent(f.id)}&fran=mina`));
  $('[data-act="kopia"]')?.addEventListener("click", () => ctx.go(`${HASH}&vy=ny&kopia=${encodeURIComponent(f.id)}`));
  $('[data-act="radera"]')?.addEventListener("click", () => {
    bekrafta(svarplats, { text: raderaText({ title: original?.title, leaderboard: original?.leaderboard === true }), knapp: "Radera området", onJa: async () => {
      await raderaPack(f.id);
      tillMina();
    } });
  });

  const vyn = bytbarVy(() => { // efter en sparning ritas formuläret om
    dod = true;
    st.kartval?.destroy();
    st.kartval = null;
  });
  host.replaceChildren(vy);
  ritaFragorna();
  if (!f.sparad && !f.kopiaAv) $('[data-k="title"]').focus();
  return { destroy: vyn.destroy };
}
