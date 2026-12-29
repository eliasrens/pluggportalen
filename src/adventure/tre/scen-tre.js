// ============================================================================
// Pluggporten – äventyret i 3D: scen-tre.js  (#957)
// ----------------------------------------------------------------------------
// Gruvans 3D-scen bakom SAMMA gränssnitt som createScrollScene (motorn, engine.js).
// Laddas bara via temats fält `tre: () => import(…)`:
//   const { laddaScen } = await theme.tre();
//   startAdventure({ …, createScene: await laddaScen() });
//
// All spellogik räknar i världspixlar; skala.js räknar om. Räknaren, prompten,
// kompassen och kartan är vanlig HTML ovanpå canvasen. Figuren, kameran bakom den
// och styrningen är inte här än (uppdragets §5): kameran står snett söder om
// spelaren med norr uppåt, så att piltangenterna och kompassen stämmer med bilden.
// ============================================================================

import { laddaThree } from "../../tre/tre-ladda.js";
import { createCompass } from "../compass.js";
import { till3d } from "./skala.js";
import { JATTE_RADIE, KRISTALL_RADIE, skapaHinder } from "./hinder.js";
import { byggGruva } from "./gruvan-varld.js";
import { byggKristaller } from "./kristaller.js";
import { slappAllt } from "./geometri.js";
import { skapaKarta } from "./karta.js";

const MORKER = 0x1d1622;

/** Ladda three och ge en createScene till startAdventure. Kastar om three inte går att ladda. */
export async function laddaScen() {
  const T = await laddaThree();
  return (o) => skapaTreScen({ T, ...o });
}

function fastKamera(kamera, p) {
  kamera.position.set(p.x, 4.4, p.z + 4.2);
  kamera.lookAt(p.x, 0.9, p.z);
}

/**
 * @param {object} o  T (three) + samma argument som createScrollScene
 * @param {(canvas:HTMLCanvasElement)=>object} [o.skapaRenderare]  byts ut i testerna
 * @param {(kamera:object, p:{x:number,z:number}, dt:number)=>void} [o.styrKamera]  flyttar kameran varje bildruta
 */
export function skapaTreScen({ T, world, progressIcon, goal, skapaRenderare, styrKamera = fastKamera }) {
  const lugnt = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // --- HTML-lagret ------------------------------------------------------------
  const stage = document.createElement("div");
  stage.className = "adventure-stage adv-tre";
  const canvas = document.createElement("canvas");
  canvas.className = "adv-tre-duk";
  const hud = document.createElement("div");
  hud.className = "adv-hud";
  hud.innerHTML =
    `<span class="adv-progress"><span class="adv-progress-icon">${progressIcon}</span> ` +
    `<b class="adv-count">0</b> / ${goal}</span>`;
  const countEl = hud.querySelector(".adv-count");
  const promptEl = document.createElement("div");
  promptEl.className = "adv-prompt";
  promptEl.hidden = true;
  const compass = createCompass();
  const karta = skapaKarta({ stationer: world.stations, mal: world.goal });
  stage.append(canvas, hud, promptEl, compass.el, karta.el);

  // --- 3D-världen ---------------------------------------------------------------
  const renderer = skapaRenderare
    ? skapaRenderare(canvas)
    : new T.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  const scen = new T.Scene();
  scen.background = new T.Color(MORKER);
  scen.fog = new T.Fog(MORKER, 11, 32);
  const kamera = new T.PerspectiveCamera(60, 1, 0.1, 60);
  scen.add(new T.HemisphereLight(0xe6d8f2, 0x8a6248, 2.5));
  const sol = new T.DirectionalLight(0xffe2b8, 0.9); // ger blocken en ljus och en mörk sida
  sol.position.set(-6, 10, 5);
  scen.add(sol);
  const lampa = new T.PointLight(0xffc27a, 14, 9, 1.5); // figurens egen lykta
  scen.add(lampa);

  const gruva = byggGruva(T);
  const kristaller = byggKristaller(T, { stationer: world.stations, mal: world.goal, lugnt });
  scen.add(gruva.grupp, kristaller.grupp);

  // --- Kollision: berget som förut, plus kristallerna som står kvar ---------------
  const pos = { x: world.start.x, y: world.start.y };
  let malFramme = false;
  let riktning = 0;
  const blockedAt = skapaHinder({
    blockedAt: world.blockedAt,
    pos: () => pos,
    hinder: () => [
      ...world.stations.filter((_, i) => !kristaller.kristaller[i].klar).map((s) => ({ ...s, r: KRISTALL_RADIE })),
      ...(malFramme ? [{ ...world.goal, r: JATTE_RADIE }] : []),
    ],
  });

  let ro = null;
  function storlek() {
    const w = stage.clientWidth || 1, h = stage.clientHeight || 1;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(w, h, false);
    kamera.aspect = w / h;
    kamera.updateProjectionMatrix();
  }

  return {
    stage,
    blockedAt,
    /** Det figuren och kameran (§5) behöver: block, stöttor och kristaller som kan tonas. */
    tre: { T, scen, kamera, renderer, gruva, kristaller },
    begin() {
      storlek();
      if (typeof ResizeObserver !== "undefined") {
        ro = new ResizeObserver(storlek);
        ro.observe(stage);
      }
    },
    placePlayer(p) {
      if (Math.hypot(p.x - pos.x, p.y - pos.y) > 0.01) riktning = Math.atan2(p.y - pos.y, p.x - pos.x);
      pos.x = p.x;
      pos.y = p.y;
    },
    setWalking() {},
    setCount(n) {
      countEl.textContent = String(n);
    },
    setPrompt(text) {
      promptEl.hidden = text == null;
      if (text != null) promptEl.textContent = text;
    },
    setCompass(angleRad) {
      compass.set(angleRad);
    },
    markStationCleared(i) {
      kristaller.spricka(i);
      karta.klar(i);
    },
    spawnGoal() {
      malFramme = true;
      kristaller.tandJatten();
      karta.visaMal();
    },
    frame(p, dt) {
      const q = till3d(p);
      lampa.position.set(q.x, 2.4, q.z);
      kristaller.stega(dt);
      styrKamera(kamera, q, dt);
      renderer.render(scen, kamera);
      karta.rita(p, riktning);
    },
    teardown() {
      if (ro) ro.disconnect();
      ro = null;
      slappAllt(gruva.grupp);
      slappAllt(kristaller.grupp);
      renderer.dispose();
      if (renderer.forceContextLoss) renderer.forceContextLoss(); // släpp WebGL-kontexten direkt (omspel)
    },
  };
}
