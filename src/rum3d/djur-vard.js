// ============================================================================
// Rummet i 3D (#1018): eleven klappar, matar och döper sina djur. Allt sparas med appens egna funktioner, inget här.
//
//   const vard = skapaVard({ meId, rummet, visa, djuret, namnet, gang, lek, bitar })
//     djuret(nyckel) → rad ur djurMed      lek() → djur-lek.js | null      bitar() → maten på golvet i rummet
//   vard.el                      panelen
//   vard.nyckel                  djuret som panelen visar, eller null
//   vard.skot(nyckel)            klappa djuret och öppna panelen. Draken har sin egen panel
//   vard.folj()                  rummet har ritats om: panelen visar det som gäller nu, eller stängs
//   vard.at(nyckel, matId)       ett djur är framme vid maten
//   vard.plocka(matId)
//   vard.stang() → bool          var den öppen?
//
// En sak i taget skrivs, i ordning, och på eleven som öppnade rummet. Efteråt läses eleven om (spar.farsk), så att rummet
// visar det som servern har.
// ============================================================================

import { saveAnimalName } from "../data-animals.js";
import { saveFarmAnimalName } from "../data-farm.js";
import { currentStudentId, getStudentData } from "../data.js";
import { cleanPetName, eatApple, setPetName } from "../data-pet.js";
import { newAppleId, pickUpApple, placeApple } from "../data-pet-mat.js";
import { confetti } from "../fx.js";
import { helskarmElement } from "../helskarm.js";
import { djurKort } from "./djur-kort.js";
import { hungrig, matTill, vaxte } from "./djur-mat.js";
import { till2d } from "./djur-matbitar.js";
import { skapaDjurpanel } from "./djur-panel.js";

const NARA = 3.2; // meter: går eleven längre bort än så stängs panelen
const TEXT = {
  fel: "Det gick inte just nu. Försök igen om en stund.",
  namn: "Skriv ett namn först! ✏️",
  draken: "Draken gick inte att hämta just nu. Försök igen om en stund.",
};
const DOP = { husdjur: setPetName, djur: saveAnimalName, gard: saveFarmAnimalName };

