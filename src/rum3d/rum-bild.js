// ============================================================================
// Rummet i 3D (#1010): reservbilden. En sak utan recept står som en platt bild av 2D-konsten.
//
//   sakSvg(id, steg?)         → SVG, en maträtt efter sitt tuggsteg. Aldrig null: en okänd sak blir ett paket med ett frågetecken
//   bildMatt(recept, form)    → { b, h }  bilden får plats i sakens yta och höjd
//   skapaBilder(T, { bildFor, paKlar }) → { for(id), satTon(farg), stada(behall?), antal() }
//
// Bilden ritas till en canvas. Tills den är laddad syns inget. Går den inte att ladda, eller dröjer den mer än KORT_MS,
// syns ett ljust kort i stället. Kortet ligger i canvasen från början: ett klick frågar canvasen vad som är genomskinligt
// (rum-styr.js), så saken går att klicka på också medan den inte syns.
// ============================================================================

import { itemSvg } from "../art-items.js";
import { eggSvg } from "../art-pets.js";
import { kartmastareSvg } from "../hitta-ratt/hr-pokal-art.js";
import { arPokalNyckel, packIdFranNyckel } from "../hitta-ratt/hr-pokal.js";
import { schackPokalSvg } from "../schack/schack-pokal-art.js";
import { laddaBild } from "../tre/avatar-bild.js";
import { AGG } from "./recept/agg.js";
import { INK } from "./recept/delar.js";

const PX = 384; // den längsta sidan
const KORT = "#fffaf2";
const KORT_MS = 2000;

const OKAND = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><g stroke="${INK}" stroke-width="4" stroke-linejoin="round">` +
  `<rect x="12" y="34" width="76" height="60" rx="8" fill="#f7c948"/><rect x="6" y="20" width="88" height="20" rx="7" fill="#fde9a8"/></g>` +
  `<path d="M40 58 Q40 48 50 48 Q60 48 60 57 Q60 64 50 67 L50 72" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>` +
  `<circle cx="50" cy="82" r="4" fill="${INK}"/></svg>`;

export function sakSvg(id, steg = 0) {
  if (arPokalNyckel(id)) return id.startsWith("hrpokal-schack-") ? schackPokalSvg() : kartmastareSvg({ packId: packIdFranNyckel(id) });
  if (Object.hasOwn(AGG, id)) return eggSvg(id);
  return itemSvg(id, { steg }) ?? OKAND;
}

/** Konstens bredd delat med höjden, ur viewBox. */
export function svgForm(svg) {
  const [, , b, h] = (/viewBox="([^"]+)"/.exec(svg)?.[1] ?? "0 0 1 1").trim().split(/[\s,]+/).map(Number);
  return b > 0 && h > 0 ? b / h : 1;
}

export function bildMatt({ yta, hojd, sort }, form) {
  const [b, d] = yta;
  if (sort === "matta") return { b, h: d }; // ligger ner. Konsten är redan ritad snett uppifrån
  const bredast = Math.max(b, d), h = Math.min(hojd, bredast / form);
  return { b: h * form, h };
}

/** Med mått på bilden, annars vet webbläsaren inte hur stor den ska ritas. */
const medMatt = (svg, b, h) => svg.replace(/<svg /, `<svg width="${b}" height="${h}" `);

function ritaKort(g, b, h) {
  g.fillStyle = KORT;
  g.strokeStyle = INK;
  g.lineWidth = 8;
  g.fillRect(4, 4, b - 8, h - 8);
  g.strokeRect(4, 4, b - 8, h - 8);
}

export function skapaBilder(T, { bildFor = () => null, paKlar = () => {} } = {}) {
  const bilder = new Map();
  const ton = new T.Color(0xffffff);

  function ny(id) {
    // bildFor ger en SVG, eller { form, ladda } för en bild som inte är en SVG (rum-djurbild.js).
    const bilden = bildFor(id) ?? sakSvg(id), form = bilden.form ?? svgForm(bilden);
    const duk = document.createElement("canvas");
    duk.width = Math.round(PX * Math.min(1, form));
    duk.height = Math.round(PX * Math.min(1, 1 / form));
    const { width, height } = duk, g = duk.getContext("2d");
    ritaKort(g, width, height);
    const map = new T.CanvasTexture(duk);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    const material = new T.MeshBasicMaterial({ map, color: ton, transparent: true, alphaTest: 0.1, side: T.DoubleSide, visible: false });
    const bild = { material, form, slappt: false, vantar: 0 };
    /** Det som ligger i canvasen syns från och med nu. */
    const visa = () => {
      clearTimeout(bild.vantar);
      map.needsUpdate = material.visible = true;
      paKlar(id);
    };
    bild.vantar = setTimeout(visa, KORT_MS);
    (bilden.ladda ? bilden.ladda() : laddaBild(medMatt(bilden, width, height))).then((img) => {
      if (bild.slappt) return;
      g.clearRect(0, 0, width, height);
      g.drawImage(img, 0, 0, width, height);
      visa();
    }).catch((err) => {
      console.warn("Rummet i 3D: bilden kunde inte laddas", id, err);
      if (bild.slappt) return;
      g.clearRect(0, 0, width, height);
      ritaKort(g, width, height);
      visa();
    });
    return bild;
  }

  return {
    for(id) {
      if (!bilder.has(id)) bilder.set(id, ny(id));
      return bilder.get(id);
    },
    /** På kvällen är bilderna mörkare, för inget ljus faller på dem. */
    satTon(farg) {
      ton.setHex(farg);
      for (const { material } of bilder.values()) material.color.copy(ton);
    },
    /** Släpper alla bilder utom dem i `behall`. */
    stada(behall = new Set()) {
      for (const [id, bild] of bilder) {
        if (behall.has(id)) continue;
        bild.slappt = true;
        clearTimeout(bild.vantar);
        bild.material.map.dispose();
        bild.material.dispose();
        bilder.delete(id);
      }
    },
    antal: () => bilder.size,
  };
}
