// ============================================================================
// Pluggporten – Klasskamratens rum (#/elev/klasskamrat?id=<studentId>)
// ----------------------------------------------------------------------------
// En LÄS-ENDAST vy av en annan elevs rum: deras utplacerade saker + figur. Ingen
// redigering – ingen drag/drop, ingen låda, ingen 🗑️. Öppnas genom att klicka
// på en klasskamrats hus i klassbyn (#/elev/by).
//
// Hos en kamrat i den egna klassen går besökaren runt i 3D-rummet (#1020,
// rum3d/besok-sida.js, visaBesok3d nedan). Besök från en grannby (?klass=…) har
// kvar 2D-vyn.
//
// Vi läser BARA andras data (getStudentData/getRoom för den andra eleven) och
// skriver aldrig. Rummets scen återanvänder .room-stage/.room-item-stilarna, men
// utan interaktiva knappar/dragging.
//
// Additivt tillägg – håll separat för enkel rebase.
// ============================================================================

import * as data from "./data.js";
import { avatarMarkup, DEFAULT_AVATAR, avatarName } from "./avatars.js";
import { app, el, go, loading, pageError, getParams, clamp } from "./ui.js";
import { getItem, isWearable, isFlatItem, itemIdFromKey } from "./shop-items.js";
import { itemSvg, itemSize, itemRiktning, riktningsFalt, loadCollectionArt } from "./art-items.js";
import { roomBackdropHtml, windowItemHtml, WINDOW_DEFAULT } from "./art-room.js";
import { getPalette } from "./room-palettes.js";
import { petsFromData } from "./data-pet.js";
import { petReadonlyNode } from "./pages-rum-pets.js";
import { animalsFromData } from "./data-animals.js";
import { farmFromData, homeRoomFor } from "./farm-core.js";
import { mountRumVaxlare } from "./varld-rum-vaxlare.js";
import { rumRam, ramLeft, applyRam, arSmalRam } from "./rum-promenad-golv.js";
import { possessiv } from "./text-format.js";
import { classmateIds } from "./klass-membership.js";
import { visar } from "./gamemode-visibility.js";

/** Minimal HTML-escape för elevnamn som kommer från Firestore. */
function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])
  );
}

/**
 * Sant när ett fel beror på att Firestore NEKADE läsningen (behörighet). Det är
 * INTE ett äkta fel – det betyder att kamraten har låst sitt hus (husLast==true
 * gör att sharesClass-grenen i firestore.rules inte matchar) → vi visar den
 * vänliga låst-vyn i stället för den generiska felrutan.
 */
function isPermissionDenied(err) {
  return (
    err?.code === "permission-denied" ||
    /Missing or insufficient permissions/i.test(err?.message || "")
  );
}

/**
 * Bygger och monterar den vänliga "🔒 Låst"-vyn (samma markup/klass som husLast-
 * tillståndet). Återanvänds både när vi VET att huset är låst (husLast i datan)
 * och när servern nekar läsningen (permission-denied → vi kan inte se datan men
 * vet att det beror på låset). rubrik/text hålls vänliga; ingen redirect.
 */
function showLocked(heading, body, back = { href: "#/elev/by", label: "Till klassbyn" }) {
  const locked = el(`<div>
    <a class="back-link" id="back">← ${back.label}</a>
    <div class="panel center klasskamrat-last">
      <div class="klasskamrat-last-ikon" aria-hidden="true">🔒</div>
      <h1>${heading}</h1>
      <p class="hint">${body}</p>
      <button class="btn ghost" id="to-klass">🏘️ ${back.label}</button>
    </div>
  </div>`);
  locked.querySelector("#back").addEventListener("click", () => go(back.href));
  locked.querySelector("#to-klass").addEventListener("click", () => go(back.href));
  app.replaceChildren(locked);
}

