// ============================================================================
// Pluggporten – AUTOMATISK BAKSIDA av en figur (#956, epic #953, uppdraget §7.3)
// ----------------------------------------------------------------------------
// Räknar fram en enkel baksida ur figurens framsida (art-characters-art.js och
// säsongsfigurerna), så att varje figur – även en som ritas i framtiden – har
// en: samma form och kontur, bakhuvud och rygg i huvudfärgen, utan ansikte och
// mage. Riktiga, handritade baksidor bor i bak-figurer.js och går före.
//
// Så funkar det: konsten är en platt lista av former på det gemensamma
// ankargriddet (art-style.js). Varje form jämförs med de andra:
//   • ligger den helt inne i en annan form är den en detalj (ögon, mage, kind,
//     innerörat) och tas bort – utom breda band och skal på kroppen (biets
//     ränder, sköldpaddans skal, bälten, halsdukar), som går runt eller sitter på ryggen
//   • det som ritas på ansiktet (snabel, skägg, morrhår) tas bort
//   • svans, vingar och mantel ligger BAKOM kroppen framifrån → överst här
//   • allt spegelvänds: figurens högra hand syns till vänster bakifrån
// ============================================================================

import { O } from "../art-style.js";

/** Så många tal tar varje path-kommando. */
const ANTAL = { M: 2, L: 2, T: 2, H: 1, V: 1, Q: 4, S: 4, C: 6, A: 7, Z: 0 };

/** Punkterna (även kontrollpunkterna) i en path – räcker för en rundlig ram. */
function pathPunkter(d) {
  const ut = [];
  let x = 0, y = 0, sx = 0, sy = 0;
  for (const [, kod, resten] of d.matchAll(/([a-zA-Z])([^a-zA-Z]*)/g)) {
    const stor = kod.toUpperCase();
    const rel = kod !== stor;
    const tal = (resten.match(/-?\d*\.?\d+/g) || []).map(Number);
    if (stor === "Z") { x = sx; y = sy; continue; }
    for (let i = 0; i + ANTAL[stor] <= tal.length; i += ANTAL[stor]) {
      const t = tal.slice(i, i + ANTAL[stor]);
      const [ox, oy] = rel ? [x, y] : [0, 0];
      if (stor === "H") x = ox + t[0];
      else if (stor === "V") y = oy + t[0];
      else {
        const par = stor === "A" ? t.slice(5) : t;
        for (let j = 0; j < par.length; j += 2) ut.push([ox + par[j], oy + par[j + 1]]);
        [x, y] = ut[ut.length - 1];
      }
      ut.push([x, y]);
      if (stor === "M" && i === 0) { sx = x; sy = y; }
    }
  }
  return ut;
}

