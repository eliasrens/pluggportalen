// ============================================================================
// Pluggporten – Shoppen
// Eleven köper saker för pluggcoins. Alla köp går via callablen butikKop (#854,
// src/butik-kop.js, laddas lazy): servern tar priset ur katalogen och drar coins
// och lägger till saken i samma transaktion (inga negativa saldon, inga dubbelköp;
// dubbelklick låser dessutom knappen).
// ============================================================================

import * as data from "./data.js";
import { app, el, go, loading, renderTopbar, pageError, flash } from "./ui.js";
import { animalsFromData } from "./data-animals.js";
import { CATEGORIES, MOBLER_UNDERGRUPPER, SHOP_ITEMS, getItem, itemsInCategory, isConsumable, isAnimalItem, isFarmAnimalItem, isFarmUpgradeItem, isGardenItem, isMultiItem, isMysteryBox, isSeedItem } from "./shop-items.js";
import { runMysteryBox } from "./pages-shop-mystery.js";
import { wearableSvg } from "./art-wearables.js";
import { itemSvg, categorySvg, loadCollectionArt } from "./art-items.js";
import { coinIcon } from "./icons.js";
import { GARDEN_SYNS } from "./gard-syns.js";

// --- "🌾 Baksidan"-fliken (#358) --------------------------------------------
// Ren UI-GRUPPERING: samlar allt gård/trädgård-relaterat i en egen flik. Items
// behåller sina category-fält (köp/placering beror på dem); flik-tillhörigheten
// avgörs av predikaten nedan. Sektionerna är disjunkta (varje sak matchar exakt
// en); den tömda trädgårds-fliken försvinner ur flikraden (tomma visas ej).
// OBS: mysterymaten (äpplet, category "mat") ligger INTE här – den är mat till
// mysterydjuren INOMHUS och har en egen topp-flik "Djurmat" i shoppen.
const BAKSIDAN_TAB = { id: "baksidan", ...(GARDEN_SYNS
  ? { name: "Baksidan", emoji: "🌾", hint: "Allt till gården och trädgården bakom ditt hus – frön, djur, pynt och uppgraderingar." }
  : { name: "Trädgård", emoji: "🌳", hint: "Pynta trädgården runt ditt hus. Här finns också djur som kan bo i ditt rum." }) };
// id:t är stabilt (för att minnas vald sub-flik i localStorage, #364); rubrik
// visas som sub-flik-etikett. `gard` = säljs bara när gården syns (#1027).
const BAKSIDAN_SEKTIONER = [
  { id: "odling", gard: true, rubrik: "🌱 Odling", match: (it) => isSeedItem(it.id) },
  { id: "bondgardsdjur", rubrik: "🐴 Bondgårdsdjur", match: (it) => isFarmAnimalItem(it.id) },
  { id: "tradgard", rubrik: "🌳 Trädgård & pynt", match: (it) => isGardenItem(it.id) && !isSeedItem(it.id) && !isFarmUpgradeItem(it.id) },
  { id: "uppgraderingar", gard: true, rubrik: "⬆️ Uppgraderingar", match: (it) => isFarmUpgradeItem(it.id) },
  // Lada-skins (#353) har category "hus" men väljs på gården (🛖 Ny lada).
  { id: "lada", gard: true, rubrik: "🛖 Lada-typer", match: (it) => !!it.barnSkin },
];

// "🏛️ Klasscentrum"-fliken (#488): klassens crowdfunding. ALLT UI bor i den
// dynamiska klasscenter/kc-shop-vy.js (#271) – här bara flik + import() + stopp.
const KC_TAB = { id: "klasscentrum", name: "Klasscentrum", emoji: "🏛️" };

/** Hör saken hemma i Baksidan-fliken (och ska bort ur sin vanliga flik)? */
function isBaksidanItem(it) {
  return BAKSIDAN_SEKTIONER.some((s) => s.match(it));
}

/** Varorna i en vanlig kategoriflik: Baksidan-sakerna är lyfta UR den. */
function itemsInTab(catId) {
  return itemsInCategory(catId).filter((it) => !isBaksidanItem(it));
}

/** Baksidans sektioner med varor (tomma får ingen sub-flik); samlingsvaror (#692) bor i sin flik. */
function baksidanSektioner() {
  return BAKSIDAN_SEKTIONER.filter((s) => GARDEN_SYNS || !s.gard)
    .map((s) => ({ id: s.id, rubrik: s.rubrik, items: SHOP_ITEMS.filter((it) => !it.mysteryOnly && !it.collection && s.match(it)) }))
    .filter((s) => s.items.length > 0);
}

