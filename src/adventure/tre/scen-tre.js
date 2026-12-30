// ============================================================================
// Pluggporten – äventyret i 3D: scen-tre.js  (#957)
// ----------------------------------------------------------------------------
// Gruvans 3D-scen bakom SAMMA gränssnitt som createScrollScene (motorn, engine.js).
// Laddas bara via temats fält `tre: () => import(…)`:
//   const { laddaScen } = await theme.tre();
//   startAdventure({ …, createScene: await laddaScen({ avatarId, avatarItems }) });
//
// All spellogik räknar i världspixlar; skala.js räknar om. Räknaren, prompten,
// kompassen och kartan är vanlig HTML ovanpå canvasen. Här sätts delarna ihop:
//   kamera.js    följer bakom figuren
//   styrning.js  tangenter och finger → riktning i världen
//   skymning.js  det som står mellan kameran och figuren blir genomskinligt
// och ur den delade src/tre/:
//   figur.js     elevens avatar, fram och bak, med pickhackan eller saken i handen
//   skarpa.js    fler bildpunkter på en dator som orkar
//   vakt.js      sänker nivån när det går långsamt, och ber om 2D när inget hjälper
// ============================================================================

import { laddaThree } from "../../tre/tre-ladda.js";
import { NIVAER, NIVA_STANDARD, lasSparadNiva } from "../../tre/niva.js";
import { BREDD, HOJD, LUTNING_UT, byggFigur } from "../../tre/figur.js";
import { FIGUR_BREDD, laddaFigurBilder } from "../../tre/figur-bild.js";
import { slappAllt } from "../../tre/geometri.js";
import { lager } from "../../tre/val.js";
import { satDuk } from "../../tre/duk.js";
import { skapaKostnad } from "../../tre/kostnad.js";
import { skapaSkarpa } from "../../tre/skarpa.js";
import { skapaVakt } from "../../tre/vakt.js";
import { createCompass } from "../compass.js";
import { resolveHandTool } from "../hand-tool.js";
import { gruvanTheme } from "../themes/gruvan.js";
import { grottDjup } from "../themes/gruvan-map.js";
import { till3d } from "./skala.js";
import { JATTE_RADIE, KRISTALL_RADIE, VAGG_MARGINAL, skapaHinder } from "./hinder.js";
import { byggGruva } from "./gruvan-varld.js";
import { byggKristaller } from "./kristaller.js";
import { skapaKarta } from "./karta.js";
import { kompassVinkel, skapaFoljKamera } from "./kamera.js";
import { skapaStyrning } from "./styrning.js";
import { skapaSkymning } from "./skymning.js";
import { LANGSAM_NYCKEL, NIVA_NYCKEL, SKARP_NYCKEL } from "../val.js";

const MORKER = 0x1d1622;

/**
 * Ladda three och rita elevens avatar, och ge en createScene till startAdventure.
 * Kastar om något inte går att ladda (då används 2D-scenen).
 * @param {{avatarId?:string, avatarItems?:string[]}} [avatar]
 */
export async function laddaScen({ avatarId, avatarItems } = {}) {
  const [T, bilder] = await Promise.all([
    laddaThree(),
    laddaFigurBilder({ avatarId, avatarItems, bredd: FIGUR_BREDD, verktyg: resolveHandTool(gruvanTheme) }),
  ]);
  return (o) => skapaTreScen({ T, bilder, ...o });
}

/**
 * @param {object} o  T (three) + samma argument som createScrollScene
 * @param {{fram:HTMLCanvasElement, bak:HTMLCanvasElement, verktyg:HTMLCanvasElement|null,
 *   handsak?:object|null}} o.bilder  figurens bilder (laddaFigurBilder)
 * @param {(canvas:HTMLCanvasElement)=>object} [o.skapaRenderare]  byts ut i testerna
 * @param {(kamera:object, p:{x:number,z:number}, dt:number)=>void} [o.styrKamera]  fast kamera i stället för
 *   den som följer figuren (förhandsvisningen av världen)
 */
