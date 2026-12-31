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
//   vard.klack() → Promise       kläck äggen som är klara, och fråga vad det första ska heta
//   vard.stang() → bool          var den öppen?
//
// En sak i taget skrivs, i ordning, och på eleven som öppnade rummet. Efteråt läses eleven om (spar.farsk), så att rummet
// visar det som servern har.
// ============================================================================

import { saveAnimalName } from "../data-animals.js";
import { saveFarmAnimalName } from "../data-farm.js";
import { currentStudentId, getStudentData, invalidateStudentData } from "../data.js";
import { cleanPetName, eatApple, hatchReadyPets, setPetName } from "../data-pet.js";
import { newAppleId, pickUpApple, placeApple } from "../data-pet-mat.js";
import { confetti } from "../fx.js";
import { helskarmElement } from "../helskarm.js";
import { renderTopbar } from "../ui.js";
import { hamtaGava } from "./djur-gard.js";
import { djurKort } from "./djur-kort.js";
import { hungrig, matTill, vaxte } from "./djur-mat.js";
import { till2d } from "./djur-matbitar.js";
import { skapaDjurpanel } from "./djur-panel.js";
import { djurNyckel } from "./rum-ledigt.js";

const NARA = 3.2; // meter: går eleven längre bort än så stängs panelen
const TEXT = {
  fel: "Det gick inte just nu. Försök igen om en stund.",
  namn: "Skriv ett namn först! ✏️",
  klackt: "Ett ägg har kläckts i ditt rum! 🎉",
  klacktAnnat: "Ett av dina ägg har kläckts! 🎉",
  matBorta: "Den maten är redan borta.",
  draken: "Draken gick inte att hämta just nu. Försök igen om en stund.",
};
const DOP = { husdjur: setPetName, djur: saveAnimalName, gard: saveFarmAnimalName };

export function skapaVard({ meId, rummet, visa, djuret, namnet, gang, lek, bitar }) {
  let nyckel = null, doper = false, stangd = false, nyklackt = null;
  let ko = Promise.resolve();
  const panel = skapaDjurpanel({
    vid: {
      klappa: () => klappa(nyckel),
      ge: (id) => ge(nyckel, id),
      plocka: () => { for (const b of bitar()) plocka(b.id); },
      dop: (text) => dop(nyckel, text),
      gava: () => gava(nyckel),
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
        const res = await fn();
        if (res?.ok === false) invalidateStudentData(meId); // servern har något annat än det som visas
        return res;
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
    const { m } = rummet(), dit = till2d(gang.ledigVid(djur.nyckel, bitar()) ?? { x: 0, z: 0 }, m.rum), id = newAppleId();
    gang.matFor(id, djur.nyckel);
    return (await placeApple(dit.x, dit.y, meId, id, m.rum.index)).ok;
  }

  async function ge(n, id) {
    const djur = djuret(n), { spar } = rummet();
    const mat = djur && matTill(djur, spar.sd, namnet(djur)).knappar.find((k) => k.nyckel === id);
    if (!mat) return;
    beratta(n, await fran(() => mat.ge({ meId, laggUt })));
  }
  async function gava(n) {
    const djur = djuret(n);
    if (djur) beratta(n, await fran(() => hamtaGava(djur, namnet(djur), meId)));
    renderTopbar().catch(() => {}); // mynten i sidomenyn
  }
  function beratta(n, res) {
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

  async function plocka(matId) {
    const res = await skriv(() => pickUpApple(matId, meId));
    if (res && !res.ok) sag(TEXT.matBorta);
  }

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
    if (nyklackt === n) nyklackt = null;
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

  function oppna(n) {
    if (nyckel !== n) {
      nyckel = n;
      doper = false;
      panel.oppna(djuret(n).namn);
    }
    folj();
    if (nyckel) panel.el.focus();
  }
  function skot(n) {
    const djur = djuret(n);
    if (!djur) return;
    if (djur.sort === "drake") return void draken(n);
    klappa(n);
    oppna(n);
  }

  async function klack() {
    const res = await skriv(() => hatchReadyPets(meId), { tyst: true });
    if (!res?.justHatchedIds?.length || stangd) return;
    const { m, gang: eleven } = rummet(), nya = res.justHatchedIds.map(djurNyckel), har = nya.find((n) => gang.plats(n));
    fira();
    sag(har ? TEXT.klackt : TEXT.klacktAnnat);
    if (!har || !m || m.hall || panel.el.contains(document.activeElement)) return; // eleven håller på med något annat
    nyklackt = har;
    if (!eleven.inne) {
      m.valj(har);
      visa();
    }
    oppna(har); // går eleven i rummet öppnas den bara om hen står nära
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
    panel.visa(djurKort(djur, { sd: rummet().spar.sd, namn: namnet(djur), bitar: bitar().length, doper, nyklackt: nyklackt === nyckel }));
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
    el: panel.el, skot, folj, at, plocka, klack, stang,
    get nyckel() { return nyckel; },
    langtBort: () => !!nyckel && lamnat(),
    slapp() {
      stangd = true;
      stang();
      panel.el.remove();
    },
  };
}
