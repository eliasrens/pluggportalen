// ============================================================================
// Rummet i 3D (#1011): knapparna och raderna ovanpå rummet.
//
//   const hud = skapaHud({ titel, helskarm, namn, vid })
//     titel      elementet i toppraden där rumsknapparna läggs
//     helskarm   createFullscreenButton(…) | null
//     namn(nyckel) → text
//     vid        { bytRum(i), angra(), vrid(), iLadan(), stallNer(), avbryt(), snurra(rad), zooma(gånger), hem(), gaIn(), kvall(), skot() }
//   hud.delar                 elementen som ska läggas i rummet
//   hud.visa({ m, tips, drar })   läser läget ur möbleringen. tips = raden som står kvar så länge den gäller,
//                             drar = pekaren håller i saken, så knapparna för tangentbordet behövs inte
//   hud.kvall(pa)             är det kväll?
//   hud.sag(text)             ett besked som försvinner efter en stund
//   hud.osparat(text | "")    raden om att rummet inte är sparat, tills det är det
//   hud.stada()
// ============================================================================

const SAG_MS = 6000;
const VARV = Math.PI / 4;

const ikon = (d) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const IKON = {
  vanster: ikon('<path d="M4 4v6h6"/><path d="M4.6 10a8 8 0 1 1-.4 5"/>'),
  hoger: ikon('<path d="M20 4v6h-6"/><path d="M19.4 10a8 8 0 1 0 .4 5"/>'),
  narmare: ikon('<path d="M12 5v14M5 12h14"/>'),
  langre: ikon('<path d="M5 12h14"/>'),
  hem: ikon('<path d="M4 11l8-7 8 7M6 10v10h12V10"/>'),
  angra: ikon('<path d="M9 5L4 10l5 5"/><path d="M4 10h10a6 6 0 0 1 0 12h-3"/>'),
  lada: ikon('<path d="M12 3v10M8 9l4 4 4-4"/><path d="M4 14v6h16v-6"/>'),
  ja: ikon('<path d="M5 13l5 5L20 7"/>'),
  nej: ikon('<path d="M6 6l12 12M18 6L6 18"/>'),
  kvall: ikon('<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>'),
};
const VY = [
  ["vanster", "Snurra rummet åt vänster", (v) => v.snurra(-VARV)],
  ["hoger", "Snurra rummet åt höger", (v) => v.snurra(VARV)],
  ["narmare", "Närmare", (v) => v.zooma(0.85)],
  ["langre", "Längre bort", (v) => v.zooma(1.18)],
  ["hem", "Visa hela rummet", (v) => v.hem()],
];

function knapp({ cls = "", html, namn, gor }) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = `varld-knapp ${cls}`;
  b.innerHTML = html;
  if (namn) {
    b.title = namn;
    b.setAttribute("aria-label", namn);
  }
  b.addEventListener("click", gor);
  return b;
}
function ruta(cls, attribut = {}) {
  const el = document.createElement("div");
  el.className = cls;
  for (const [n, v] of Object.entries(attribut)) el.setAttribute(n, v);
  return el;
}

