// ============================================================================
// Rummet i 3D (#1011, #1028): plattan under saken som flyttas, och konturen runt den som är vald. Som i skissen.
//
//   const markor = skapaMarkor(scen)       scen = skapaRumScen(…). Läggs i scen.varld
//   markor.visa({ karta, fonster, matt, nyckel, lage })   lage = "ja" | "nej" | "vald"
//   markor.dolj(), markor.slapp()
//
// Saken får gul kontur. Flyttas den ligger också en platta där, exakt lika stor som saken: grön med en bock när den
// får plats, röd med ett kryss när den inte gör det. Bocken och krysset gör att färgen aldrig är det enda som skiljer.
// På en vägg döljer saken plattan, så där blir konturen röd. Det som inte har någon kontur får en gul platta när det är valt.
// ============================================================================

import { itemIdFromKey } from "../shop-items.js";
import { FONSTER, receptAv } from "./rum-ledigt.js";
import { platsIRum, vaggLage } from "./rum-plats.js";

const FARG = { ja: "#38c172", nej: "#e5484d", vald: "#ffb400" }; // skissens
const STYRKA = 0.45;
const UPP = 0.06;
const TECKEN = { ja: "M30 66 L54 90 L98 40", nej: "M38 38 L90 90 M90 38 L38 90" };

function ritaTecken(lage) {
  const duk = document.createElement("canvas");
  duk.width = duk.height = 128;
  const g = duk.getContext("2d");
  g.beginPath();
  g.arc(64, 64, 56, 0, 2 * Math.PI);
  g.fillStyle = FARG[lage];
  g.fill();
  g.lineWidth = 8;
  g.strokeStyle = "#fff";
  g.stroke();
  g.lineWidth = 15;
  g.lineCap = g.lineJoin = "round";
  g.beginPath();
  for (const [, typ, x, y] of TECKEN[lage].matchAll(/([ML])(\d+) (\d+)/g)) g[typ === "M" ? "moveTo" : "lineTo"](Number(x), Number(y));
  g.stroke();
  return duk;
}

export function skapaMarkor(scen) {
  const { varld, tre: { T } } = scen;
  const grupp = new T.Group();
  const ruta = new T.PlaneGeometry(1, 1);
  const platta = new T.Mesh(ruta, new T.MeshBasicMaterial({ transparent: true, opacity: STYRKA, depthWrite: false }));
  const bilder = Object.fromEntries(["ja", "nej"].map((l) => [l, new T.CanvasTexture(ritaTecken(l))]));
  for (const b of Object.values(bilder)) b.colorSpace = T.SRGBColorSpace;
  const tecken = new T.Sprite(new T.SpriteMaterial({ map: bilder.ja, depthTest: false, depthWrite: false }));
  tecken.scale.set(0.6, 0.6, 1);
  tecken.renderOrder = 5;
  grupp.add(platta, tecken);
  grupp.visible = false;
  varld.add(grupp);

  function stall({ karta, fonster, matt, nyckel }) {
    const { yta: [b, d], hojd } = receptAv(nyckel), plats = nyckel === FONSTER ? fonster : karta[nyckel];
    if ("vagg" in plats) {
      const l = vaggLage(matt, plats);
      grupp.position.set(l.x, l.y, l.z);
      grupp.rotation.y = l.ry;
      platta.rotation.x = 0;
      platta.position.set(0, 0, 0.02);
      platta.scale.set(b, hojd, 1);
      tecken.position.set(0, 0, 0.45);
      return;
    }
    const { x, z, r } = platsIRum(karta, nyckel);
    const under = plats.pa ? receptAv(itemIdFromKey(plats.pa)) : null;
    grupp.position.set(x, under ? under.bord ?? under.hojd : 0, z);
    grupp.rotation.y = (r * Math.PI) / 2;
    platta.rotation.x = -Math.PI / 2;
    platta.position.set(0, UPP, 0);
    platta.scale.set(b, d, 1);
    tecken.position.set(0, hojd + 0.5, 0);
  }

  return {
    grupp,
    visa(o) {
      stall(o);
      const flyttas = o.lage !== "vald", vagg = receptAv(o.nyckel).sort === "vagg";
      const kontur = scen.markera(o.nyckel, FARG[vagg && o.lage === "nej" ? "nej" : "vald"]);
      platta.material.color.set(FARG[o.lage]);
      platta.visible = flyttas || !kontur;
      tecken.visible = flyttas;
      if (tecken.visible) tecken.material.map = bilder[o.lage];
      grupp.visible = true;
    },
    dolj() {
      scen.markera(null);
      grupp.visible = false;
    },
    slapp() {
      scen.markera(null);
      grupp.removeFromParent();
      ruta.dispose();
      for (const b of Object.values(bilder)) b.dispose();
      platta.material.dispose();
      tecken.material.dispose();
    },
  };
}