export function skapaTreScen({ T, bilder, world, progressIcon, goal, skapaRenderare, styrKamera }) {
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
  let niva = lasSparadNiva(lager("sessionStorage"), NIVA_NYCKEL) ?? NIVA_STANDARD;
  const renderer = skapaRenderare
    ? skapaRenderare(canvas)
    : new T.WebGLRenderer({ canvas, antialias: NIVAER[niva].kontur, powerPreference: "high-performance" });
  const scen = new T.Scene();
  scen.background = new T.Color(MORKER);
  scen.fog = new T.Fog(MORKER, 11, 32);
  const kamera = new T.PerspectiveCamera(60, 1, 0.1, 60);
  scen.add(new T.HemisphereLight(0xe6d8f2, 0x8a6248, 2.5));
  const sol = new T.DirectionalLight(0xffe2b8, 0.9); // ger blocken en ljus och en mörk sida
  sol.position.set(-6, 10, 5);
  scen.add(sol);
  const lampa = new T.PointLight(0xffc27a, 8, 9, 1.5); // figurens egen lykta
  scen.add(lampa);

  const gruva = byggGruva(T);
  const kristaller = byggKristaller(T, { stationer: world.stations, mal: world.goal, lugnt });
  const figur = byggFigur(T, { bilder, lugnt });
  scen.add(gruva.grupp, kristaller.grupp, figur.grupp);
  const skymning = skapaSkymning(T, { gruva, kristaller, halvBredd: BREDD / 2, hojd: HOJD, lutning: LUTNING_UT });
  const foljKamera = skapaFoljKamera();
  const styrning = skapaStyrning({ yaw: () => foljKamera.yaw });
  let pekar = false; // fingret styrde den här bildrutan
  let pil = 0; // kompasspilens vinkel på skärmen

  // --- Kollision: berget med plats för figurens bredd, plus kristallerna som står kvar --
  const pos = { x: world.start.x, y: world.start.y };
  let malFramme = false;
  const blockedAt = skapaHinder({
    blockedAt: (x, y) => world.blockedAt(x, y) || grottDjup(x, y) < VAGG_MARGINAL,
    pos: () => pos,
    hinder: () => [
      ...world.stations.filter((_, i) => !kristaller.kristaller[i].klar).map((s) => ({ ...s, r: KRISTALL_RADIE })),
      ...(malFramme ? [{ ...world.goal, r: JATTE_RADIE }] : []),
    ],
  });

  let ro = null;
  let visad = false; // har spelet ritat en bild?
  let duken = "";
  const skarpa = skapaSkarpa({
    nyckel: SKARP_NYCKEL,
    kostar: skapaKostnad({
      gl: () => renderer.getContext(),
      faktor: () => renderer.getPixelRatio(),
      stall(faktor) {
        duken = "";
        satDuk(renderer, canvas, stage.clientWidth || 1, stage.clientHeight || 1, faktor);
      },
      rita: () => renderer.render(scen, kamera),
    }),
  });
  function storlek() {
    const w = stage.clientWidth || 1, h = stage.clientHeight || 1;
    const faktor = skarpa.faktor(niva, window.devicePixelRatio, w, h);
    if (duken === (duken = `${w} ${h} ${faktor}`)) return; // observatören ropar en gång direkt
    satDuk(renderer, canvas, w, h, faktor);
    kamera.aspect = w / h;
    kamera.updateProjectionMatrix();
    if (visad) renderer.render(scen, kamera); // duken blev tom: rita om i samma bildruta, så syns det aldrig
  }

  /** Låg / Mellan / Hög (tre/niva.js): upplösningen, och på Låg försvinner svampar och småsten. */
  function satNiva(n) {
    niva = n;
    gruva.pynt.visible = NIVAER[n].dekor;
    storlek();
  }
  gruva.pynt.visible = NIVAER[niva].dekor;
  let vakt = null;

  return {
    stage,
    blockedAt,
    /** Delarna, för tester och mätningar. */
    tre: { T, scen, kamera, renderer, gruva, kristaller, figur, skymning, styrning, skarpa, get niva() { return niva; } },
    bevaka(tillReserv) {
      vakt = skapaVakt({ canvas, niva, satNiva, skarpa, satSkarpa: storlek, tillReserv, nivaNyckel: NIVA_NYCKEL, langsamNyckel: LANGSAM_NYCKEL });
    },
    begin() {
      storlek();
      // Ladda upp figurens alla bilder nu, även de gömda, så att bytet i handen inte hackar i spelet.
      if (renderer.initTexture) figur.kropp.traverse((o) => { if (o.material) renderer.initTexture(o.material.map); });
      if (typeof ResizeObserver !== "undefined") {
        ro = new ResizeObserver(storlek);
        ro.observe(stage);
      }
    },
    placePlayer(p) {
      pos.x = p.x;
      pos.y = p.y;
    },
    styr(dir, dt, o = {}) {
      pekar = !!o.pekar && !!(dir.x || dir.y);
      return styrning.styr(dir, dt, o);
    },
    /** Figurens mitt på skärmen: fingret pekar därifrån. */
    getAimOrigin() {
      const r = canvas.getBoundingClientRect();
      const q = till3d(pos);
      kamera.updateMatrixWorld();
      const v = new T.Vector3(q.x, HOJD / 2, q.z).project(kamera);
      return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height };
    },
    setWalking(v) {
      figur.satGar(!!v);
    },
    satNara(nara, nastan) {
      figur.satNara(nara, nastan);
    },
    hoppa() {
      figur.hoppa();
    },
    playHack() {
      figur.svinga();
    },
    setCount(n) {
      countEl.textContent = String(n);
    },
    setPrompt(text) {
      promptEl.hidden = text == null;
      if (text != null) promptEl.textContent = text;
    },
    setCompass(angleRad) {
      if (angleRad != null) pil = kompassVinkel(angleRad, foljKamera.yaw, pil);
      compass.set(angleRad == null ? null : pil);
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
    frame(p, dt, { nu, vila = false } = {}) {
      const q = till3d(p);
      lampa.position.set(q.x, 1.6, q.z);
      kristaller.stega(dt);
      if (styrKamera) styrKamera(kamera, q, dt);
      else {
        const k = foljKamera.folj(q, styrning.riktning, dt, pekar);
        kamera.position.set(k.x, k.y, k.z);
        kamera.lookAt(k.mal.x, k.mal.y, k.mal.z);
      }
      pekar = false; // styr() anropas inte när en fråga är öppen
      figur.stega(q, styrning.riktning, kamera.position, dt);
      skymning.uppdatera(kamera.position, q, dt);
      renderer.render(scen, kamera);
      visad = true;
      karta.rita(p, styrning.riktning);
      if (vakt && nu !== undefined) vakt.bildruta(nu, vila); // sist: kan stänga scenen
    },
    teardown() {
      if (vakt) vakt.stada(); // före forceContextLoss: en vanlig stängning är inget byte
      if (ro) ro.disconnect();
      ro = null;
      slappAllt(gruva.grupp);
      slappAllt(kristaller.grupp);
      slappAllt(figur.grupp);
      renderer.dispose();
      if (renderer.forceContextLoss) renderer.forceContextLoss(); // släpp WebGL-kontexten direkt (omspel)
    },
  };
}
