// Autopilot för preview-aventyr-3d-app.html (#959): spelar Gruvan i den riktiga appen med
// riktiga tangenttryck och svarar i de riktiga frågerutorna, i 3D och på vanliga kartan.
//   const { pilot } = await import("./aventyr-3d/pilot.js");
//   await pilot({ till: 5 });   // stannar vid 5 klara. Utan till: ända till belöningen.
// fel = så många frågor svaras först fel på. vand = vänder tvärt med så många ms emellan. ruta(nu) = per bild.
import { SEED } from "./seed.js";
import { GOAL_AT, WORLD, grottDjup } from "../../src/adventure/themes/gruvan-map.js";
import { KRISTALL_RADIE, JATTE_RADIE } from "../../src/adventure/tre/hinder.js";

const RUTA = 10; // px i vägsökningen
const NARA = 50; // räckvidden är 60 px
const RATT = new Map(Object.values(SEED).flatMap((d) => d.quiz || []).map((q) => [q.question, q.options[q.answerIndex]]));
const avst = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const bild = () => new Promise((r) => requestAnimationFrame(r));
const vanta = (ms) => new Promise((r) => setTimeout(r, ms));

/** Figuren, kristallerna och målet i världspixlar, ur den scen som visas nu. */
function lage() {
  const yta = document.querySelector(".adventure-stage");
  if (!yta) return null;
  const mal = { x: GOAL_AT.x * WORLD.w, y: GOAL_AT.y * WORLD.h };
  if (yta.classList.contains("adv-tre")) {
    const { figur, kristaller, styrning } = window.gruvan3d.tre;
    const px = (p) => ({ x: p.x * 40, y: p.z * 40 });
    return { tre: true, mal, p: px(figur.kropp.position), riktning: styrning.riktning, stationer: kristaller.kristaller.map((k) => ({ ...px(k), klar: k.klar })) };
  }
  const pos = (n) => ({ x: parseFloat(n.style.left), y: parseFloat(n.style.top) });
  return {
    tre: false, mal, p: pos(yta.querySelector(".adventure-player")),
    stationer: [...yta.querySelectorAll(".adv-station")].map((n) => ({ ...pos(n), klar: n.classList.contains("cleared") })),
  };
}

function vag(l, mal, malR) {
  const hinder = l.stationer.filter((s) => !s.klar).map((s) => ({ ...s, r: KRISTALL_RADIE + 3 }));
  if (malR) hinder.push({ ...mal, r: malR + 3 });
  const fri = (p) => grottDjup(p.x, p.y) >= 19 && hinder.every((h) => avst(p, h) > h.r);
  const punkt = ([x, y]) => ({ x: x * RUTA, y: y * RUTA });
  const start = [Math.round(l.p.x / RUTA), Math.round(l.p.y / RUTA)];
  const forra = new Map([[start.join(), null]]);
  for (const ko = [start]; ko.length;) {
    const c = ko.shift();
    if (avst(punkt(c), mal) <= NARA) {
      const ut = [];
      for (let n = c; n; n = forra.get(n.join())) ut.unshift(punkt(n));
      return ut;
    }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n = [c[0] + dx, c[1] + dy];
      if (!forra.has(n.join()) && fri(punkt(n))) { forra.set(n.join(), c); ko.push(n); }
    }
  }
  return null;
}

const nere = new Set();
function hall(key, pa) {
  if (pa === nere.has(key)) return;
  window.dispatchEvent(new KeyboardEvent(pa ? "keydown" : "keyup", { key, bubbles: true }));
  if (pa) nere.add(key); else nere.delete(key);
}
const slapp = () => [...nere].forEach((k) => hall(k, false));

function ga(l, mot) {
  const v = Math.atan2(mot.y - l.p.y, mot.x - l.p.x);
  if (!l.tre) {
    hall("ArrowRight", Math.cos(v) > 0.38); hall("ArrowLeft", Math.cos(v) < -0.38);
    hall("ArrowDown", Math.sin(v) > 0.38); hall("ArrowUp", Math.sin(v) < -0.38);
    return;
  }
  const d = Math.atan2(Math.sin(v - l.riktning), Math.cos(v - l.riktning));
  hall("ArrowDown", false);
  hall("ArrowRight", d > 0.12); hall("ArrowLeft", d < -0.12); hall("ArrowUp", Math.abs(d) < 0.6);
}

async function svara(ratt) {
  const ruta = document.querySelector(".adv-q-overlay");
  const falt = ruta.querySelector(".rakna-input");
  if (falt) {
    const summa = (ruta.querySelector(".a4-card").textContent.match(/\d[\d\s]*\+[\d\s+]+/) || [""])[0].split("+").reduce((s, t) => s + Number(t.replace(/\s/g, "")), 0);
    falt.value = String(ratt ? summa : summa + 1);
    ruta.querySelector(".rakna-submit").click();
  } else {
    const text = ruta.textContent;
    const svar = [...RATT].find(([q]) => text.includes(q))[1];
    [...ruta.querySelectorAll(".quiz-opt")].find((b) => b.textContent.includes(svar) === ratt).click();
  }
  await vanta(150);
  [...ruta.querySelectorAll("button")].find((b) => b.textContent.includes("Fortsätt")).click();
  await vanta(50);
}

export async function pilot({ till = Infinity, fel = 0, vand = 0, ruta = () => {} } = {}) {
  let vagen = null, k = 0, mal = null, senast = 0, bilder = 0;
  for (;;) {
    const nu = await bild();
    const l = lage();
    if (!l) { slapp(); return { klar: true, bilder }; }
    bilder++;
    ruta(nu, l);
    if (document.querySelector(".adv-q-overlay")) {
      slapp();
      await svara(fel-- <= 0);
      vagen = null;
      continue;
    }
    const kvar = l.stationer.filter((s) => !s.klar);
    if (l.stationer.length - kvar.length >= till) { slapp(); return { klar: false, bilder }; }
    if (!vagen || l.tre !== mal.tre) {
      const val = (kvar.length ? kvar.map((s) => [s, vag(l, s)]) : [[l.mal, vag(l, l.mal, JATTE_RADIE)]]).filter(([, w]) => w).sort((a, b) => a[1].length - b[1].length)[0];
      if (!val) throw new Error("ingen väg");
      mal = { ...val[0], tre: l.tre };
      vagen = val[1];
      k = 0;
    }
    if (avst(l.p, mal) <= NARA + 6) {
      slapp();
      window.dispatchEvent(new KeyboardEvent("keydown", { key: "e", bubbles: true }));
      await vanta(80);
      vagen = null;
      continue;
    }
    if (vand && l.tre && nu - senast > vand) { // vänd tvärt och gå tillbaka en bit
      senast = nu;
      slapp();
      hall("ArrowDown", true);
      for (const slut = nu + 700; performance.now() < slut;) ruta(await bild(), lage() || l);
      slapp();
      vagen = null;
      continue;
    }
    while (k < vagen.length - 1 && avst(vagen[k], l.p) < 24) k++;
    ga(l, vagen[k]);
  }
}