/** Möbelflikens sub-flikar (#922, Mat #925): alla, även tomma; en möbel utan giltig `undergrupp` hamnar i sista. */
function moblerSektioner() {
  const sista = MOBLER_UNDERGRUPPER[MOBLER_UNDERGRUPPER.length - 1].id;
  const grupp = (it) => (MOBLER_UNDERGRUPPER.some((g) => g.id === it.undergrupp) ? it.undergrupp : sista);
  const varor = itemsInTab("mobler");
  return MOBLER_UNDERGRUPPER.map((g) => ({ ...g, items: varor.filter((it) => grupp(it) === g.id) }));
}

export async function pageElevShop() {
  if (!data.isLoggedIn()) return go("#/elev");
  loading();
  await renderTopbar();

  // Säsongen, samlingsflikarna (🎃 Halloween #692, 🎄 Jul #910) och samlingskonsten
  // laddas lazy (#271), parallellt med elevdatan. Misslyckas de syns butiken som förut.
  let sd, season, samlingar;
  try {
    [sd, season, samlingar] = await Promise.all([
      data.getStudentData(),
      import("./season.js").catch(() => null),
      import("./butik-samlingar.js").then((m) => m.SAMLINGAR, () => []),
      loadCollectionArt(),
    ]);
  } catch (err) {
    return pageError("Kunde inte ladda shoppen", err);
  }

  // Lokalt tillstånd som speglar Firestore. Uppdateras vid varje köp.
  const state = {
    coins: sd.coins || 0,
    owned: new Set(sd.ownedItems || []), // binärt "ägd" (single-kategorier & legacy)
    ownedCounts: { ...(sd.ownedCounts || {}) }, // antal per multi-sak (möbler/dekor)
    appleCount: sd.appleCount || 0, // förbrukningsvara: antal, inte "ägd"
    // Vanliga djur (roomAnimals) resp. bondgårdsdjur (#330, farm.animals) tillåter
    // flera exemplar per art → vi räknar antal per art.
    animalCounts: countAnimalsByArt(animalsFromData(sd)),
    farmAnimalCounts: countAnimalsByArt(data.farmFromData(sd).animals),
    // Gårds-uppgraderingarnas nivåer (#333): sparade fält i farm (aldrig
    // ownedItems) – korten härleder "Köpt"/"🔒 nästa nivå" härifrån.
    farmLevels: farmLevelsFrom(data.farmFromData(sd)),
  };

  const view = el(`<div>
    <div id="katalog"></div>
  </div>`);

  const katalog = view.querySelector("#katalog");

  // Flikar = kategorier med köpbara varor i CATEGORIES-ordning (mysteryboxen sist);
  // Baksidan (#358) tar trädgårdens plats. Samlingsflikarna (🎃 Halloween #692,
  // 🎄 Jul #910) ligger först men BARA medan sitt tillägg är på – räknas om vid
  // varje ritning (onSeasonChange).
  const samlingPa = (s) => !!(season && s && season.isTillaggActive(s.tillagg));
  const samling = (id) => samlingar.find((s) => s.samling === id) || null;
  function byggFlikar() {
    const flikar = samlingar.filter(samlingPa).map((s) => s.flik);
    for (const cat of CATEGORIES) {
      if (cat.id === "tradgard") flikar.push(BAKSIDAN_TAB);
      if (cat.id === "mystery") flikar.push(KC_TAB);
      if (itemsInTab(cat.id).length > 0) flikar.push(cat);
    }
    return flikar;
  }
  let tabCats = byggFlikar();

  // Aktiv flik minns i localStorage (tåligt om storage saknas/är blockerad).
  // Default: första kategorin med varor.
  let activeCat = readSavedCat(tabCats) || (tabCats[0] && tabCats[0].id) || null;

  // Aktiv sub-flik per flik med sub-flikar (Baksidan #364, samlingarna #692, möblerna #922). Rå-
  // läses; giltigheten avgörs i renderKatalog (default: första med varor).
  const activeSub = Object.fromEntries([BAKSIDAN_TAB.id, "mobler", ...samlingar.map((s) => s.samling)].map((id) => [id, readLS(subKey(id))]));
  let kcStopp = null; // Klasscentrum-flikens realtidsprenumeration (#488)

  // Rita flikraden + den aktiva kategorins varor. Anropas om vid varje köp så
  // knapparnas läge ("köp" / "har inte råd" / "köpt") alltid stämmer med saldot,
  // och vid flikbyte (ingen sidladdning – bara listan byts).
  function renderKatalog() {
    if (kcStopp) kcStopp = void kcStopp();
    tabCats = byggFlikar();
    const cat = tabCats.find((c) => c.id === activeCat) || tabCats[0];
    if (!cat) {
      katalog.replaceChildren(el(`<p class="hint">Shoppen är tom just nu.</p>`));
      return;
    }
    activeCat = cat.id;

    const tabs = tabCats
      .map((c) => {
        const ico = categorySvg(c.id);
        const label = ico
          ? `<span class="cat-ico">${ico}</span>`
          : `<span class="shop-tab-emoji">${c.emoji}</span>`;
        const on = c.id === cat.id;
        return `<button type="button" class="shop-tab${on ? " active" : ""}"
          role="tab" aria-selected="${on ? "true" : "false"}" data-cat="${c.id}">
          ${label}<span class="shop-tab-namn">${c.name}</span>
        </button>`;
      })
      .join("");

    // Baksidan (#358), möblerna (#922) och samlingarna (#692) navigeras med sub-flikar
    // (#364), bara den aktivas kort visas. Övriga flikar = ett grid.
    let varor;
    const sektioner = cat.id === BAKSIDAN_TAB.id ? baksidanSektioner()
      : cat.id === "mobler" ? moblerSektioner() : samling(cat.id)?.sektioner() || null;
    if (sektioner) {
      const aktiv = sektioner.find((s) => s.id === activeSub[cat.id]) || sektioner[0];
      activeSub[cat.id] = aktiv ? aktiv.id : null;
      const subtabs = sektioner
        .map((s) => {
          const on = aktiv && s.id === aktiv.id;
          return `<button type="button" class="shop-subtab${on ? " active" : ""}"
            role="tab" aria-selected="${on ? "true" : "false"}" data-sub="${s.id}">${s.rubrik}</button>`;
        })
        .join("");
      const cards = aktiv?.items.map((it) => shopCardHtml(it, state)).join("") || `<p class="hint">Inga saker här ännu.</p>`;
      varor = `<div class="shop-subtabs" role="tablist">${subtabs}</div>
        <div class="shop-grid">${cards}</div>`;
    } else if (cat.id === KC_TAB.id) {
      varor = `<div class="kc-shop"></div>`;
    } else {
      const cards = itemsInTab(cat.id).map((it) => shopCardHtml(it, state)).join("");
      varor = `<div class="shop-grid">${cards}</div>`;
    }
    const hint = cat.hint ? `<p class="hint shop-cat-hint">${cat.hint}</p>` : "";

    katalog.replaceChildren(
      el(`<div>
        <div class="shop-tabs" role="tablist">${tabs}</div>
        <section class="shop-cat" role="tabpanel">
          ${hint}
          ${varor}
        </section>
      </div>`)
    );
    const kcYta = katalog.querySelector(".kc-shop");
    if (kcYta) import("./klasscenter/kc-shop-vy.js").then((m) => {
      if (kcYta.isConnected) kcStopp = m.mountKcShop(kcYta, { coins: state.coins, flash,
        onCoins: (c) => { state.coins = c; renderTopbar(); } });
    }).catch((err) => pageError("Kunde inte ladda Klasscentrum", err));
  }

  renderKatalog();
  // Ett tillägg av/på eller slutdatumet passerat (#692, #910) → rita om utan omladdning.
  const stoppSasong = season?.onSeasonChange(() => (katalog.isConnected ? renderKatalog() : stoppSasong()));

  // Flik- och sub-flikbyte (delegerat, ingen sidladdning). Huvudflik → byt
  // kategori; sub-flik (#364) → byt sektion i aktiva fliken. Klasserna .shop-tab/
  // .shop-subtab/.buy-btn är disjunkta, så köp-listenern nedan är opåverkad.
  katalog.addEventListener("click", (e) => {
    const tab = e.target.closest(".shop-tab");
    if (tab) {
      const id = tab.dataset.cat;
      if (!id || id === activeCat) return;
      activeCat = id;
      writeLS(ACTIVE_CAT_KEY, id);
      renderKatalog();
      return;
    }
    const sub = e.target.closest(".shop-subtab");
    if (!sub) return;
    const id = sub.dataset.sub;
    if (!id || id === activeSub[activeCat]) return;
    activeSub[activeCat] = id;
    writeLS(subKey(activeCat), id);
    renderKatalog();
  });

  // Ett köp-klick (delegerat). Knappen låses direkt så dubbelklick inte kan
  // trigga två köp; buyItem() i datamodulen är dessutom en transaktion.
  katalog.addEventListener("click", async (e) => {
    const btn = e.target.closest(".buy-btn");
    if (!btn || btn.disabled) return;
    const id = btn.dataset.id;
    const item = getItem(id);
    // Förbrukningsvaror (äpplen), multi-saker (möbler/dekor) och vanliga djur kan
    // köpas hur många gånger som helst; single-saker bara om de inte redan ägs.
    if (!item || item.comingSoon) return;
    // Säsongsvaror (#692) säljs bara medan samlingen är öppen (fliken kan ha hängt kvar).
    if (item.collection && !samlingPa(samling(item.collection))) {
      renderKatalog();
      return flash(samling(item.collection)?.slutText || "Varan säljs inte just nu.", true);
    }

    // Mysterybox: köp & öppna → reveal-flöde (pages-shop-mystery.js). Boxen kan
    // köpas hur många gånger som helst; den lottade saken sparas i ownedItems.
    if (isMysteryBox(id)) {
      btn.disabled = true;
      btn.textContent = "Öppnar…";
      try {
        const res = await runMysteryBox({ id: item.id });
        if (res.ok) {
          state.coins = res.coins;
          if (res.owned) state.owned = new Set(res.owned);
          renderKatalog();
          await renderTopbar();
        } else {
          renderKatalog();
          flash(nekadText(res, "Du har inte råd med en mysterybox just nu."), true);
        }
      } catch (err) {
        renderKatalog();
        flash("Något gick fel när boxen öppnades: " + err.message, true);
      }
      return;
    }

    const rebuyable = isConsumable(id) || isMultiItem(id) || isAnimalItem(id) || isFarmAnimalItem(id);
    if (!rebuyable && state.owned.has(id)) return;

    btn.disabled = true;
    btn.textContent = "Köper…";
    try {
      // Ägg (även Halloween-djurens pumpaägg), värmelampa, äpplen, djur, gårdsdjur,
      // gårdsuppgraderingar och vanliga varor: samma callable, bara varans id (#854).
      const { kop } = await import("./butik-kop.js");
      const res = await kop(item.id);
      state.coins = res.coins;
      if (res.owned) state.owned = new Set(res.owned);
      if (res.counts) state.ownedCounts = { ...res.counts };
      if (res.animals) state.animalCounts = countAnimalsByArt(res.animals);
      if (res.farm) {
        state.farmAnimalCounts = countAnimalsByArt(res.farm.animals);
        state.farmLevels = farmLevelsFrom(res.farm);
      }
      if (typeof res.appleCount === "number") state.appleCount = res.appleCount;
      renderKatalog();
      if (res.ok) {
        await renderTopbar(); // uppdatera saldot i sidhuvudet
        // Köpbekräftelsen per sorts sak bor i pages-shop-kopt.js (laddas lazy).
        import("./pages-shop-kopt.js").then((m) => flash(m.kopMeddelande(item, state)), () => flash(`Du köpte ${item.name}!`));
      } else {
        // Täcker inte (t.ex. saldot ändrat i en annan flik) – eller servern säljer den inte nu.
        flash(nekadText(res, "Du har inte råd med den just nu."), true);
      }
    } catch (err) {
      renderKatalog();
      flash("Något gick fel vid köpet: " + err.message, true);
    }
  });

  app.replaceChildren(view);
}

