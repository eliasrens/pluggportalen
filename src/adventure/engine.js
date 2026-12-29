// ============================================================================
// Pluggporten – äventyrsmotorn: engine.js  (startAdventure)
// ----------------------------------------------------------------------------
// Den TEMA-AGNOSTISKA motorn: sätter ihop en VÄRLD (koordinater/kollision) och en
// SCEN (DOM/rendering) med rörelse (movement.js), tangentstyrning (input.js) och
// frågeadaptern (question-adapter.js) till en spelbar bana och kör en självstädande
// rAF-loop (samma mönster som husdjurens promenad-AI: loopen stoppar när scenen
// lämnar DOM:en). Allt tema-specifikt – karta, färger, grafik, texter, slutmål –
// kommer via en tema-config (se themes/*.js och themes/README.md).
//
// TVÅ VÄRLDS-LÄGEN bakom exakt samma spel-logik (issue #220):
//   • grid  (default) – liten ASCII-ruta i PROCENT-koordinater (Spökjakten/Gruvan
//     funkar precis som förr).
//   • scroll (opt-in när theme.mapImage finns) – stor rasterbild i PIXEL-
//     koordinater med scrollande kamera (world.js + camera.js + scene-scroll.js).
// Loopen/interaktionen nedan pratar bara med ett litet space- + scene-gränssnitt,
// så koordinatsystemet är utbytbart utan att röra spel-, fråge- eller belöningslogik.
// En anropare kan skicka in en EGEN scen (createScene, #954: 3D) bakom samma gränssnitt.
// Framstegen ligger i motorn, så bytTill2d() kan byta till 2D-scenen mitt i spelet.
//
// Flöde: avataren går fritt → står nära en station → trycker E/knapp → frågemodalen
// fryser spelet → rätt svar markerar stationen klar och räknar upp framsteget → när
// målet nås dyker slutmålet upp → gå fram till det → awardAdventure (grind-skalat,
// 1–3 stjärnor). Fel svar är alltid snällt, aldrig game over – bara stjärnorna.
// Interaktions-räckvidden mäts ISOTROPT (samma åt alla håll) så ett objekt kan
// aktiveras från vilken sida som helst (fix för #218), men bara på nära håll och
// bara en gång per objekt.
// ============================================================================

import { avatarMarkup, DEFAULT_AVATAR } from "../avatars.js";
import { parseMap, cellCenter, tileSizePct, makeBlockedAt, cellDistance } from "./grid.js";
import { moveStep } from "./movement.js";
import { createInput } from "./input.js";
import { createImageWorld } from "./world.js";
import { createScrollScene } from "./scene-scroll.js";
import { createGridScene } from "./grid-scene.js";
import { nearestTargetAngle } from "./compass.js";
import { updateFlee, createFleeStates } from "./flee.js";
import { awardAdventure } from "./reward.js";

const SPEED = 34; // %/s – lugnt men responsivt promenadtempo på grid-läget
const MARGIN = 1.5; // % marginal mot scenkanten (grid-läget)
const GRID_REACH = 1.25; // interaktionsradie i RUTOR (isotropt) för grid-läget
const FLEE_WINDOW = 3; // sekunder fångstfönster innan ett flyende spöke escapear (#276)

