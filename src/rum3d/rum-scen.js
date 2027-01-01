// ============================================================================
// Rummet i 3D (#1010): scenen. Laddas bara med import() (rum-ladda.js).
//
//   const scen = skapaRumScen({ T, lugnt, bildFor, stegFor, slackta, tillReserv, fastNiva });
//   bildFor(id) → SVG | { form, ladda } | null, för bilder som bara den som startar scenen vet om (kartans pokal, djuren). fastNiva: vakten sänker aldrig
//   stegFor(id) → maträttens tuggsteg 0–3. En ny form ritas vid nästa visaSaker
//
//   el                                   canvasen. Den som startar scenen lägger den i sidan
//   storlek({ bredd, hojd, topp, lada }) px. topp och lada = det som täcks upptill och nertill
//   visaRum(rum)                         ett rum ur lasRum3d: storlek, färg, golv, fönster och saker
//   visaSaker(saker)                     efter en ändring i samma rum. Bara skillnaden ritas om
//   visaFonster({ vagg, u, y } | null)   flyttar fönstret. null = inget fönster
//   visaDorrar(dorrar)                   rumDorrar(rum) i rum-dorrar.js
//   satKvall(pa), tand(nyckel, pa)       dag eller kväll, och en lampa eller skärm för sig
//   lysVid({ x, z } | null)              de tända lamporna närmast punkten får lysa. null = de första
//   satNiva(0 | 1 | 2)                   Låg, Mellan, Hög
//   snurra(rad), luta(rad), zooma(gånger), hem()
//   markera(nyckel | null, färg)        konturen runt saken får färgen. → false när saken inte har någon kontur
//   satKamera(styr | null, dold)         egen kamera: styr(kamera, dt) → true medan den rör sig. dold(nyckel) → göm saken
//   andrat({ skugga })                   något i scenen flyttades utifrån: rita om
//   vakna(ms)                            rita i full fart en stund
//   ruta(dt, nu) → bool                  en bildruta, från requestAnimationFrame. false = inget ritades
//   stada()
//
// När inget rör sig ritas bara två bilder i sekunden. De första sekunderna ritas alla, så att vakten i
// tre/vakt.js hinner se om datorn orkar och skärpan kan höjas. tillReserv({ tappad }) anropas när datorn har varit
// för långsam länge (tappad = false), eller när webbläsaren tappar WebGL (true): städa scenen och visa något annat.
//
// För möbleringen (B2) och figuren (C): tre.saker har objekten, tre.kamera strålen, varld är platsen för annat.
// ============================================================================

import { NIVAER, NIVA_STANDARD, lasSparadNiva } from "../tre/niva.js";
import { lager } from "../tre/val.js";
import { satDuk } from "../tre/duk.js";
import { skapaKostnad } from "../tre/kostnad.js";
import { skapaSkarpa } from "../tre/skarpa.js";
import { skapaVakt } from "../tre/vakt.js";
import { byggMaterial, byggSak } from "./rum-bygg.js";
import { skapaRumKamera } from "./rum-kamera.js";
import { LANGSAM_NYCKEL, NIVA_NYCKEL, SKARP_NYCKEL, provaIgen } from "./rum-ladda.js";
import { rumDorrar } from "./rum-dorrar.js";
import { skapaFonster } from "./rum-fonster.js";
import { byggLjus } from "./rum-ljus.js";
import { fonsterPlats, vaggLage } from "./rum-plats.js";
import { receptFor } from "./recept.js";
import { skapaSaker } from "./rum-saker.js";
import { byggSkal } from "./rum-skal.js";

const VILA_MS = 500; // mellan bilderna när inget rör sig
const START_MS = 16000; // så lång tid tar det att höja skärpan stegvis (skarpa.js)
// Vakten dömer Låg efter tre långsamma sekunder, och sedan var femte. Så många i rad ska det vara innan rummet tas bort.
const DOMAR = 4;
const I_RAD_MS = 15000;

