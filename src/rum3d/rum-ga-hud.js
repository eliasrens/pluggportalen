// ============================================================================
// Rummet i 3D (#1012): knapparna när eleven går i rummet.
//
//   const hud = skapaGaHud({ vid })      vid { ut(), anvand(), hoppa(), knapp({ x, y } | null) }
//   hud.delar                 elementen som ska läggas i rummet
//   hud.tips(text | null)     "Tryck E: sätt dig" eller "Tryck E för att sova". Går att trycka på, och är knappen på en pekskärm
//   hud.slapp()               fingret släppte pilarna, till exempel när fönstret tappade fokus
//   hud.stada()
//
// Pilarna och Hoppa syns bara på en pekskärm (.rum3d-finger, rum-sida.js). Ett finger kan glida mellan pilarna.
// ============================================================================

const DOD = 0.22; // del av plattans halva bredd: mitt på den händer inget
const FOR_ATT = "för att ";
const PILAR = [["fram", "▲"], ["vanster", "◀"], ["hoger", "▶"], ["bak", "▼"]];

/** Var på plattan fingret är → riktningen. Snett = båda. */
export function plattRiktning(x, y, { left, top, width, height }) {
  const u = ((x - left) / width) * 2 - 1, v = ((y - top) / height) * 2 - 1;
  return { x: Math.abs(u) < DOD ? 0 : Math.sign(u), y: Math.abs(v) < DOD ? 0 : Math.sign(v) };
}

function knapp(cls, html, gor) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = `varld-knapp ${cls}`;
  b.innerHTML = html;
  b.addEventListener("click", gor);
  return b;
}

export function skapaGaHud({ vid }) {
  const ut = knapp("rum3d-mobleraknapp", "🛋️ <span>Möblera</span>", vid.ut);
  ut.title = "Tillbaka till möbleringen (Escape)";
  const anvand = knapp("rum3d-anvand", `<span class="rum3d-tryck">Tryck E: </span><span class="rum3d-gor"></span>`, vid.anvand);
  const [tryck, gor] = anvand.children;
  anvand.hidden = true;
  const hoppa = knapp("rum3d-hoppa", "Hoppa", () => {});
  hoppa.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    vid.hoppa();
  });

  const platta = document.createElement("div");
  platta.className = "rum3d-pilar";
  platta.setAttribute("aria-hidden", "true"); // på tangentbordet gör pilarna samma sak
  platta.innerHTML = PILAR.map(([id, tecken]) => `<i class="rum3d-pil-${id}">${tecken}</i>`).join("");
  let finger = null;

  function visa(dir) {
    const pa = { fram: dir?.y < 0, bak: dir?.y > 0, vanster: dir?.x < 0, hoger: dir?.x > 0 };
    PILAR.forEach(([id], i) => platta.children[i].classList.toggle("rum3d-nere", !!pa[id]));
    vid.knapp(dir);
  }
  function slapp() {
    if (finger === null) return;
    finger = null;
    visa(null);
  }
  const styr = (e) => visa(plattRiktning(e.clientX, e.clientY, platta.getBoundingClientRect()));
  platta.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    if (finger !== null) return;
    finger = e.pointerId;
    try {
      platta.setPointerCapture(finger);
    } catch { /* redan släppt */ }
    styr(e);
  });
  platta.addEventListener("pointermove", (e) => { if (e.pointerId === finger) styr(e); });
  for (const typ of ["pointerup", "pointercancel", "lostpointercapture"]) platta.addEventListener(typ, (e) => { if (e.pointerId === finger) slapp(); });
  for (const el of [platta, hoppa]) el.addEventListener("contextmenu", (e) => e.preventDefault());

  const delar = [ut, anvand, platta, hoppa];
  return {
    delar,
    tips(text) {
      anvand.hidden = !text;
      if (!text) return;
      const lang = text.startsWith(FOR_ATT);
      tryck.textContent = lang ? `Tryck E ${FOR_ATT}` : "Tryck E: "; // syns inte på en pekskärm
      gor.textContent = lang ? text.slice(FOR_ATT.length) : text;
    },
    slapp,
    stada() {
      slapp();
      for (const d of delar) d.remove();
    },
  };
}
