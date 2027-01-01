// ============================================================================
// Figurerna i 3D (#1032): en figur med kläder, som anroparen ställer i sin egen scen. T = three-modulen
// (laddaThree i tre/tre-ladda.js). Den här filen laddas bara med import(), aldrig i bootgrafen (#271).
//
//   import { saknasI3d } from "../figur3d/register.js";                 utan three
//   if (saknasI3d(avatarId, avatarItems).length) … visa avatarMarkup …
//
//   const figur = skapaFigur(T, { avatarId, avatarItems, lugnt });
//   scen.add(figur.grupp);
//   await figur.klar;                    { visas, saknas }
//   figur.satRorelse("sitta", { hojd: 0.5 });
//   if (figur.stega(dt)) … rita …
//   await figur.kla(avatarItems);        { visas, saknas }
//   figur.hatthojd();                    meter från hjässan till hattens topp i sängen, 0 utan hatt
//   figur.slapp();
//
// Hela gränssnittet står i docs/FIGURER-3D.md.
// ============================================================================

import { antalNat, antalTrianglar, byggGeo, byggMaterial, byggSkugga, dela } from "./bygg.js";
import { PER_METER } from "./delar.js";
import { medUppstick } from "./genom.js";
import { liggvinkel } from "./handsaker.js";
import { medDetalj, normaler } from "./nat.js";
import { REGISTER, STANDARD, figurLaddare, saknasI3d } from "./register.js";
import { GANGFART, HOPP_TID, LANGT, LUGN_DEL, RORELSER, VILA, blanda, gangKlocka, stallning } from "./rorelser.js";
import { ligglage } from "./ryggsaker.js";
import { byggSkelett } from "./skelett.js";

export { GANGFART, RORELSER, saknasI3d };

const OVERGANG = 0.3; // sekunder mellan två rörelser
const INTILL_TAKT = 7; // så mjukt dras det den bär in när en möbel är nära, också med minskad rörelse
const STEGBYTE = 0.15; // sekunder: så mjukt blir stegen längre och kortare när tempot ändras
const ENKEL = 0.5; // den enklare formen har hälften så många steg åt varje håll, alltså runt en fjärdedel av trianglarna
const RACKVIDD = 1.8; // meter från figurens mitt: allt den når och bär, till kamerans bortsållning
const SITTER_LIGGER = new Set(["sitta", "sova"]);

/**
 * @param {object} T  three-modulen
 * @param {object} o
 * @param {string|null} o.avatarId       som i avatars.js. Tomt = standardfiguren
 * @param {{stage?: number, branch?: string|null}} [o.evo]   senare utseende, som till characterSvg. Utelämnas = steg 1
 * @param {string[]} [o.avatarItems]     burna klädsaker, som till avatarMarkup
 * @param {string} [o.rorelse]           rörelsen från början
 * @param {boolean} [o.lugnt]            prefers-reduced-motion: stilla ställningar, direkt på plats
 * @param {boolean} [o.andas]            false = helt stilla när figuren står, sitter eller sover
 * @param {boolean} [o.enkel]            den enklare formen, till figurer på håll
 * @param {object} [o.register]          bara till tester och provsidan
 */
