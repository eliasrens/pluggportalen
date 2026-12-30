// ============================================================================
// Pluggporten – äventyret i 3D: karta.js  (#957)
// ----------------------------------------------------------------------------
// Den lilla kartan i hörnet: figuren (pil), kristallerna som är kvar och målet.
// Vanlig HTML ovanpå 3D-bilden. Knappen döljer och visar den. Norr är alltid upp.
// ============================================================================

import { KRIST_VARIANTER } from "../themes/gruvan.js";
import { WORLD } from "../themes/gruvan-map.js";
import { fyllGrotta } from "./gruvan-yta.js";

const BREDD = 440; // canvasens upplösning, dubbla CSS-måttet
const K = BREDD / WORLD.w;
const KONTUR = "#3B3350";

export function skapaKarta({ stationer, mal }) {
  const el = document.createElement("div");
  el.className = "adv-karta";
  const knapp = document.createElement("button");
  knapp.type = "button";
  knapp.className = "adv-karta-knapp";
  const duk = document.createElement("canvas");
  duk.className = "adv-karta-duk";
  duk.setAttribute("role", "img");
  duk.setAttribute("aria-label", "Karta över gruvan: du, kristallerna som är kvar och målet");
  duk.width = BREDD;
  duk.height = Math.round(WORLD.h * K);
  el.append(knapp, duk);

  let synlig = true;
  function visa(v) {
    synlig = v;
    duk.hidden = !v;
    knapp.textContent = v ? "Dölj kartan" : "Visa kartan";
    knapp.setAttribute("aria-expanded", String(v));
  }
  visa(true);
  // Knappen ligger på spelytan: trycket ska varken gå mot fingret eller svara på en kristall.
  knapp.addEventListener("pointerdown", (e) => e.stopPropagation());
  knapp.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") e.stopPropagation();
  });
  knapp.addEventListener("click", (e) => {
    visa(!synlig);
    if (e.detail) knapp.blur(); // musklick: mellanslag ska bryta kristaller igen
  });

  const botten = document.createElement("canvas");
  botten.width = duk.width;
  botten.height = duk.height;
  const bg = botten.getContext("2d");
  bg.scale(K, K);
  fyllGrotta(bg, 10, KONTUR);
  fyllGrotta(bg, 0, "#a98566");

  const g = duk.getContext("2d");
  const klara = new Set();
  let malFramme = false;
  let senast = "";

  function prick(p, r, farg) {
    g.fillStyle = farg;
    g.beginPath();
    g.arc(p.x * K, p.y * K, r, 0, Math.PI * 2);
    g.fill();
    g.stroke();
  }
  function stjarna(p, r, farg) {
    g.fillStyle = farg;
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const v = -Math.PI / 2 + (i * Math.PI) / 5, l = i % 2 ? r * 0.45 : r;
      g.lineTo(p.x * K + Math.cos(v) * l, p.y * K + Math.sin(v) * l);
    }
    g.closePath();
    g.fill();
    g.stroke();
  }

  return {
    el,
    klar: (i) => klara.add(i),
    visaMal() { malFramme = true; },
    /** Rita om när något ändrats. riktning = figurens riktning i världen (radianer, 0 = höger). */
    rita(pos, riktning) {
      if (!synlig) return;
      const nyckel = `${Math.round(pos.x)},${Math.round(pos.y)},${riktning.toFixed(2)},${klara.size},${malFramme}`;
      if (nyckel === senast) return;
      senast = nyckel;
      g.clearRect(0, 0, duk.width, duk.height);
      g.drawImage(botten, 0, 0);
      g.strokeStyle = KONTUR;
      g.lineWidth = 3;
      g.lineJoin = "round";
      stationer.forEach((s, i) => { if (!klara.has(i)) prick(s, 8, KRIST_VARIANTER[i % KRIST_VARIANTER.length].c); });
      stjarna(mal, malFramme ? 20 : 13, malFramme ? "#F7C948" : "#cbbfae");
      g.save();
      g.translate(pos.x * K, pos.y * K);
      g.rotate(riktning);
      g.fillStyle = "#fff";
      g.beginPath();
      g.moveTo(15, 0); g.lineTo(-10, -11); g.lineTo(-5, 0); g.lineTo(-10, 11);
      g.closePath();
      g.fill();
      g.stroke();
      g.restore();
    },
  };
}
