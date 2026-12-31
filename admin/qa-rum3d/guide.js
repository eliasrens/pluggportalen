// Styr figuren längs en rutt med piltangenterna (#1013). Körs i sidan av sida.js, och i node av testet. Ingen DOM.
//   const guide = __guide(punkter)          [{ x, z }], går runt, runt
//   guide.steg(p, yaw, dt) → { upp, sida }  sida: 1 = höger, -1 = vänster, 0 = rakt fram. p = figuren, yaw = hållet kameran tittar åt
//   guide.borja()                          före varje omgång: figuren har stått stilla sedan sist
//   guide.meter, guide.framme, guide.fast   så långt den gått, punkter den nått, och punkter den gav upp
(() => {
  const FRAMME = 0.3; // meter från punkten
  const GER_UPP = 3; // sekunder utan att komma närmare
  const KAMERA = 5; // SVANG_TAKT i src/adventure/tre/kamera.js: så fort hinner kameran ikapp figuren
  const vinkel = (v) => Math.atan2(Math.sin(v), Math.cos(v));

  globalThis.__guide = (punkter) => {
    let i = 0, forra = null, narmast = Infinity, vantat = 0;
    const g = { meter: 0, framme: 0, fast: 0, steg, borja() { forra = null; g.meter = g.framme = g.fast = 0; } };
    const nasta = () => { i = (i + 1) % punkter.length; narmast = Infinity; vantat = 0; };
    function steg(p, yaw, dt) {
      // Kameran släpar efter figuren. Hur mycket syns på hur fort den svänger.
      const kvar = forra && dt > 0 ? vinkel(yaw - forra.yaw) / (Math.exp(KAMERA * dt) - 1) : 0, riktning = yaw + kvar;
      if (forra) g.meter += Math.hypot(p.x - forra.x, p.z - forra.z);
      forra = { x: p.x, z: p.z, yaw };
      let bort = Math.hypot(punkter[i].x - p.x, punkter[i].z - p.z);
      vantat = bort < narmast - 0.02 ? 0 : vantat + dt;
      narmast = Math.min(narmast, bort);
      if (bort < FRAMME) { g.framme++; nasta(); } else if (vantat > GER_UPP) { g.fast++; nasta(); }
      const fel = vinkel(Math.atan2(punkter[i].z - p.z, punkter[i].x - p.x) - riktning);
      return { upp: Math.abs(fel) < 0.6, sida: Math.abs(fel) < 0.05 ? 0 : Math.sign(fel) };
    }
    return g;
  };
})();