// Nycklar som minns senast valda flik + sub-flik (#364, #692) mellan besök
// ("pp:shop:baksidanFlik", "pp:shop:moblerFlik", "pp:shop:halloweenFlik", "pp:shop:julFlik").
const ACTIVE_CAT_KEY = "pp:shop:aktivFlik";
const subKey = (flikId) => `pp:shop:${flikId}Flik`;

/** localStorage-läsning (tålig om storage saknas/är blockerad → null). */
function readLS(key) {
  try { return localStorage.getItem(key) || null; } catch (_) { return null; }
}

/** localStorage-skrivning (tålig; valet lever annars kvar i minnet). */
function writeLS(key, val) {
  try { localStorage.setItem(key, val); } catch (_) { /* ignorera */ }
}

/** Sparad aktiv flik, men bara om den fortfarande finns bland flikarna. */
function readSavedCat(tabCats) {
  const id = readLS(ACTIVE_CAT_KEY);
  if (id && tabCats.some((c) => c.id === id)) return id;
  if (id === "tradgard") return "baksidan"; // #358: trädgårds-varorna bor i Baksidan
  return null;
}

/** Text för ett nekat köp (#854): serverns skäl när varan inte säljs (t.ex. säsongen
 * stängde medan butiken var öppen), annars standardtexten om saldot. */