export function skapaFigur(T, { avatarId, evo, avatarItems = [], rorelse = "sta", lugnt = false, andas = true, enkel = false, register = REGISTER }) {
  const id = avatarId || STANDARD;
  const grupp = new T.Group(), inre = new T.Group(); // inre göms när något saknas, grupp är anroparens
  grupp.name = `figur:${id}`;
  grupp.add(inre);
  let slappt = false, senaste = null; // senaste = löftet för det klädval som gäller
  let kropp = null; // { recept, bas, skelett, material, skugga, meshar } när receptet är laddat
  let burna = []; // recepten för kläderna som syns
  // nu = rörelsen, sedan = den som kommer efter hoppet, t = rörelsens klocka, som går fortare när tempot är högre.
  // fran = ställningen vi glider ifrån, glidit = sekunder sedan dess
  let nu = { namn: rorelse, tempo: 1 }, sedan = { namn: "sta" }, t = 0, fran = null, glidit = 0, stall = null;
  let langd = 1; // tempot som stegen är så långa som i. Följer efter tempot, så att benen inte hoppar till
  let sang = { sjunk: 0, tacke: 0 }; // sängen den ligger i, eller senast låg i
  let intill = LANGT, intillMal = LANGT; // så långt in är det den bär draget nu, och dit det är på väg
  let andrad = false, medSkugga = true, ljus = 0xffffff;
  koll(rorelse);

  function koll(namn) {
    if (!Object.hasOwn(RORELSER, namn)) throw new Error(`Figur i 3D: rörelsen ${namn} finns inte`);
  }

  // --- Recept och geometri --------------------------------------------------

  async function hamta(items) {
    const saknas = saknasI3d(id, items, register);
    if (saknas.length) return { saknas };
    const plagg = [...new Set(items)];
    const svar = await Promise.allSettled([figurLaddare(id, evo, register)(), ...plagg.map((p) => register.plagg[p]())]);
    const fel = [id, ...plagg].filter((_, i) => svar[i].status === "rejected");
    if (fel.length) return { saknas: fel };
    const [figur, ...klader] = svar.map((s, i) => (i ? { id: plagg[i - 1], ...s.value.recept } : s.value.recept)); // figuren vet vilka hattar som gömmer dess öron
    return { saknas, figur, klader };
  }

  /** Klär på figuren. Hinner ett nytt val komma emellan svarar löftet med hur det gick för det nya. */
  function kla(items) {
    const denna = (senaste = hamta(items ?? []).then(({ saknas, figur, klader }) => {
      if (slappt) return { visas: false, saknas: [] };
      if (senaste !== denna) return senaste;
      // Hellre ingen figur än en utan sitt plagg: anroparen visar den platta bilden.
      if (saknas.length) console.warn("Figuren kan inte visas i 3D. Saknas:", saknas.join(", "));
      else {
        kropp ??= byggKropp(figur);
        burna = klader;
        byggForm();
      }
      inre.visible = !saknas.length;
      andrad = true;
      return { visas: !saknas.length, saknas };
    }));
    return denna;
  }

  function byggKropp(recept) {
    const bas = byggSkelett(T, recept.matt), material = byggMaterial(T), skugga = byggSkugga(T);
    material.egenljus.set(ljus);
    inre.add(bas.rot, skugga);
    return { recept, bas, material, skugga, meshar: {} };
  }

  function satMesh(namn, delar, material) {
    const { bas, meshar, recept } = kropp;
    meshar[namn]?.geometry.dispose();
    if (!delar.length) {
      meshar[namn]?.removeFromParent();
      delete meshar[namn];
      return;
    }
    const geo = byggGeo(T, delar, bas.nummer, recept.matt.golv);
    if (meshar[namn]) return void (meshar[namn].geometry = geo);
    const mesh = (meshar[namn] = new T.SkinnedMesh(geo, material));
    mesh.name = namn;
    mesh.boundingSphere = new T.Sphere(new T.Vector3(), RACKVIDD);
    mesh.bind(bas.skelett, new T.Matrix4());
    inre.add(mesh);
  }

  /** Har figuren något i handen? */
  const bar = () => burna.some((plagg) => plagg.plats === "hand");

  /** Kroppen är en geometri, kläderna en och det genomskinliga en. Med skuggan högst fyra ritanrop. */
  function byggForm({ baraKlader = !!kropp.meshar.kropp } = {}) {
    const { recept, material } = kropp, { matt } = recept, bygg = (f) => medDetalj(enkel ? ENKEL : 1, () => f(matt));
    // Horn, öron och antenner (uppstick) ritas med hatten, där de går genom den. De ligger sist i kroppen, så att de går att hoppa över.
    const hatt = burna.find((plagg) => plagg.plats === "hatt");
    if (!baraKlader) {
      const delar = bygg(recept.delar), synliga = delar.filter((d) => !d.uppstick);
      satMesh("kropp", [...synliga, ...delar.filter((d) => d.uppstick)], material.tat);
      kropp.synliga = 3 * antalNat(synliga);
    }
    kropp.meshar.kropp.geometry.setDrawRange(0, hatt ? kropp.synliga : Infinity);
    // Det på ryggen hänger utanpå figuren och de andra kläderna, och får veta vilka de är.
    const sallskap = { figur: recept, klader: burna }, byggda = burna.map((plagg) => (plagg === hatt ? bygg((m) => medUppstick(recept, hatt, m)) : bygg((m) => plagg.delar(m, sallskap))));
    const { tata, genom } = dela(byggda.flat());
    satMesh("klader", tata, material.tat);
    satMesh("genom", genom, material.genom);
    kropp.byggda = byggda;
    laggSaker();
    satStall(stallNu());
  }

  /** Hur det figuren bär ligger i sängen: det på ryggen på madrassen, och det i handen på täcket, också när figuren själv sjunker ner. */
  function laggSaker() {
    const { bas, byggda, recept: { matt } } = kropp, sak = burna.find((plagg) => plagg.plats === "hand"), pa = burna.findIndex((plagg) => plagg.plats === "rygg");
    bas.satLigger(sak ? liggvinkel(sak, matt, (sang.sjunk + sang.tacke) * PER_METER) : 0);
    if (pa >= 0) bas.satLage(ligglage(burna[pa], byggda[pa], matt, sang.sjunk * PER_METER));
  }

  // --- Rörelser -------------------------------------------------------------

  const stilla = () => lugnt || (!andas && VILA.has(nu.namn));
  const hoppar = () => nu.namn === "hoppa";
  const hoppTid = () => nu.tid ?? HOPP_TID;

  /** Ställningen nu, med övergången från den förra rörelsen. */
  function stallNu() {
    const { matt } = kropp.recept, val = { tid: nu.tid, langd, bar: bar(), intill };
    if (nu.hojd !== undefined) val.hojd = nu.hojd * PER_METER;
    val.sjunk = sang.sjunk * PER_METER;
    if (lugnt && hoppar()) {
      // Bara upp och ner, i ställningen figuren hade.
      const lyft = stallning("hoppa", t, matt, val).lyft / LUGN_DEL;
      return { ...stallning("sta", 0, matt, { bar: bar(), intill }), lyft };
    }
    const mal = stallning(lugnt && nu.namn === "ga" ? "sta" : nu.namn, stilla() ? 0 : t, matt, val);
    if (!fran) return mal;
    const k = Math.min(1, glidit / OVERGANG);
    return blanda(fran, mal, k * k * (3 - 2 * k));
  }

  /** Armen ett steg närmare intillMal. → rörde den sig? */
  function dra(dt) {
    const kvar = Math.max(Math.abs(intillMal.sida - intill.sida), Math.abs(intillMal.fram - intill.fram));
    if (!kvar) return false;
    intill = kvar < 0.004 ? intillMal : blanda(intill, intillMal, 1 - Math.exp(-INTILL_TAKT * dt));
    return true;
  }

  function satStall(p) {
    const { bas, skugga, meshar } = kropp;
    stall = p;
    bas.stall(p);
    for (const m of Object.values(meshar)) m.boundingSphere.center.set(0, (p.lyft + 60) / PER_METER, 0);
    skugga.visible = medSkugga && !SITTER_LIGGER.has(nu.namn);
    skugga.scale.setScalar(1 - Math.min(0.4, p.lyft / 90));
  }

  function byt(ny) {
    fran = lugnt ? null : stall;
    if (ny.namn === "ga" && nu.namn !== "ga") langd = ny.tempo;
    nu = ny;
    t = glidit = 0;
    andrad = true;
  }

  kla(avatarItems);
  return {
    grupp,
    /** Löftet för det senaste klädvalet: { visas, saknas }. */
    get klar() { return senaste; },
    get rorelse() { return nu.namn; },
    kla,

    satRorelse(namn, { hojd, tid, tempo = 1, sjunk = 0, tacke = 0 } = {}) {
      koll(namn);
      if (namn === "sova" && (sjunk !== sang.sjunk || tacke !== sang.tacke)) {
        sang = { sjunk, tacke };
        if (kropp) laggSaker();
        andrad = true;
      }
      const ny = { namn, hojd, tid, tempo };
      if (hoppar()) {
        if (namn !== "hoppa") sedan = ny; // hoppet görs klart först
        return;
      }
      if (namn === nu.namn && hojd === nu.hojd && tid === nu.tid) {
        nu.tempo = tempo; // steget fortsätter där det är
        return;
      }
      if (namn === "hoppa") sedan = SITTER_LIGGER.has(nu.namn) ? { namn: "sta" } : nu;
      byt(ny);
    },

    /** Så nära en möbel är det figuren bär, 0–1: { sida, fram }. Armen glider in framför kroppen, eller bakåt från det som är framför. */
    satIntill(mal) { intillMal = mal; },

    /** Av och på medan figuren lever. Figuren glider till och från den stilla ställningen. */
    satAndas(pa) {
      if (pa === andas) return;
      andas = pa;
      if (!lugnt && VILA.has(nu.namn)) byt(nu);
    },

    stega(dt) {
      if (slappt || !kropp) return false;
      const drar = bar() && dra(dt), glider = !!fran;
      if (nu.namn === "ga") {
        langd += (nu.tempo - langd) * (1 - Math.exp(-dt / STEGBYTE));
        t += dt * gangKlocka(nu.tempo, langd, kropp.recept.matt);
      } else t += dt;
      glidit += dt;
      if (hoppar() && t >= hoppTid()) {
        const over = t - hoppTid();
        t = hoppTid();
        satStall(stallNu());
        byt(sedan);
        t = glidit = over;
      }
      satStall(stallNu());
      if (glidit >= OVERGANG) fran = null;
      const ny = andrad; // läses sist: landningen ovan är också en ändring
      andrad = false;
      return ny || drar || glider || hoppar() || !stilla();
    },

    huvud() {
      if (!kropp) return null;
      const { matt } = kropp.recept, mal = hoppar() ? sedan : nu;
      kropp.bas.stall(stallning(mal.namn, 0, matt, { bar: bar(), sjunk: sang.sjunk * PER_METER, ...(mal.hojd === undefined ? {} : { hojd: mal.hojd * PER_METER }) }));
      const p = kropp.bas.punkt("huvud", matt.huvud.mitt);
      kropp.bas.stall(stall);
      return p;
    },

    /** Hur mycket av det på ryggen som ska utanpå ett ryggstöd, 0–1: en mantel hela, vingar och säck halva. Inget på ryggen = 0. */
    utanpa() {
      const sak = burna.find((plagg) => plagg.plats === "rygg");
      return sak ? sak.utanpa ?? 0.5 : 0;
    },

    hatthojd() {
      const hatt = kropp && burna.find((plagg) => plagg.plats === "hatt");
      if (!hatt) return 0;
      const { recept: { matt }, bas } = kropp, bak = (p) => -bas.punkt("huvud", p).z;
      bas.stall(stallning("sova", 0, matt));
      // Hatten följer huvudet stelt, så några punkter räcker för att veta hur långt åt huvudgaveln varje hörn hamnar.
      const mitt = [50, matt.huvud.topp, matt.huvud.mitt[2]], noll = bak(mitt), per = [0, 1, 2].map((k) => bak(mitt.map((v, i) => v + (i === k))) - noll);
      let hojd = 0;
      for (const { nat, kant } of hatt.delar(matt)) {
        const n = normaler(nat);
        nat.pos.forEach((p, i) => { hojd = Math.max(hojd, per.reduce((s, v, k) => s + v * (p[k] + n[i][k] * kant - mitt[k]), 0)); });
      }
      bas.stall(stall);
      return hojd;
    },

    satEnkel(pa) {
      if (pa === enkel) return;
      enkel = pa;
      if (!kropp || slappt) return;
      byggForm({ baraKlader: false });
      andrad = true;
    },
    visaSkugga(pa) {
      medSkugga = pa;
      andrad = true;
      if (kropp && !slappt) satStall(stall);
    },
    satEgenljus(farg) {
      ljus = farg;
      kropp?.material.egenljus.set(farg);
      andrad = true;
    },
    trianglar: () => Object.values(kropp?.meshar ?? {}).reduce((s, m) => s + antalTrianglar(m.geometry), 0),

    slapp() {
      if (slappt) return;
      slappt = true;
      grupp.removeFromParent();
      if (!kropp) return;
      const { bas, material, skugga, meshar } = kropp;
      for (const m of [...Object.values(meshar), skugga]) m.geometry.dispose();
      bas.slapp();
      material.slapp();
      skugga.material.map.dispose();
      skugga.material.dispose();
      kropp = null;
    },
  };
}