/** Formens ram { x0, y0, x1, y1, cx, cy, w, h } (utan konturens bredd). */
function ram(tagg, a) {
  const n = (k) => Number(a[k]) || 0;
  let p;
  if (tagg === "path") p = pathPunkter(a.d || "");
  else if (tagg === "line") p = [[n("x1"), n("y1")], [n("x2"), n("y2")]];
  else if (tagg === "rect") p = [[n("x"), n("y")], [n("x") + n("width"), n("y") + n("height")]];
  else {
    const rx = n("rx") || n("r"), ry = n("ry") || n("r");
    p = [[n("cx") - rx, n("cy") - ry], [n("cx") + rx, n("cy") + ry]];
  }
  // Flytt och skala räknas med; små vridningar (öron) ändrar ramen försumbart.
  const flytt = /translate\(\s*([-\d.]+)[\s,]+([-\d.]+)/.exec(a.transform || "");
  const skala = Number((/scale\(\s*([-\d.]+)/.exec(a.transform || "") || [])[1] || 1);
  const xs = p.map((q) => q[0] * skala + (flytt ? +flytt[1] : 0));
  const ys = p.map((q) => q[1] * skala + (flytt ? +flytt[2] : 0));
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  return { x0, y0, x1, y1, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0 };
}

const FORM = /<(path|ellipse|circle|rect|line)\b([^>]*?)\/>/g;

/** Konsten som en lista av former i ritordning. */
export function former(art) {
  return [...art.matchAll(FORM)].map(([svg, tagg, attr]) => {
    const a = Object.fromEntries([...attr.matchAll(/([\w-]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]));
    const linje = !!a.stroke && a.stroke !== "none";
    const fylld = a.fill !== "none" && tagg !== "line";
    return {
      svg,
      fyll: a.fill,
      linje,
      bredd: Number(a["stroke-width"]) || 0,
      fylld,
      kropp: fylld && a.stroke === O, // ifylld form med kontur = en kroppsdel
      ...ram(tagg, a),
    };
  });
}

/** Ligger ramen b inne i ramen a? (lite slack för konturen) */
const inne = (b, a, slack = 1.5) =>
  b.x0 >= a.x0 - slack && b.x1 <= a.x1 + slack && b.y0 >= a.y0 - slack && b.y1 <= a.y1 + slack;

const sista = (lista, test) => lista.reduce((hittad, f, i) => (test(f, i) ? i : hittad), -1);

/**
 * Baksidan ur framsidans konst (SVG-innehåll utan <svg>).
 * @param {string} art framsidan
 * @param {{huvud?: string}} [val] `huvud`: bakhuvudets färg när den inte är kroppens
 */
export function autoBaksida(art, { huvud: huvudFarg } = {}) {
  const alla = former(art);
  const kropp = sista(alla, (f) => f.kropp && f.w >= 34 && f.h >= 30 && f.x0 < 50 && f.x1 > 50 && f.y0 < 85 && f.y1 > 85);
  const huvud = sista(alla, (f, i) =>
    i > kropp && f.kropp && Math.abs(f.cx - 50) <= 3 && f.cy >= 30 && f.cy <= 42 && f.w >= 38 && f.w <= 56 && f.h >= 36);
  const fot = alla.findIndex((f) => f.kropp && f.cy >= 104 && f.cy <= 113);
  // Allt före fötterna och kroppen ligger bakom figuren framifrån.
  const start = Math.max(0, fot >= 0 ? Math.min(fot, kropp) : kropp);
  const ansikte = huvud >= 0 ? huvud : kropp; // ägg-figurerna har huvud och kropp i ett
  const farg = huvudFarg || (kropp >= 0 ? alla[kropp].fyll : null);

  const golv = [], figur = [], overst = [], kvar = [];
  alla.forEach((f, i) => {
    if (!f.linje && f.cy > 110) return golv.push(f.svg); // skuggan under figuren
    if (i > ansikte) {
      if (f.cx >= 36 && f.cx <= 64 && f.cy >= 30 && f.cy < 60) return undefined; // på ansiktet
      if (!f.linje) return undefined; // kinder, fläckar och ljusa partier
    }
    if (kvar.some((k) => inne(f, k))) {
      const band = f.kropp ? f.w >= 30 : f.fylld ? !f.linje && f.w >= 30 && f.h <= 12 : f.bredd >= 4;
      const runtKroppen = i > kropp && f.cy >= 60 && band;
      if (!runtKroppen) return undefined;
    }
    if (f.kropp) kvar.push(f);
    const man = i < huvud && i > kropp && f.kropp && inne(alla[huvud], f, 0); // lejonets man täcker nacken
    const svg = i === huvud && farg ? f.svg.replace(/fill="[^"]*"/, `fill="${farg}"`) : f.svg;
    return (i < start || man ? overst : figur).push(svg);
  });
  return spegla(golv.join("") + figur.join("") + overst.join(""));
}

/** Spegelvänd SVG-innehåll i en viewBox med bredden w. */
export function spegla(art, w = 100) {
  return `<g transform="translate(${w} 0) scale(-1 1)">${art}</g>`;
}
