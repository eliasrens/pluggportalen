// ============================================================================
// Rummet i 3D (#1012): in i rummet och ut till möbleringen igen.
//
//   const gang = skapaGang({ rot, yta, titel, lugnt, ljus, avatar, stangOverst, rummet, vid })
//     titel      elementet med rumsknapparna. Det ligger utanför rot
//     stangOverst() → bool   stänger menyn eller panelen som ligger ovanpå rummet, om någon är öppen
//     avatar() → { avatarId, avatarItems }
//     rummet() → { scen, m, spar, hud, pausad }     det som är öppet just nu, scen = null när 3D inte går att visa
//     vid { in(), ut(), bytRum(i), visa(), losa() }   sidan stänger av möbleringen, och slår på den igen
//   gang.inne                 rum-inne.js, eller null när eleven möblerar
//   gang.gaIn(), gang.gaUt()
//   gang.nyttRum(rum, fran)   ett annat rum, in genom dörren mot rummet `fran`
//   gang.nyaKlader()
//   gang.avsluta()            scenen försvinner. Eleven kommer tillbaka till samma plats nästa gång
//   gang.stada()
// ============================================================================

import { FIGUR_BREDD } from "../tre/figur-bild.js";
import { laddaUtseende } from "./rum-figur.js";
import { skapaGaHud } from "./rum-ga-hud.js";
import { harPlats, skapaInne } from "./rum-inne.js";

const FIGUR_MS = 4000; // så länge väntar eleven som mest på sin figur
const YTA = {
  moblera: "Rummet. Välj en sak med pilarna, lyft den med Enter.",
  inne: "Rummet. Gå med pilarna, använd saker med E och hoppa med mellanslag. Escape går tillbaka till möbleringen.",
};
const TEXT = {
  tangenter: "Gå med pilarna eller WASD. Hoppa med mellanslag.",
  finger: "Dra fingret dit du vill gå, eller använd pilarna.",
  fullt: "Rummet är fullt, så det finns ingenstans att stå. Lägg en möbel i lådan först.",
  figur: "Din figur gick inte att visa. Försök igen.",
};
const FINGER = "rum3d-finger", INNE = "rum3d-inne";