function nekadText(res, standard) {
  return res && typeof res.error === "string" && /säljs inte|finns inte/.test(res.error) ? res.error : standard;
}

/** Antal djur per art ur animalsFromData / farm.animals (#330): { [art]: n }. */
function countAnimalsByArt(animals) {
  const counts = {};
  for (const a of animals || []) counts[a.id] = (counts[a.id] || 0) + 1;
  return counts;
}

/** Gårds-nivåerna ur ett farm-objekt (#333): { garden, barn }. */
function farmLevelsFrom(farm) {
  return { garden: farm.gardenTier, barn: farm.barnLevel };
}

/** HTML för ett shop-kort, med rätt knappläge utifrån ägande/saldo. */
function shopCardHtml(it, state) {
  const consumable = isConsumable(it.id);
  const multi = isMultiItem(it.id); // möbler/dekor – flera exemplar tillåts
  const animal = isAnimalItem(it.id); // vanliga djur – flera exemplar tillåts
  const farmAnimal = isFarmAnimalItem(it.id); // bondgårdsdjur (#330) – också flera
  const box = isMysteryBox(it.id); // mysteryboxen – öppnas hur många gånger som helst
  // Rebuyable köps alltid igen; övriga single-saker (kläder/hus/…) blockeras
  // som "Köpt" när de ägs.
  const rebuyable = consumable || multi || animal || farmAnimal || box;
  // Gårds-uppgraderingar (#333): "Köpt"/låst härleds ur nivå-fältet (farm.
  // gardenTier/barnLevel via state.farmLevels), aldrig ownedItems – och nästa
  // nivå är låst tills föregående är köpt (de köps i ordning).
  const upLevel = it.farmUpgrade
    ? (it.farmUpgrade === "garden" ? state.farmLevels.garden : state.farmLevels.barn)
    : 0;
  const upLocked = !!it.farmUpgrade && it.upgradeLevel > upLevel + 1;
  const owned = (!rebuyable && state.owned.has(it.id)) || (!!it.farmUpgrade && upLevel >= it.upgradeLevel);
  const affordable = state.coins >= it.price;
  // Priset sitter numera PÅ köp-knappen (eget chip) i stället för på en egen rad.
  const pris = `<span class="buy-pris">${coinIcon(15)} ${it.price}</span>`;
  let btn;
  if (it.comingSoon) {
    btn = `<button class="buy-btn nej" disabled title="Snart kläcks nya vänner här!">🔒 Kommer snart</button>`;
  } else if (upLocked) {
    btn = `<button class="buy-btn nej" disabled title="Köp föregående uppgradering först">🔒 ${pris}</button>`;
  } else if (owned) {
    btn = `<button class="buy-btn kopt" disabled>✓ Köpt</button>`;
  } else if (!affordable) {
    btn = `<button class="buy-btn nej" disabled title="Du behöver ${it.price - state.coins} coins till">${pris}</button>`;
  } else {
    btn = `<button class="buy-btn" data-id="${it.id}"><span class="buy-text">${box ? "Öppna 🎁" : "Köp"}</span>${pris}</button>`;
  }
  // Kläder ritas av art-wearables.js, övriga rums-saker av art-items.js.
  // emoji-fältet är kvar som ofarlig fallback om konst saknas.
  const bild =
    (it.category === "klader" ? wearableSvg(it.id) : itemSvg(it.id)) || it.emoji;
  // Rebuyable-saker visar hur många man redan äger i stället för "Köpt".
  // Mysteryboxen (en handling) har ingen antal-rad; rummen vilket rum köpet blir/är (#926).
  let have = 0;
  if (consumable) have = state.appleCount;
  else if (animal) have = state.animalCounts[it.id] || 0;
  else if (farmAnimal) have = state.farmAnimalCounts[it.id] || 0;
  else if (multi) have = data.ownedCount({ ownedCounts: state.ownedCounts, ownedItems: [...state.owned] }, it.id);
  const antal = rebuyable && !box ? `<div class="shop-antal">Du har: ${have} st</div>` : it.roomUpgrade ? `<div class="shop-antal">${data.roomUpgradeLabel([...state.owned], it.id)}</div>` : "";
  return `<div class="shop-card${owned ? " is-owned" : ""}">
    <div class="shop-emoji">${bild}</div>
    <div class="shop-namn">${it.name}</div>
    ${antal}
    ${btn}
  </div>`;
}
