// Mätvärden för 3D-spelen i förhandsvisningarna (#976): faktorn, dukens storlek i bildpunkter, skärmens
// täthet (devicePixelRatio), nivån och om skärpan är låst (#980), så att ett foto av raden räcker som svar.
// Används av preview-havshoppet.html, preview-havshoppet-plugga.html, preview-gruvan-3d.html och
// preview-aventyr-3d-app.html.
import { NIVAER } from "../src/tre/niva.js";

/** @param {{renderer:object, skarpa:object, niva:number}} tre  scenens delar (scen.tre) */
export function mattText({ renderer, skarpa, niva }) {
  const { width, height } = renderer.domElement;
  return `faktor ${renderer.getPixelRatio().toFixed(2)}, duk ${width} × ${height}, täthet ${devicePixelRatio.toFixed(2)}, nivå ${NIVAER[niva].namn}, skärpan ${skarpa.last ? "låst" : "inte låst"}`;
}

/** En liten rad längst ner till vänster som också syns i helskärm. @returns {(text:string) => void} */
export function mattRad() {
  const rad = document.createElement("div");
  rad.style.cssText = "position:fixed;left:8px;bottom:8px;z-index:9999;padding:3px 8px;border-radius:6px;background:rgba(0,0,0,.65);color:#fff;font:13px/1.4 system-ui;pointer-events:none";
  return (text) => {
    rad.textContent = text;
    const hem = document.fullscreenElement || document.body;
    if (rad.parentNode !== hem) hem.append(rad);
  };
}

/** Räknar bildrutor och ger bilder/s en gång i sekunden. */
export function varjeSekund(fn) {
  let rutor = 0, start = performance.now();
  (function rakna() { rutor++; requestAnimationFrame(rakna); })();
  setInterval(() => {
    const nu = performance.now();
    fn(Math.round((rutor * 1000) / (nu - start)));
    rutor = 0;
    start = nu;
  }, 1000);
}
