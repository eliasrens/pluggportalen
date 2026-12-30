// ============================================================================
// Pluggporten – äventyret i 3D: gruvan-yta.js  (#957)
// ----------------------------------------------------------------------------
// Ritar grottans golvyta på en canvas ur samma geometri som kollisionen. Delas av
// golvtexturen och den lilla kartan, så båda visar exakt det man kan gå på.
// ============================================================================

import { CHAMBERS, CORRIDORS, START_ROOM, WORLD } from "../themes/gruvan-map.js";
import { rng } from "../themes/gruvan-scen-svg.js";
import { lyktor } from "./gruvan-plan.js";

/** Fyll hela grottan i en färg. dr = så många px större (+) eller mindre (−). */
export function fyllGrotta(g, dr, farg) {
  g.fillStyle = g.strokeStyle = farg;
  g.lineCap = "round";
  for (const c of CHAMBERS) {
    g.beginPath();
    g.arc(c.x, c.y, c.r + dr, 0, Math.PI * 2);
    g.fill();
  }
  for (const s of CORRIDORS) {
    g.lineWidth = 2 * (s.r + dr);
    g.beginPath();
    g.moveTo(s.a.x, s.a.y);
    g.lineTo(s.b.x, s.b.y);
    g.stroke();
  }
}

/** Ett mjukt sken på golvet. farg = "r,g,b". */
function sken(g, x, y, r, farg, styrka) {
  const t = g.createRadialGradient(x, y, 0, x, y, r);
  t.addColorStop(0, `rgba(${farg},${styrka})`);
  t.addColorStop(1, `rgba(${farg},0)`);
  g.fillStyle = t;
  g.fillRect(x - r, y - r, 2 * r, 2 * r);
}

/** Golvet: mörkt berg, jord som ljusnar mot mitten av gången, grus och lyktsken. */
export function ritaGolv(canvas, bredd = 2048) {
  const k = bredd / WORLD.w;
  canvas.width = bredd;
  canvas.height = Math.round(WORLD.h * k);
  const g = canvas.getContext("2d");
  g.scale(k, k);
  g.fillStyle = "#1d1622";
  g.fillRect(0, 0, WORLD.w, WORLD.h);
  // Många små steg från mörk kant till ljus mitt, så att övergången inte syns som ringar.
  const kant = [96, 71, 54], mitt = [154, 120, 91];
  fyllGrotta(g, 14, "#35281f");
  for (let i = 0; i <= 20; i++) fyllGrotta(g, -3 * i, `rgb(${kant.map((c, n) => Math.round(c + ((mitt[n] - c) * i) / 20))})`);
  const slump = rng(909);
  for (let i = 0; i < 5200; i++) {
    const x = slump() * WORLD.w, y = slump() * WORLD.h, r = 1 + slump() * 5;
    g.fillStyle = slump() > 0.5 ? "rgba(255,226,190,0.07)" : "rgba(40,24,18,0.1)";
    g.beginPath();
    g.ellipse(x, y, r * 1.5, r, slump() * 3, 0, Math.PI * 2);
    g.fill();
  }
  for (const l of lyktor()) sken(g, l.x, l.y, 150, "255,196,112", 0.5);
  sken(g, 0, START_ROOM.y, START_ROOM.r * 1.6, "251,233,196", 0.4); // dagsljus från gruvöppningen
}

/** Rund, mjuk ljusfläck (vit) för kristallernas sken på golvet. */
export function ritaSken(canvas) {
  canvas.width = canvas.height = 64;
  sken(canvas.getContext("2d"), 32, 32, 32, "255,255,255", 1);
}
