// ============================================================================
// Rummet i 3D (#1012): tangenterna, fingret och knapparna när eleven går i rummet.
//
//   const styr = skapaGaStyr({ yta, sikte, vid: { anvand() → bool, hoppa(), ut(), slappt() } })
//     yta     elementet som tar emot fingret: dra det dit figuren ska gå, som i 3D-Gruvan
//     sikte() figurens mitt på skärmen
//   styr.dir()      { x, y }, −1..1. y < 0 = framåt
//   styr.pekar()    kommer riktningen från fingret?
//   styr.knapp(dir) riktningen från knapparna på skärmen, null = släppt
//   styr.slapp()    släpper allt som hålls nere
//   styr.stada()
//
// Samma styrning som 3D-Gruvan (adventure/input.js). Den lever så länge eleven går i rummen, så en tangent som hålls
// nere fortsätter gälla i nästa rum. Tappar fönstret fokus får vi aldrig veta att tangenten släpps: då släpps allt.
// ============================================================================

import { createInput } from "../adventure/input.js";

const skriver = (el) => !!el?.closest?.("input, textarea, select, [contenteditable]");

export function skapaGaStyr({ yta, sikte, vid }) {
  let knappar = null;
  // input.js får bara de tangenter som är till rummet. Den lyssnar på det här i stället för på fönstret.
  const till = {};
  const input = createInput({
    onInteract({ farHoppa }) {
      if (!vid.anvand() && farHoppa) vid.hoppa(); // en tapp hoppar när inget finns att använda
    },
    target: { addEventListener: (typ, fn) => { till[typ] = fn; }, removeEventListener: (typ) => { delete till[typ]; } },
    pointerTarget: yta,
    getAimOrigin: sikte,
  });

  function slapp() {
    knappar = null;
    vid.slappt?.();
    input.setFrozen(true);
    input.setFrozen(false);
  }

  function ner(e) {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || skriver(e.target) || e.target?.closest?.("dialog")) return;
    const mellanslag = e.key === " " || e.key === "Spacebar";
    if ((mellanslag || e.key === "Enter") && e.target?.closest?.("button, a, summary")) return; // knappens egna
    if (e.key === "Escape") {
      e.preventDefault();
      vid.ut();
    } else if (mellanslag) {
      e.preventDefault();
      if (!e.repeat) vid.hoppa();
    } else {
      if (e.repeat && e.key.startsWith("Arrow")) e.preventDefault(); // annars rullar sidan
      till.keydown?.(e);
    }
  }
  function upp(e) {
    if (e.key === "Meta") slapp(); // Mac säger inte till om tangenter som släpps medan Cmd hålls nere
    else till.keyup?.(e);
  }
  const vidDold = () => { if (document.hidden) slapp(); };
  /** Ett högerklick kan svälja att knappen släpps. */
  function vidMeny(e) {
    e.preventDefault();
    slapp();
  }

  const lyssnar = [[window, "keydown", ner], [window, "keyup", upp], [window, "blur", slapp], [document, "visibilitychange", vidDold], [yta, "contextmenu", vidMeny]];
  for (const [mal, typ, fn] of lyssnar) mal.addEventListener(typ, fn);

  return {
    dir: () => knappar ?? input.dir(),
    pekar: () => !knappar && input.pekar(),
    knapp(dir) { knappar = dir && (dir.x || dir.y) ? dir : null; },
    slapp,
    stada() {
      for (const [mal, typ, fn] of lyssnar) mal.removeEventListener(typ, fn);
      input.destroy();
    },
  };
}