export function skapaGang({ rot, yta, titel, lugnt, ljus, avatar, stangOverst, rummet, vid, laddaFigur = laddaUtseende }) {
  let inne = null, knappar = null, figur = null, pa = null, plats = null, paVag = false, stangd = false;
  yta.setAttribute("aria-label", YTA.moblera);

  const klader = () => {
    const { avatarId, avatarItems } = avatar();
    return JSON.stringify([avatarId, avatarItems]);
  };
  /** Släpper en figur i 3D som aldrig visades. Den som syns i rummet släpper rum-inne.js. */
  const kasta = (f) => { if (f && f !== pa) f.klar.then((u) => u.slapp?.(), () => {}); };
  /** Elevens figur, i de kläder hen har när den är klar. Byter hen under tiden hämtas de nya. → { nyckel, klar, utseende } */
  async function hamtaFigur() {
    while (!stangd) {
      const nyckel = klader();
      if (figur?.nyckel !== nyckel) {
        kasta(figur);
        figur = { nyckel, klar: laddaFigur({ ...avatar(), T: rummet().scen?.tre.T, lugnt, bredd: FIGUR_BREDD, gransMs: FIGUR_MS }) };
      }
      const denna = figur;
      try {
        denna.utseende = await denna.klar;
        if (figur === denna && klader() === nyckel) return denna;
      } catch (err) {
        if (figur === denna) figur = null; // nästa gång görs ett nytt försök
        if (klader() === nyckel) throw err;
      }
    }
    return null;
  }

  async function gaIn() {
    const { scen, m, spar, hud, pausad } = rummet();
    if (inne || paVag || !scen || m.hall || pausad) return;
    if (!harPlats(m.rum)) return hud.sag(TEXT.fullt);
    spar.nu();
    paVag = true;
    let ny = null;
    try {
      ny = await hamtaFigur();
    } catch (err) {
      console.warn("Rummet i 3D: figuren gick inte att rita", err);
    } finally {
      paVag = false;
    }
    if (rummet().scen !== scen || m.hall || rummet().pausad) return; // rummet stängdes eller pausades, eller eleven tog upp en möbel under tiden
    if (!ny) return hud.sag(TEXT.figur);
    if (!harPlats(m.rum)) return hud.sag(TEXT.fullt);

    m.valj(null);
    vid.in();
    rot.classList.add(INNE);
    yta.setAttribute("aria-label", YTA.inne);
    knappar = skapaGaHud({ vid: { ut: gaUt, anvand: () => inne?.anvand(), hoppa: () => inne?.hoppa(), knapp: (dir) => inne?.styr.knapp(dir) } });
    rot.append(...knappar.delar);
    hud.sag(rot.classList.contains(FINGER) ? TEXT.finger : TEXT.tangenter);
    pa = ny;
    inne = skapaInne({
      scen, utseende: ny.utseende, lugnt, yta, rum: m.rum, plats,
      vid: {
        tips: (text) => knappar.tips(text), sag: hud.sag, gaTill: vid.bytRum, visa: vid.visa, losa: vid.losa, slappt: () => knappar?.slapp(),
        ut: () => { if (!stangOverst()) gaUt(); }, // Escape
        arTand: (nyckel) => !ljus.slackta.has(nyckel),
        tand(nyckel, pa) {
          scen.tand(nyckel, pa);
          ljus.spara();
        },
        get spar() { return rummet().spar; },
      },
    });
    vid.visa();
    yta.focus();
  }

  function avsluta() {
    if (!inne) return;
    plats = inne.plats;
    inne.stada();
    knappar.stada();
    inne = knappar = null;
    // Figuren i 3D är släppt, och en reserv ska inte bli kvar: nästa gång laddas figuren på nytt.
    if (figur === pa && (pa.utseende.figur3d || pa.utseende.reserv)) figur = null;
    pa = null;
    rot.classList.remove(INNE);
    yta.setAttribute("aria-label", YTA.moblera);
  }
  function gaUt() {
    if (!inne) return;
    avsluta();
    rummet().hud.sag("");
    vid.ut();
    yta.focus();
  }

  /** Ett nytt rum tonas in. Styrningen gäller hela tiden. */
  function tona() {
    if (lugnt) return;
    const slor = document.createElement("div");
    slor.className = "rum3d-slor";
    slor.addEventListener("animationend", () => slor.remove());
    yta.append(slor);
  }

  /** Pilarna på skärmen visas för den som använder fingret, inte för den som använder musen. */
  const vidPekare = (e) => { if (e.pointerType) rot.classList.toggle(FINGER, e.pointerType === "touch"); };
  /** En knapp som eleven klickat på ska inte ta emot mellanslag när hen går. */
  const vidKlick = (e) => { if (inne && e.detail > 0 && e.target.closest("button")) yta.focus(); };
  rot.addEventListener("pointerdown", vidPekare, true);
  for (const el of [rot, titel]) el.addEventListener("click", vidKlick);
  rot.classList.toggle(FINGER, matchMedia("(pointer: coarse)").matches);

  return {
    get inne() { return inne; },
    gaIn,
    gaUt,
    avsluta,
    nyttRum(rum, fran) {
      inne.satRum(rum, { fran });
      tona();
    },
    async nyaKlader() {
      if (!inne) return; // annars ritas de när eleven går in
      const ny = await hamtaFigur().catch(() => null);
      if (!ny || !inne || ny === pa) return;
      pa = ny;
      inne.byt(ny.utseende);
    },
    stada() {
      avsluta();
      stangd = true;
      kasta(figur);
      figur = null;
      rot.removeEventListener("pointerdown", vidPekare, true);
      for (const el of [rot, titel]) el.removeEventListener("click", vidKlick);
    },
  };
}
