// ============================================================================
// Rummet i 3D (#1018): namnskyltarna över djuren. Vanlig text ovanpå 3D-bilden, så att de är skarpa och lika stora på Låg,
// Mellan och Hög, och inte kostar några ritanrop. De flyttas varje gång rummet ritas, till samma bild.
//
//   const skyltar = skapaSkyltar(scen)       scen.el ska ligga i sidan
//   skyltar.visa(nyckel, grupp, text, hojd) → elementet     sitter `hojd` meter över gruppen och följer med den
//   skyltar.taBort(nyckel), skyltar.slapp()
//
// Bara för ögat: skärmläsaren får namnen i lådan, i raden för det valda och i "Tryck E".
// ============================================================================

const LUFT = 0.04;

export function skapaSkyltar(scen) {
  const { T, scen: varlden } = scen.tre;
  const alla = new Map(); // nyckel → { el, grupp, hojd }
  const lager = document.createElement("div"), p = new T.Vector3();
  lager.className = "rum3d-skyltar";
  lager.setAttribute("aria-hidden", "true");
  scen.el.parentNode.append(lager);

  varlden.onAfterRender = (ritare, vad, kamera) => {
    for (const { el, grupp, hojd } of alla.values()) {
      p.setFromMatrixPosition(grupp.matrixWorld).setY(p.y + hojd + LUFT).project(kamera);
      el.hidden = !grupp.visible || p.z > 1; // bakom kameran
      el.style.left = `${((p.x + 1) * 50).toFixed(2)}%`;
      el.style.top = `${((1 - p.y) * 50).toFixed(2)}%`;
      el.style.zIndex = Math.round((1 - p.z) * 1e5); // den närmaste överst
    }
  };

  function taBort(nyckel) {
    alla.get(nyckel)?.el.remove();
    alla.delete(nyckel);
  }

  return {
    visa(nyckel, grupp, text, hojd) {
      let s = alla.get(nyckel);
      if (!s) {
        const el = document.createElement("div");
        el.className = "rum3d-skylt";
        el.hidden = true; // tills rummet har ritats
        el.append(document.createElement("span"));
        lager.append(el);
        alla.set(nyckel, (s = { el }));
      }
      Object.assign(s, { grupp, hojd });
      const [namn] = s.el.children;
      if (namn.textContent !== text) namn.textContent = text;
      return s.el;
    },
    taBort,
    slapp() {
      varlden.onAfterRender = () => {};
      alla.clear();
      lager.remove();
    },
  };
}
