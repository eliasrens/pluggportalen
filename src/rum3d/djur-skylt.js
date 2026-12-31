// ============================================================================
// Rummet i 3D (#1018): namnskyltarna över djuren. Ett ritanrop var. De vänder sig själva mot kameran.
//
//   const skyltar = skapaSkyltar(scen)
//   skyltar.visa(nyckel, grupp, text, hojd)    skylten sitter i djurets grupp och följer med när det går
//   skyltar.taBort(nyckel), skyltar.slapp()
//   skyltar.satKvall()                         → blev det kväll eller dag sedan sist?
// ============================================================================

import { INK } from "./recept/delar.js";

const PX = 64; // höjden på duken
const ANDEL = 0.032, MINST = 0.12, STORST = 0.42; // av bildens höjd, och i meter: går att läsa långt bort och täcker inget nära
const LUFT = 0.04;
const TYPSNITT = "800 42px system-ui, sans-serif";
const KVALL = 0xa9a4d2; // som de platta bilderna i rum-ljus.js

function rita(text) {
  const duk = document.createElement("canvas"), matt = duk.getContext("2d");
  matt.font = TYPSNITT;
  const bredd = Math.ceil(matt.measureText(text)?.width || text.length * 23) + 36;
  duk.width = bredd;
  duk.height = PX;
  const g = duk.getContext("2d");
  g.font = TYPSNITT; // storleken på duken nollställer allt
  g.lineWidth = 4;
  g.strokeStyle = INK;
  g.fillStyle = "#fffaf2";
  g.beginPath();
  g.arc(PX / 2, PX / 2, PX / 2 - 3, Math.PI / 2, -Math.PI / 2);
  g.arc(bredd - PX / 2, PX / 2, PX / 2 - 3, -Math.PI / 2, Math.PI / 2);
  g.closePath();
  g.fill();
  g.stroke();
  g.fillStyle = INK;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text, bredd / 2, PX / 2 + 2);
  return duk;
}

/** Körs av three precis innan skylten ritas, så att storleken följer kameran i samma bild. */
function storlek(ritare, scenen, kamera) {
  const e = this.matrixWorld.elements, { x, y, z } = kamera.position;
  const h = Math.min(STORST, Math.max(MINST, 2 * ANDEL * Math.hypot(e[12] - x, e[13] - y, e[14] - z) * Math.tan((kamera.fov * Math.PI) / 360)));
  if (Math.abs(h - this.scale.y) < 1e-4) return;
  this.scale.set((h * this.material.map.image.width) / PX, h, 1);
  this.updateMatrixWorld();
}

export function skapaSkyltar(scen) {
  const { T } = scen.tre;
  const alla = new Map(); // nyckel → { sprite, text }
  let kvall = scen.tre.kvall;

  function taBort(nyckel) {
    const s = alla.get(nyckel);
    if (!s) return;
    s.sprite.removeFromParent();
    s.sprite.material.map.dispose();
    s.sprite.material.dispose();
    alla.delete(nyckel);
  }

  return {
    visa(nyckel, grupp, text, hojd) {
      const fore = alla.get(nyckel);
      if (fore?.text === text && fore.sprite.parent === grupp) return;
      taBort(nyckel);
      const duk = rita(text), map = new T.CanvasTexture(duk);
      map.colorSpace = T.SRGBColorSpace;
      const sprite = new T.Sprite(new T.SpriteMaterial({ map, color: kvall ? KVALL : 0xffffff, depthWrite: false }));
      sprite.scale.set((STORST * duk.width) / PX, STORST, 1);
      sprite.center.set(0.5, 0);
      sprite.onBeforeRender = storlek;
      sprite.position.y = hojd + LUFT;
      sprite.renderOrder = 3;
      grupp.add(sprite);
      alla.set(nyckel, { sprite, text });
    },
    taBort,
    satKvall() {
      if (kvall === scen.tre.kvall) return false;
      kvall = scen.tre.kvall;
      for (const { sprite } of alla.values()) sprite.material.color.setHex(kvall ? KVALL : 0xffffff);
      return true;
    },
    slapp() {
      for (const nyckel of [...alla.keys()]) taBort(nyckel);
    },
  };
}