/**
 * Besöket i 3D (#1020): husvärldens scen med kamratens rum. `namn` är ren text här och
 * sätts med textContent. Besökarens figur tas ur det som redan är läst om hen själv, så att
 * besöket inte läser den en gång till. Bara efter en omladdning på den här adressen saknas det.
 * Alla läsningar görs här: besok-sida.js får det den ska visa.
 */
async function visaBesok3d({ otherId, sd, namn, back, kvar }) {
  const jag = data.minSenasteData() ?? await data.getStudentData().catch(() => null) ?? {};
  let mod, pokaler;
  try {
    [mod, pokaler] = await Promise.all([import("./rum3d/besok-sida.js"), import("./rum3d/rum-pokaler.js")]);
  } catch (err) {
    return kvar() ? pageError("Kunde inte ladda rummet", err) : undefined;
  }
  if (!kvar()) return;
  const view = el(`<div>
    <div class="varld-stage rum3d-hemma-hos" data-niva="rum">
      <div class="varld-lager room-stage varld-rum" id="rum-lager"></div>
      <div class="varld-ui">
        <div class="varld-ui-topp">
          <button class="varld-knapp" id="ut-btn">← <span>${back.label}</span></button>
          <div class="varld-titel rum3d-titel" id="rum-titel"></div>
        </div>
      </div>
      <div class="rum3d-vard">
        <div class="klasskamrat-figur">${avatarMarkup(sd.avatarId || DEFAULT_AVATAR, sd.avatarItems || [])}</div>
        <h1 id="vardens-namn"></h1>
      </div>
    </div>
  </div>`);
  view.querySelector("#vardens-namn").textContent = namn;
  view.querySelector("#ut-btn").addEventListener("click", () => go(back.href));
  document.body.classList.add("varld-lage"); // hela ytan, som eget rum. Routern tar bort den på nästa sida
  app.replaceChildren(view);
  mod.oppnaBesok({
    lager: view.querySelector("#rum-lager"), titel: view.querySelector("#rum-titel"),
    hem: { sd, namn, hamtaPokaler: () => pokaler.hamtaPokaler({ sd }, otherId) },
    avatar: { avatarId: jag.avatarId || DEFAULT_AVATAR, avatarItems: jag.avatarItems || [] },
  });
}

let senaste = 0; // vilket anrop av sidan som är det senaste