export function skapaVard({ meId, rummet, visa, djuret, namnet, gang, lek, bitar }) {
  let nyckel = null, doper = false, stangd = false;
  let ko = Promise.resolve();
  const panel = skapaDjurpanel({
    vid: {
      klappa: () => klappa(nyckel),
      ge: (id) => ge(nyckel, id),
      plocka: () => { for (const b of bitar()) plocka(b.id); },
      dop: (text) => dop(nyckel, text),
      bytNamn() {
        doper = true;
        folj();
        panel.skriv();
      },
      lada() {
        iLadan(nyckel);
      },
      stang: () => stang(),
      tangent,
    },
  });

  const sag = (text) => { if (text && !stangd) rummet().hud?.sag(text); };
  const fira = () => confetti(90, helskarmElement() ?? document.body);

  /** Kör `fn` när det som är på väg är klart, och visar sedan det som gäller. Går det inte blir svaret null. tyst = säg inget om det */
  function skriv(fn, { tyst = false } = {}) {
    const { spar } = rummet();
    const denna = ko.then(async () => {
      if (currentStudentId() !== meId) return null;
      try {
        return await fn();
      } catch (err) {
        console.warn("Rummet i 3D: djuren", err);
        if (!tyst) sag(TEXT.fel);
        return null;
      } finally {
        const sd = currentStudentId() === meId ? await getStudentData(meId).catch(() => null) : null;
        if (sd && !stangd && rummet().spar === spar) {
          spar.farsk(sd);
          visa();
        }
      }
    });
    ko = denna.catch(() => {});
    return denna;
  }
  /** Som skriv, från en knapp i panelen. Knapparna väntar så länge, så att inget ges två gånger. */
  async function fran(fn) {
    panel.upptagen(true);
    try {
      return await skriv(fn);
    } finally {
      panel.upptagen(false);
    }
  }

  function iLadan(n) {
    const { m } = rummet();
    m?.valj(n);
    if (m?.vald === n) sag(m.iLadan().text);
    visa();
  }

  function klappa(n) {
    const djur = djuret(n);
    if (djur && djur.sort !== "agg" && djur.sort !== "drake") lek()?.klappa(n, { rygg: djur.sort === "husdjur" });
  }

  /** En bit Mysterymat bredvid djuret. → gick det? */
  async function laggUt(djur) {
    const { m } = rummet(), dit = till2d(gang.ledigVid(djur.nyckel, bitar()) ?? { x: 0, z: 0 }, m.rum);
    return (await placeApple(dit.x, dit.y, meId, newAppleId(), m.rum.index)).ok;
  }

  async function ge(n, id) {
    const djur = djuret(n), { spar } = rummet();
    const mat = djur && matTill(djur, spar.sd, namnet(djur)).knappar.find((k) => k.nyckel === id);
    if (!mat) return;
    const res = await fran(() => mat.ge({ meId, laggUt }));
    if (!res) return;
    if (res.hjarta) lek()?.hjartan(n, "💚");
    if (res.fira && !stangd) fira();
    sag(res.text);
  }

  async function at(n, matId) {
    const djur = djuret(n);
    const res = djur && hungrig(djur) ? await skriv(() => eatApple(djur.id, matId, meId), { tyst: true }) : null;
    if (!res?.ok) return gang.slappMat(matId);
    lek()?.hjartan(n, "💚");
    if (!res.stageUp || stangd) return;
    fira();
    sag(vaxte(namnet(djur), res));
  }

  const plocka = (matId) => skriv(() => pickUpApple(matId, meId));

  async function dop(n, text) {
    const djur = djuret(n), rent = cleanPetName(text);
    if (!rent) {
      sag(TEXT.namn);
      return panel.skriv();
    }
    if (!djur || !DOP[djur.sort]) return;
    const res = await fran(() => DOP[djur.sort](djur.id, rent, meId));
    if (!res) return;
    if (!res.ok) return sag(TEXT.fel);
    if (nyckel === n) doper = false;
    folj();
    if (!stangd) fira();
    sag(`${rent} – vilket fint namn! 💚`);
  }

  /** Samma panel som i Bråkresan: namnet, stjärnorna och guldjakten. */
  async function draken(n) {
    const { rot } = rummet();
    try {
      const [{ oppnaDrakpanel }, { getState }] = await Promise.all([import("../brakresan/drakpanel.js"), import("../brakresan/data.js")]);
      const state = await getState(meId);
      if (stangd || currentStudentId() !== meId) return;
      await oppnaDrakpanel({
        state, fokusTillbaka: rot?.querySelector(".rum3d-yta"),
        onNamn: () => skriv(async () => {}),
        atgarder: [{ text: "Låt draken vila i lådan 🐾", gor: () => iLadan(n) }],
        onJakt: () => import("../ui.js").then((u) => u.renderTopbar()).catch(() => {}),
      });
    } catch (err) {
      console.warn("Rummet i 3D: draken", err);
      sag(TEXT.draken);
    }
  }

  function skot(n) {
    const djur = djuret(n);
    if (!djur) return;
    if (djur.sort === "drake") return void draken(n);
    klappa(n);
    if (nyckel !== n) {
      nyckel = n;
      doper = false;
      panel.oppna(djur.namn);
    }
    folj();
    if (nyckel) panel.el.focus();
  }

  function stang() {
    if (!nyckel) return false;
    const fokus = panel.el.contains(document.activeElement);
    nyckel = null;
    doper = false;
    panel.stang();
    if (fokus) rummet().rot?.querySelector(".rum3d-yta").focus();
    return true;
  }

  /** Bort från djuret? När eleven möblerar gäller det valda, och när hen går det hen står vid. */
  function lamnat() {
    const { m, gang: eleven } = rummet(), plats = gang.plats(nyckel), har = eleven.inne?.plats;
    if (!m || !djuret(nyckel) || !plats) return true;
    return har ? Math.hypot(har.x - plats.x, har.z - plats.z) > NARA : m.vald !== nyckel || !!m.hall;
  }

  function folj() {
    if (!nyckel) return;
    if (lamnat()) return void stang();
    const djur = djuret(nyckel);
    panel.visa(djurKort(djur, { sd: rummet().spar.sd, namn: namnet(djur), bitar: bitar().length, doper }));
  }

  /** Bokstäver i namnfältet ska inte flytta figuren, och pilarna i panelen inte möblerna. */
  function tangent(e) {
    if (e.key === "Escape") {
      e.preventDefault();
      stang();
    }
    if (e.key === "Escape" || !rummet().gang.inne || e.target.closest("input")) e.stopPropagation();
  }

  return {
    el: panel.el, skot, folj, at, plocka, stang,
    get nyckel() { return nyckel; },
    langtBort: () => !!nyckel && lamnat(),
    slapp() {
      stangd = true;
      stang();
      panel.el.remove();
    },
  };
}