export function skapaHud({ titel, helskarm, namn, vid }) {
  const vy = ruta("rum3d-vy", { role: "group", "aria-label": "Titta runt" });
  vy.append(...VY.map(([id, text, gor]) => knapp({ cls: "rum3d-vy-knapp", html: IKON[id], namn: text, gor: () => gor(vid) })));
  const kvall = knapp({ cls: "rum3d-vy-knapp rum3d-alltid", html: IKON.kvall, namn: "Kväll", gor: () => vid.kvall() });
  vy.append(kvall);
  if (helskarm) {
    helskarm.el.classList.add("rum3d-alltid"); // också när eleven går i rummet
    vy.append(helskarm.el);
  }

  const rad = ruta("rum3d-verktyg", { role: "group", "aria-label": "Möblera" });
  const text = (ik, t) => `${IKON[ik]}<span>${t}</span>`;
  const angra = knapp({ html: text("angra", "Ångra"), gor: vid.angra });
  const vrid = knapp({ html: text("hoger", "Vrid"), namn: "Vrid (R)", gor: vid.vrid });
  const iLadan = knapp({ html: text("lada", "Lägg i lådan"), namn: "Lägg i lådan (Delete)", gor: vid.iLadan });
  const skot = knapp({ cls: "rum3d-skot", html: "🐾 <span>Sköt om</span>", gor: vid.skot });
  const stallNer = knapp({ html: text("ja", "Ställ ner"), namn: "Ställ ner (Enter)", gor: vid.stallNer });
  const avbryt = knapp({ html: text("nej", "Avbryt"), namn: "Avbryt (Escape)", gor: vid.avbryt });
  const vald = ruta("rum3d-vald", { "aria-live": "polite" });
  const gaIn = knapp({ cls: "rum3d-gain", html: "<span>Gå in i rummet</span>", gor: vid.gaIn });
  rad.append(angra, vald, skot, vrid, iLadan, stallNer, avbryt, gaIn);

  const besked = ruta("rum3d-besked", { role: "status" });
  const osparat = ruta("rum3d-osparat", { role: "alert", hidden: "" });
  let timer = 0, sagt = "", tipset = "", rum = "";

  function skriv() {
    const t = sagt || tipset;
    if (besked.textContent !== t) besked.textContent = t;
    besked.hidden = !t;
  }

  /** Alla rum eleven köpt, eller raden om att det finns fler att köpa. */
  function visaRum(m) {
    const nytt = JSON.stringify([m.rum.index, m.rumLista.map((r) => r.storlek)]);
    if (nytt === rum && titel.firstChild) return;
    rum = nytt;
    if (m.antalRum === 1) {
      titel.innerHTML = `<span>Mitt rum 🛏️</span><a class="rum3d-fler" href="#/elev/shop">Fler rum finns i shoppen.</a>`;
      return;
    }
    const fokus = titel.contains(document.activeElement);
    titel.replaceChildren(...m.rumLista.map((r) => {
      const litet = r.storlek === "litet", b = knapp({
        cls: `rum3d-rum${litet ? " rum3d-litet" : ""}`, html: `<i>Rum </i>${r.index + 1}`,
        namn: `Rum ${r.index + 1}${litet ? ", litet" : ""}`, gor: () => vid.bytRum(r.index),
      });
      b.setAttribute("aria-pressed", String(r.index === m.rum.index));
      return b;
    }));
    const aktiv = titel.children[m.rum.index];
    if (fokus) aktiv.focus();
    aktiv.scrollIntoView?.({ block: "nearest", inline: "nearest" });
  }

  return {
    delar: [vy, rad, besked, osparat],
    visa({ m, tips, drar }) {
      visaRum(m);
      const { hall } = m, nyckel = hall?.id ?? m.vald;
      angra.disabled = !m.kanAngra;
      vald.textContent = nyckel ? namn(nyckel) : "";
      vald.hidden = iLadan.hidden = !nyckel;
      vrid.hidden = !(hall ? m.kanVridaHall : m.kanVrida);
      angra.hidden = gaIn.hidden = !!hall;
      skot.hidden = !!hall || !nyckel?.startsWith("djur:");
      stallNer.hidden = avbryt.hidden = !hall || drar;
      stallNer.disabled = !hall?.ok;
      tipset = tips;
      skriv();
    },
    kvall(pa) { kvall.setAttribute("aria-pressed", String(pa)); },
    sag(t) {
      clearTimeout(timer);
      sagt = t;
      skriv();
      timer = setTimeout(() => {
        sagt = "";
        skriv();
      }, SAG_MS);
    },
    osparat(t) {
      osparat.textContent = t;
      osparat.hidden = !t;
    },
    stada() {
      clearTimeout(timer);
      helskarm?.destroy();
      titel.replaceChildren();
      for (const d of [vy, rad, besked, osparat]) d.remove();
    },
  };
}