export async function pageElevKlasskamrat() {
  if (!data.isLoggedIn()) return go("#/elev");

  // Läsningarna kan dröja. Har eleven gått till en annan sida under tiden, eller gått ut och in
  // hos samma kamrat, ritar den här inget.
  const adress = window.location.hash, nr = ++senaste;
  const kvar = () => nr === senaste && window.location.hash === adress;

  const otherId = getParams().id;
  if (!otherId) return go("#/elev/by");

  // Cross-class-besök (#114): klick i en GRANNBY bär klassens id i ?klass=…, så
  // "tillbaka" landar i grannbyn (deras by), inte den egna klassbyn. Utan klass
  // (klick i egna byn) → tillbaka till egna byn som förr, även när grannbyarna
  // inte visas (MELLAN_KLASSER, gamemode-visibility.js).
  const fromKlass = visar("grannbyar") ? getParams().klass : null;
  const back = fromKlass
    ? { href: `#/elev/grannby?id=${encodeURIComponent(fromKlass)}`, label: "Till klassens by" }
    : { href: "#/elev/by", label: "Till klassbyn" };

  // Säkerhetsnät: den egna profilen redigeras i det riktiga rummet.
  const meId = data.currentStudentId();
  if (otherId === meId) return go("#/elev/rum");

  loading("Kikar in i hemmet…");

  // Besök i andra klasser visas inte: gamla länkar dit landar i egna byn.
  if (!visar("besok")) {
    const klasser = await data.getClasses().catch(() => []);
    if (!kvar()) return;
    if (!classmateIds(meId, klasser).includes(otherId)) return go("#/elev/by");
  }

  let sd;
  let student;
  try {
    // Endast LÄSNING av den andra elevens data. Hämta bara DEN eleven per
    // dokument (getStudent) – en elev får inte lista hela students-kollektionen,
    // bara läsa klasskamrater i samma klass (se firestore.rules sharesClass).
    const [sdRes, studentRes] = await Promise.all([
      data.getStudentData(otherId),
      data.getStudent(otherId).catch(() => null),
      loadCollectionArt(), // säsongssamlingarnas konst (#692, lazy)
    ]);
    sd = sdRes;
    student = studentRes;
  } catch (err) {
    // Nekad läsning (permission-denied) = kamraten har låst sitt hus (husLast).
    // Det är INTE ett äkta fel: visa den vänliga låst-vyn i stället för den
    // generiska felrutan, och kasta INTE ut användaren. Detta är en säkerhets-
    // fallback – normalt fångas låset redan i byn (pages-varld.js) och man
    // navigerar aldrig hit till ett låst hus.
    if (isPermissionDenied(err)) {
      // Vi kan inte läsa studentData, men elevens namn ligger i students-
      // kollektionen (egen regel) – hämta det för en personlig text om möjligt.
      const s = await data.getStudent(otherId).catch(() => null);
      if (!kvar()) return;
      const who = esc(s?.namn || s?.username || "");
      showLocked(
        "Dörren verkar vara låst 🔒",
        who
          ? `${possessiv(who)} hus är låst, kika in en annan gång! 🙂`
          : "Huset är låst just nu, kika in en annan gång! 🙂",
        back
      );
      return;
    }
    return kvar() ? pageError("Kunde inte ladda rummet", err) : undefined;
  }
  if (!kvar()) return;

  const rentNamn = student?.namn || student?.username || sd.namn || avatarName(sd.avatarId || DEFAULT_AVATAR);
  const namn = esc(rentNamn);

  // Huslås: har kamraten låst sitt hus visar vi ett "🔒 Låst"-tillstånd i
  // stället för rummets innehåll (samma husLast-fält som toggeln i by-vyn skriver;
  // isHouseLocked är den delade hjälparen så sub-issue #34 kan återanvända exakt
  // samma lås). Husets exteriör i byn påverkas inte – bara den inre läs-vyn.
  if (data.isHouseLocked(sd)) {
    showLocked(
      `${possessiv(namn)} hus är låst`,
      `${namn} har låst sitt hus, så rummet är privat just nu. Kika in en annan gång! 🙂`,
      back
    );
    return;
  }

  if (!fromKlass) return visaBesok3d({ otherId, sd, namn: String(rentNamn), back, kvar });

  const owned = sd.ownedItems || [];
  const equipped = sd.avatarItems || [];

  // Kamratens rum (flerrums-stödet, issue #34): 0-indexerad logisk lista där
  // rum 0 = det gamla studentData.room. Vi låter läsaren BLÄDDRA mellan rummen
  // (dörrar + rumslista, samma UI som eget rum) men allt är läs-läge.
  const rooms = data.getRooms(sd);
  const roomCount = rooms.length;
  let curRoom = 0;

  // Kompisens djur (READ-ONLY): mystery-djuren + vanliga djuren, var och ett i
  // sitt rum (#698: farm.placedAnimals "room:N", ingen post = rum 1) – precis
  // som i elevens eget rum. Byggs en gång och läggs in ovanpå möblerna.
  // Ett djur i ett litet rum (#926) står innanför rummets ram (rumRam).
  const farm = farmFromData(sd);
  const ramI = (rum) => rumRam(rooms[rum]?.storlek);
  const djurNodes = [
    ...petsFromData(sd).map((pet) => [pet.id, petReadonlyNode(pet), pet.pos]),
    ...animalsFromData(sd).map((a) => [a.uid, animalReadonlyNode(a), a.pos]),
  ].filter(([, node]) => node).map(([id, node, pos]) => {
    const room = homeRoomFor(farm, id, roomCount) ?? 0;
    const ram = ramI(room);
    if (arSmalRam(ram)) node.style.left = `${clamp(pos?.x ?? 50, ram.l + 8, ram.r - 8)}%`;
    return { node, room };
  });
  const djurI = (rum) => djurNodes.filter((d) => d.room === rum).map((d) => d.node);

  const view = el(`<div>
    <a class="back-link" id="back">← ${back.label}</a>
    <div class="panel center">
      <div class="klasskamrat-figur">${avatarMarkup(sd.avatarId || DEFAULT_AVATAR, equipped)}</div>
      <h1>${possessiv(namn)} rum 🛏️</h1>
      <p class="hint">Du tittar in i ${possessiv(namn)} ${roomCount > 1 ? "hem – bläddra mellan rummen via dörrarna eller rumslistan" : "rum"}. Det här är bara en titt – du kan inte ändra något här. 👀</p>
    </div>

    <div class="room-stage readonly" id="stage"></div>

    <div class="center">
      <button class="btn ghost" id="to-klass">🏘️ ${back.label}</button>
    </div>
  </div>`);

  const stage = view.querySelector("#stage");

  // Rums-växlaren (läs-läge): samma dörrar/rumslista som eget rum, men klicket
  // bläddrar bara (inga skrivningar). Bara i flerrums-hem.
  const vaxlare = roomCount > 1
    ? mountRumVaxlare({
        count: roomCount,
        getCurrent: () => curRoom,
        onPick: (i) => {
          curRoom = clamp(i, 0, roomCount - 1);
          renderRoomStage();
        },
        getRam: () => ramI(curRoom),
      })
    : null;

  // Kamratens Kartmästare-pokaler (Hitta rätt! #610) – ritas ur pokaldokumentet
  // (hr-pokal-rum.js, dynamiskt) där kamraten ställt dem; läsläge, ingen städning.
  let hrPokaler = new Map();
  let hrPokalMod = null;

  // Rita ett givet rum i #stage (bakgrund + fönster + möbler + ev. djur).
  function renderRoomStage() {
    const room = rooms[curRoom];
    const pal = getPalette(room.paletteId); // rum 0:s palett = husets; extra rum egen
    stage.style.setProperty("--rum-wall", pal.wall);
    stage.style.setProperty("--rum-wall2", pal.wall2);
    // Litet rum (#926): husväggen på sidorna och allt hålls innanför ramen.
    const ram = ramI(curRoom);
    applyRam(stage, ram);

    // Behåll bara placeringar för saker eleven fortfarande äger och som hör
    // hemma i rummet (inte kläder). Positioner i procent (0–100).
    // Nyckeln kan vara "<id>#<n>" (extra exemplar av samma möbel/dekor) – härled
    // sak-id:t med itemIdFromKey. owned räcker som "äger minst ett" här (läs-läge).
    const placements = {};
    for (const [key, pos] of Object.entries(room.placements || {})) {
      const id = itemIdFromKey(key);
      if (hrPokaler.has(key) && pos) {
        placements[key] = { x: clamp(pos.x, 0, 100), y: clamp(pos.y, 0, 100) };
      } else if (owned.includes(id) && !isWearable(id) && getItem(id) && pos) {
        placements[key] = { x: clamp(pos.x, 0, 100), y: clamp(pos.y, 0, 100), ...riktningsFalt(pos) };
      }
    }
    // Platta golvsaker (mattor) ritas FÖRST så möbler/dekor staplas ovanpå dem;
    // dekormaten (#925) sist, ovanpå bordet den står på – som i Mitt rum.
    const rang = (k) => (isFlatItem(itemIdFromKey(k)) ? 0 : getItem(itemIdFromKey(k))?.mat ? 2 : 1);
    const itemsHtml = Object.keys(placements)
      .sort((a, b) => rang(a) - rang(b))
      .map((key) => {
        const id = itemIdFromKey(key);
        const pos = placements[key];
        if (hrPokaler.has(key)) return hrPokalMod.pokalLasHtml(hrPokaler.get(key), pos, ram);
        const item = getItem(id);
        // Kamratens vridna/vända möbler (#699) ritas som de ställts, dekormaten
        // i sitt tuggsteg (#925) – bara att titta på, besökaren kan inte äta.
        const { rot, spegel } = itemRiktning(id, pos);
        const size = itemSize(id, rot);
        return `<div class="room-item readonly" style="left:${ramLeft(pos.x, size.w, ram, "1rem")};top:${pos.y}%" title="${esc(item.name)}">
          <span class="ri-emoji${spegel ? " spegel" : ""}" style="width:${size.w}rem;height:${size.h}rem">${itemSvg(id, { rot, steg: data.matSteg(sd, id) }) || item.emoji}</span>
        </div>`;
      })
      .join("");

    // Fönstret (läs-läge): på sin sparade plats, borttaget om så sparats.
    const savedWin = room.window || null;
    const windowHtml =
      savedWin && savedWin.removed
        ? ""
        : windowItemHtml({
            x: savedWin && Number.isFinite(savedWin.x) ? clamp(savedWin.x, 0, 100) : WINDOW_DEFAULT.x,
            y: savedWin && Number.isFinite(savedWin.y) ? clamp(savedWin.y, 0, 100) : WINDOW_DEFAULT.y,
            interactive: false,
            ram,
          });

    const djurHar = djurI(curRoom);
    const empty = Object.keys(placements).length === 0 && djurHar.length === 0;
    const emptyHtml = empty
      ? `<div class="room-empty">${roomCount > 1 ? `Rum ${curRoom + 1} är fortfarande tomt. 🕸️` : "Det här rummet är fortfarande tomt. 🕸️"}</div>`
      : "";
    stage.innerHTML = roomBackdropHtml(ram) + windowHtml + itemsHtml + emptyHtml;

    // Djuren läggs in EFTER möblerna så de hamnar överst (rummets egna djur).
    for (const node of djurHar) stage.appendChild(node);
    // Rums-växlaren överst (samma nod-objekt varje gång → lyssnare kvar).
    if (vaxlare) {
      stage.appendChild(vaxlare.listBar);
      stage.appendChild(vaxlare.doorsWrap);
      vaxlare.render();
    }
  }
  renderRoomStage();
  import("./hitta-ratt/hr-pokal-rum.js")
    .then(async (m) => {
      const res = await m.laddaHusPokaler({ uid: otherId, schack: sd?.schack }); // + schackpokalen (#798)
      if (!res || !res.pokaler.size || !stage.isConnected) return;
      hrPokalMod = m;
      hrPokaler = res.pokaler;
      renderRoomStage();
    })
    .catch(() => {});

  // Kamratens Bråkdrake (#714): lat, stilla, under djuren – bara när den finns.
  if (sd.brakdrake?.id) {
    import("./brakresan/rum-drake.js")
      .then((m) => {
        const d = m.drakeLasNod(sd, roomCount, stage, (rum) => { const r = ramI(rum); return (r.r - r.l) / 100; });
        if (!d || !stage.isConnected) return;
        djurNodes.unshift(d);
        renderRoomStage();
      })
      .catch(() => {});
  }

  view.querySelector("#back").addEventListener("click", () => go(back.href));
  view.querySelector("#to-klass").addEventListener("click", () => go(back.href));

  app.replaceChildren(view);
}

/**
 * READ-ONLY nod för ett VANLIGT djur (hund/katt m.fl.) i kompisens rum: fast
 * storlek (itemSize, som i varld-rum-djur.js) men utan drag/klick/panel. Bara
 * att titta på – inga listeners, inga skrivningar.
 */
function animalReadonlyNode(a) {
  const item = getItem(a.id);
  if (!item) return null;
  const size = itemSize(a.id);
  return el(`<div class="room-item room-pet room-djur readonly"
    style="left:${a.pos.x}%;top:${a.pos.y}%" title="${esc(item.name)}">
    <span class="ri-emoji" style="width:${size.w}rem;height:${size.h}rem">${itemSvg(a.id) || item.emoji}</span>
    <span class="rp-namn">${esc(item.name)}</span>
  </div>`);
}