/** HTML-escape för tema-/lärar-text i intro/hud. */
function esc(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Starta ett äventyr.
 * @param {object} o
 * @param {HTMLElement} o.mount   elementet motorn ritar i (töms & fylls)
 * @param {object} o.theme        tema-config (§3.3 / themes/README.md)
 * @param {object} o.questions    frågeadapter { askNext, remaining, reset, hasQuestions }
 * @param {{avatarHtml:string}} o.player  elevens avatar-markup (redan med klädsel)
 * @param {string} [o.subj]       ämne (för belöning/navigering)
 * @param {string} [o.area]       område (för belöning/navigering)
 * @param {(result:object)=>void} [o.onComplete]  extra hook när banan är klar
 * @param {()=>void} [o.onReplay]  starta om banan (skickas till resultatskärmen)
 * @param {(o:object)=>object} [o.createScene]  egen scen (3D, #954) med samma argument och
 *   metoder som createScrollScene. Har den styr(dir, dt) går styrningen genom den: den får
 *   input.dir() och svarar med riktningen i VÄRLDEN. Utelämnas ⇒ temats vanliga 2D-scen.
 * @returns {{destroy:()=>void, bytTill2d:()=>void}}  controller. destroy stoppar loop +
 *   städar lyssnare; bytTill2d byter createScene-scenen mot 2D-scenen med framstegen kvar
 *   (no-op när 2D redan visas eller spelet är slut).
 */
export function startAdventure({ mount, theme, questions, player, subj, area, onComplete, onReplay, createScene }) {
  const progressIcon = theme.progressIcon || "⭐";
  const avatarHtml = (player && player.avatarHtml) || avatarMarkup(DEFAULT_AVATAR, []);

  // Välj VÄRLD (koordinater/kollision) och SCEN (DOM) utifrån temat.
  const space = (theme.mapImage || theme.mapSvg) ? createImageWorld(theme) : createGridSpace(theme);
  const goal = Number.isFinite(theme.goal) ? theme.goal : space.stations.length;
  const skapa2dScen = () =>
    space.scroll
      ? createScrollScene({ world: space, theme, avatarHtml, progressIcon, goal })
      : createGridScene({ space, theme, avatarHtml, progressIcon, goal });
  let scene = createScene ? createScene({ world: space, theme, avatarHtml, progressIcon, goal }) : skapa2dScen();

  // --- Introskärm (läges-oberoende) -----------------------------------------
  const intro = document.createElement("div");
  intro.className = "adv-intro panel center";
  intro.innerHTML =
    `<div class="big-emoji">${progressIcon}</div>` +
    `<h2>${esc(theme.namn || "Äventyr")}</h2>` +
    `<p>${esc((theme.texter && theme.texter.intro) || "Gå runt och svara rätt vid varje station för att nå målet!")}</p>` +
    `<p class="hint">Styr med <b>piltangenter</b>/<b>WASD</b> – eller <b>håll fingret</b> på spelytan och gå mot det. Gå fram till en station och tryck <b>E</b>/mellanslag (eller <b>tryck</b> på spelytan) för att svara.</p>` +
    `<button class="btn stor gron" id="adv-go">Starta! 🚀</button>`;

  mount.replaceChildren(intro);
  intro.querySelector("#adv-go").addEventListener("click", () => {
    mount.replaceChildren(scene.stage);
    begin();
  });

  // --- Speltillstånd --------------------------------------------------------
  const pos = { x: space.start.x, y: space.start.y };
  const cleared = new Set(); // index på klarade stationer
  // OPT-IN "flyende spöken" (#276): bara aktivt när temat/world.js satt fleeing.
  // states = per-station flykt-tillstånd (calm/fleeing/timer/count). Motorn muterar
  // space.stations live i tick() så BÅDE interaktion och kompass följer med automatiskt.
  const fleeing = !!(space.scroll && space.fleeing) && space.stations.length > 0;
  const fleeStates = fleeing ? createFleeStates(space.stations.length) : null;
  let mistakes = 0;
  let facingLeft = false;
  let goalActive = false; // slutmålet framme (alla stationer klara)
  let finished = false;
  let busy = false; // en modal är öppen → frys
  let last = 0;
  let raf = 0;
  let started = false;
  let closed = false; // teardown har körts → inga fler scenbyten
  let is2d = !createScene;
  const startTime = Date.now();
  // Touch-styrning (issue #250): peklyssnare på SPELYTAN (scene.stage), inte window,
  // så bara spelytan styr. getAimOrigin ger avatarens skärmpunkt så "gå mot fingret"
  // riktas rätt i grid-läget; scroll-scenen saknar den ⇒ null ⇒ spelytans mitt
  // (avataren är då visuellt centrerad). Tangentbordet ligger kvar på window som förr.
  const input = createInput({
    onInteract: tryInteract,
    pointerTarget: scene.stage,
    getAimOrigin: () => (scene.getAimOrigin ? scene.getAimOrigin() : null),
  });
  const isCoarsePointer =
    typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(pointer: coarse)").matches;

  function begin() {
    if (started) return;
    started = true;
    showScene();
    window.addEventListener("hashchange", onHashChange);
    raf = requestAnimationFrame(tick);
  }

  /** Starta den monterade scenen med spelaren på plats. */
  function showScene() {
    scene.begin();
    scene.placePlayer(pos, facingLeft);
    scene.frame(pos, 0); // initiera kameran på spelaren (scroll: snäpp, grid: no-op)
  }

  // --- Byt till 2D under spelet (#954): långsam dator eller tappad WebGL ---------
  // Samma space (stationerna slumpas aldrig om) och samma input, så en öppen fråga
  // förblir fryst och hållna tangenter ligger kvar. Får anropas inifrån scene.frame().
  function bytTill2d() {
    if (is2d || closed) return;
    is2d = true;
    if (scene.teardown) scene.teardown();
    scene = skapa2dScen();
    input.setPointerTarget(scene.stage);
    cleared.forEach((i) => scene.markStationCleared(i));
    scene.setCount(cleared.size);
    if (goalActive) scene.spawnGoal(space.goal);
    if (!started) return; // startskärmen är uppe → "Starta!" monterar den nya scenen
    mount.replaceChildren(scene.stage);
    showScene();
  }

  // --- Interaktion + frågetrigger (ISOTROP räckvidd, alla håll) --------------
  function currentTarget() {
    if (goalActive) {
      if (space.reach(pos, space.goal) <= space.interactRadius) return { type: "goal" };
      return null;
    }
    // Närmaste ICKE-klarade station inom (isotrop) räckvidd.
    let best = null;
    for (let i = 0; i < space.stations.length; i++) {
      if (cleared.has(i)) continue;
      const d = space.reach(pos, space.stations[i]);
      if (d <= space.interactRadius && (!best || d < best.d)) best = { index: i, d };
    }
    if (!best) return null;
    return { type: "station", index: best.index };
  }

  function updatePrompt() {
    if (busy || finished) return scene.setPrompt(null);
    const t = currentTarget();
    if (!t) return scene.setPrompt(null);
    const text =
      t.type === "goal"
        ? (theme.texter && theme.texter.goalPrompt) || "Du är framme vid målet! Tryck för att avsluta 🎉"
        : (theme.texter && theme.texter.stationPrompt) || "En kunskapsstation! Tryck E för att svara.";
    // Touch (#250): temats prompt är skriven för tangentbord ("Tryck E …"); på
    // pekskärm finns ingen E-tangent, så på coarse-pointer byts den mot "tryck på
    // skärmen" (interagera funkar redan via TAP på spelytan/prompten). Desktop orört.
    scene.setPrompt(isCoarsePointer ? text.replace(/Tryck E( \(eller mellanslag\))?/g, "Tryck på skärmen") : text);
  }

  // Kompass-HUD (#261): diskret pil i hörnet mot NÄRMSTA icke-klarade station (eller
  // slutmålet när goalActive). Ren riktnings-matte i compass.js; här bara wiring +
  // samma döljnings-villkor som updatePrompt (busy/finished/inget mål/innan started).
  function updateCompass() {
    if (!scene.setCompass) return; // scen utan kompass-stöd → hoppa tyst
    if (busy || finished || !started) return scene.setCompass(null);
    const { angleRad, hasTarget } = nearestTargetAngle({
      pos,
      stations: space.stations,
      cleared,
      goalActive,
      goal: space.goal,
    });
    scene.setCompass(hasTarget ? angleRad : null);
  }

  async function tryInteract() {
    if (busy || finished || !started) return;
    const t = currentTarget();
    if (!t) return;
    if (t.type === "goal") return finish();
    // Station: frys spelet och ställ frågan.
    busy = true;
    input.setFrozen(true);
    scene.setWalking(false);
    scene.setPrompt(null);
    let res;
    try {
      res = await questions.askNext({
        title: (theme.texter && theme.texter.stationTitle) || "Kunskapsstation",
        emoji: progressIcon,
      });
    } finally {
      busy = false;
      input.setFrozen(false);
    }
    if (finished) return;
    if (res && res.correct && !res.cancelled) {
      clearStation(t.index);
    } else if (res && !res.cancelled) {
      mistakes++; // fel svar: snällt, stationen är kvar att försöka igen på
    }
  }

  function clearStation(index) {
    if (cleared.has(index)) return; // varje station triggar bara en gång
    cleared.add(index);
    scene.playHack && scene.playHack(); // kort hack/hugg-rörelse: stationen "bryts"
    scene.markStationCleared(index);
    scene.setCount(cleared.size);
    if (cleared.size >= goal) spawnGoal();
  }

  function spawnGoal() {
    if (goalActive) return;
    goalActive = true;
    scene.spawnGoal(space.goal);
  }

  function finish() {
    if (finished) return;
    finished = true;
    teardown();
    const result = { stationsCleared: cleared.size, mistakes, elapsedMs: Date.now() - startTime, goal };
    onComplete && onComplete(result);
    awardAdventure({
      container: mount,
      subj,
      area,
      theme,
      result,
      // Rätt/totalt per frågekategori (#445); generator-adaptern saknar den.
      catStats: questions.categoryStats ? questions.categoryStats() : null,
      replay: () => (onReplay ? onReplay() : null),
    });
  }

  // --- Flyende spöken (#276): opt-in, kör bara när fleeing är på ---------------
  // Uppdaterar den rena flee-state-maskinen (flee.js) mot de LEVANDE positionerna i
  // space.stations och speglar resultatet till scenen: flytta noden, sätt rädd/lugn
  // min, och vid escape → respawn (fade + lugn min). Rör aldrig cleared-spöken eller
  // slutmålet (goalActive stänger av flee helt). Ingen effekt när flaggan saknas.
  function runFlee(dt) {
    if (!fleeing || busy || finished || goalActive || !started) return;
    const { respawned } = updateFlee({
      stations: space.stations,
      states: fleeStates,
      cleared,
      playerPos: pos,
      dt,
      blockedAt: space.blockedAt,
      detectRadius: space.detectRadius,
      speed: space.fleeSpeed,
      fleeWindow: FLEE_WINDOW,
      viewport: scene.getViewport ? scene.getViewport() : null,
      worldSize: space.size,
      rng: Math.random,
    });
    const respawnedSet = respawned.length ? new Set(respawned) : null;
    for (let i = 0; i < space.stations.length; i++) {
      if (cleared.has(i)) continue;
      if (respawnedSet && respawnedSet.has(i)) {
        scene.respawnStation && scene.respawnStation(i, space.stations[i]);
      } else {
        scene.moveStation && scene.moveStation(i, space.stations[i]);
        scene.setStationMood && scene.setStationMood(i, fleeStates[i].status === "fleeing" ? "scared" : "calm");
      }
    }
  }

  // --- Loop -----------------------------------------------------------------
  function tick(now) {
    if (finished) return;
    if (!mount.isConnected) return teardown(); // sidan lämnad → städa (som promenad-AI:n)
    const dt = Math.min((now - last) / 1000, 0.05) || 0; // flik i bakgrunden → inga skutt
    last = now;

    if (!busy) {
      const dir = scene.styr ? scene.styr(input.dir(), dt) : input.dir();
      const step = moveStep(pos, dir, {
        speed: space.speed,
        dt,
        blockedAt: space.blockedAt,
        margin: space.margin,
        maxX: space.maxX,
        maxY: space.maxY,
      });
      pos.x = step.x;
      pos.y = step.y;
      if (step.facingLeft !== null) facingLeft = step.facingLeft;
      scene.setWalking(step.moving);
      if (step.moving) scene.placePlayer(pos, facingLeft);
    }
    scene.frame(pos, dt); // mjuk kamera-följning (scroll); no-op i grid-läget
    runFlee(dt); // flyende spöken (#276): no-op när fleeing/busy/goalActive/ej startad
    updatePrompt();
    updateCompass();
    raf = requestAnimationFrame(tick);
  }

  function onHashChange() {
    teardown();
  }

  function teardown() {
    closed = true;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    input.destroy();
    if (scene.teardown) scene.teardown();
    window.removeEventListener("hashchange", onHashChange);
  }

  return {
    destroy() {
      finished = true;
      teardown();
    },
    bytTill2d,
  };
}

// ============================================================================
// GRID-VÄRLDEN (default) – liten ASCII-ruta i PROCENT-koordinater.
// Oförändrat beteende mot före #220: samma karta, samma tiles, samma placeringar.
// Enda skillnaden är att interaktions-räckvidden nu mäts i RUTOR (isotropt) i
// stället för i råa procent → objekt kan aktiveras från alla håll (fix #218).
// ============================================================================
function createGridSpace(theme) {
  const grid = parseMap(theme.map, theme.legend);
  const tile = tileSizePct(grid.cols, grid.rows);
  const blockedAt = makeBlockedAt(grid);
  const startCell = grid.start || grid.stations[0] || { col: 0, row: 0 };
  const goalCell = grid.goal || grid.stations[grid.stations.length - 1] || startCell;
  return {
    scroll: false,
    size: { w: 100, h: 100 },
    maxX: 100,
    maxY: 100,
    start: cellCenter(startCell.col, startCell.row, grid.cols, grid.rows),
    stations: grid.stations.map((s) => cellCenter(s.col, s.row, grid.cols, grid.rows)),
    goal: cellCenter(goalCell.col, goalCell.row, grid.cols, grid.rows),
    blockedAt,
    reach: (a, b) => cellDistance(a, b, grid.cols, grid.rows),
    interactRadius: GRID_REACH,
    speed: SPEED,
    margin: MARGIN,
    grid,
    tile,
  };
}
