// Attrapper för 3D-scenen i node (#957, #958): en canvas som inte ritar, figurens
// bilder och en renderare som bara räknar. three.js själv är den riktiga.

/** Ge dokumentets canvas-element en 2D-kontext där allt är tomma anrop. */
export function duk(doc) {
  const skapa = doc.createElement;
  const g = new Proxy({}, { get: (_, k) => (k === "createRadialGradient" ? () => ({ addColorStop() {} }) : () => {}), set: () => true });
  doc.createElement = (t) => Object.assign(skapa(t), t === "canvas" ? { getContext: () => g } : {});
}

export const bilder = () => ({
  fram: document.createElement("canvas"), bak: document.createElement("canvas"), verktyg: document.createElement("canvas"),
});

/** ritat = { bilder, slappt, faktor } räknas upp; ritat.scen och ritat.kamera är de senast ritade. */
export const renderare = (ritat) => ({
  setPixelRatio(f) { ritat.faktor = f; }, setSize() {},
  render(scen, kamera) { ritat.bilder++; ritat.scen = scen; ritat.kamera = kamera; },
  dispose() { ritat.slappt++; },
});