/** @param {(canvas:HTMLCanvasElement)=>object} [o.skapaRenderare]  byts ut i testerna */
export function skapaRumScen({ T, lugnt = false, bildFor, stegFor, slackta, tillReserv = () => {}, fastNiva = null, skapaRenderare }) {
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.display = "block";
  let niva = fastNiva ?? lasSparadNiva(lager("sessionStorage"), NIVA_NYCKEL) ?? NIVA_STANDARD;
  const renderer = skapaRenderare
    ? skapaRenderare(canvas)
    : new T.WebGLRenderer({ canvas, antialias: NIVAER[niva].kontur, powerPreference: "high-performance" });
  Object.assign(renderer.shadowMap, { enabled: true, type: T.PCFSoftShadowMap, autoUpdate: false });

  const scen = new T.Scene();
  scen.background = new T.Color();
  const kamera = new T.PerspectiveCamera(30, 1, 0.1, 90);
  const material = byggMaterial(T);
  const ljus = byggLjus(T);
  const skal = byggSkal(T, { material });
  let smutsig = true;
  const saker = skapaSaker(T, { material, bildFor, stegFor, slackta, paAndrad: () => { smutsig = true; } });
  const varld = new T.Group();
  scen.add(...ljus.delar, skal.grupp, saker.grupp, varld);

  // Fönstret och dörren hör till rummet, inte till sakerna. Fönstrets form är utsikten (rum-fonster.js).
  const dorrForm = byggSak(T, receptFor("dorr").delar);
  const fast = Object.fromEntries(["fonster", "dorr", "dorr-nasta"].map((id) => {
    const grupp = new T.Group(), kropp = new T.Mesh(dorrForm, material.kropp);
    kropp.receiveShadow = true;
    grupp.add(kropp);
    grupp.userData.nyckel = id;
    scen.add(grupp);
    return [id, { grupp, kropp, plats: null }];
  }));
  const utsikt = skapaFonster(T, { fast: fast.fonster, lugnt, paAndrad: () => { smutsig = true; } });

  const rumKamera = skapaRumKamera({ lugnt });
  let egenKamera = null, dold; // eleven går i rummet
  let lysMitt = null;
  let yta = null, rum = null, kvall = false;
  let vakenTill = -Infinity, senast = -Infinity, startad = false, vilat = false;

  function andrat({ skugga = true } = {}) {
    smutsig = true;
    if (skugga) renderer.shadowMap.needsUpdate = true;
  }

  function satFast(namn, plats) {
    const f = fast[namn];
    f.plats = plats;
    if (!plats) return;
    const l = vaggLage(rum.matt, plats);
    f.grupp.position.set(l.x, l.y, l.z);
    f.grupp.rotation.y = l.ry;
  }

  function rikta() {
    if (!egenKamera) rumKamera.rikta(kamera);
    skal.visaVaggar(kamera.position);
    for (const { grupp, plats } of Object.values(fast)) grupp.visible = !!plats && skal.vaggar[plats.vagg].visible;
    saker.vand(kamera.position, skal.vaggar, dold);
  }
  function rita() {
    rikta();
    renderer.render(scen, kamera);
  }

  /** Duken fyller ytan, vilken upplösning den än har. */
  function stallDuk(faktor) {
    satDuk(renderer, canvas, yta.bredd, yta.hojd, faktor);
    for (const matt of ["width", "height"]) canvas.style[matt] ||= "100%";
  }
  const skarpa = skapaSkarpa({
    nyckel: SKARP_NYCKEL,
    kostar: skapaKostnad({
      gl: () => renderer.getContext(),
      faktor: () => renderer.getPixelRatio(),
      stall: stallDuk,
      rita: () => renderer.render(scen, kamera),
    }),
  });
  function satYta() {
    if (!yta) return;
    stallDuk(skarpa.faktor(niva, window.devicePixelRatio, yta.bredd, yta.hojd));
    smutsig = true;
    if (startad) rita(); // duken blev tom: rita om i samma bildruta, så syns det aldrig
  }
  function satNiva(n) {
    niva = n;
    ljus.sol.castShadow = n > 0;
    saker.satKonturer(NIVAER[n].kontur);
    andrat();
    satYta();
  }
  function satKvall(pa) {
    kvall = pa;
    const { bakgrund, bild } = ljus.satKvall(pa);
    scen.background.setHex(bakgrund);
    saker.satTon(bild);
    utsikt.satKvall(pa);
    andrat({ skugga: false });
  }
  satNiva(niva);
  satKvall(false);

  // Före vakten, som lyssnar på samma sak och sedan ber om reserven.
  let tappad = false;
  canvas.addEventListener("webglcontextlost", () => { tappad = true; });
  let domar = 0, senasteDom = -Infinity;
  /** En kort stund med mycket annat att göra får inte ta bort rummet (#1013). */
  function begarReserv() {
    domar = senast - senasteDom < I_RAD_MS ? domar + 1 : 1;
    senasteDom = senast;
    if (tappad || domar >= DOMAR) tillReserv({ tappad });
    else provaIgen(); // vakten har redan skrivit upp datorn som för långsam
  }
  const vakt = skapaVakt({ canvas, niva, satNiva, skarpa, satSkarpa: satYta, tillReserv: begarReserv, nivaNyckel: NIVA_NYCKEL, langsamNyckel: LANGSAM_NYCKEL });

  function satLampor() {
    const tanda = saker.lampor();
    if (lysMitt) {
      const bort = (l) => Math.hypot(l.x - lysMitt.x, l.z - lysMitt.z);
      tanda.sort((a, b) => bort(a) - bort(b));
    }
    ljus.satLampor(tanda);
  }

  function visaSaker(karta) {
    const flyttat = saker.visa(karta, rum.matt);
    satLampor();
    andrat({ skugga: flyttat });
  }

  function visaDorrar(dorrar) {
    for (const nyckel of ["dorr", "dorr-nasta"]) satFast(nyckel, dorrar.find((d) => d.nyckel === nyckel)?.plats ?? null);
    smutsig = true;
  }

  return {
    el: canvas,
    varld,
    /** Delarna, för tester, mätningar och möbleringen. */
    tre: { T, scen, kamera, renderer, saker, skal, ljus, fast, rumKamera, skarpa, get niva() { return niva; }, get kvall() { return kvall; } },
    storlek(ny) {
      yta = { topp: 0, lada: 0, ...ny };
      rumKamera.satYta(yta);
      kamera.aspect = yta.bredd / yta.hojd;
      kamera.updateProjectionMatrix();
      satYta();
    },
    visaRum(nytt) {
      const annat = nytt.index !== rum?.index || nytt.matt !== rum?.matt; // inte ny färg eller nytt golv
      rum = nytt;
      skal.sat(rum);
      if (annat) rumKamera.satRum(rum.matt);
      visaDorrar(rumDorrar(rum));
      satFast("fonster", fonsterPlats(rum));
      visaSaker(rum.saker);
      saker.stada();
    },
    visaSaker,
    visaDorrar,
    visaFonster(plats) {
      satFast("fonster", plats);
      andrat({ skugga: false }); // fönstret kastar ingen skugga
    },
    satKvall,
    tand(nyckel, pa) {
      saker.tand(nyckel, pa);
      satLampor();
      andrat({ skugga: false });
    },
    markera(nyckel, farg) {
      if (nyckel) material.vald.userData.kontur.set(farg);
      const fonster = nyckel === "fonster";
      fast.fonster.kropp.material = fonster ? material.vald : material.kropp;
      smutsig = true;
      return saker.markera(nyckel) || fonster;
    },
    lysVid(p) {
      lysMitt = p;
      satLampor();
    },
    satNiva,
    snurra: rumKamera.snurra,
    luta: rumKamera.luta,
    zooma: rumKamera.zooma,
    hem: rumKamera.hem,
    satKamera(styr, skymmer) {
      egenKamera = styr;
      dold = skymmer;
      kamera.clearViewOffset();
      if (yta) kamera.aspect = yta.bredd / yta.hojd;
      kamera.updateProjectionMatrix();
      smutsig = true;
    },
    andrat,
    vakna(ms, nu = performance.now()) { vakenTill = Math.max(vakenTill, nu + ms); },
    ruta(dt, nu) {
      if (!yta || !rum) return false;
      if (!startad) vakenTill = Math.max(vakenTill, nu + START_MS);
      utsikt.ruta(nu);
      const ror = egenKamera ? egenKamera(kamera, dt) : rumKamera.stega(dt);
      const vaken = ror || smutsig || nu < vakenTill;
      if (!vaken && nu - senast < VILA_MS) {
        vilat = true;
        return false;
      }
      if (vaken) utsikt.glid(dt);
      smutsig = false;
      senast = nu;
      startad = true;
      rita();
      // Bilder som ingen bad om saknas inte: utan `vilat` ser en elev som drar lite i taget ut som en långsam dator.
      const paus = !vaken || vilat;
      vilat = false;
      if (fastNiva === null) vakt.bildruta(nu, paus); // sist: kan stänga scenen
      return true;
    },
    stada() {
      vakt.stada(); // före forceContextLoss: en vanlig stängning är inget byte
      saker.slapp();
      skal.slapp();
      utsikt.stada();
      dorrForm.dispose();
      for (const mat of Object.values(material)) mat.dispose();
      ljus.slapp();
      renderer.dispose();
      if (renderer.forceContextLoss) renderer.forceContextLoss();
    },
  };
}
