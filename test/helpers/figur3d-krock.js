// Figurerna i 3D (#1037): hur djupt det figuren bär går in i den, i en viss ställning. Bara tal, i bildens mått.
import { byggSkelett } from "../../src/figur3d/skelett.js";
import { tillMeter } from "../../src/figur3d/bygg.js";
import { PER_METER } from "../../src/figur3d/delar.js";
import { avstand } from "./figur3d-avstand.js";

/** Figurens fasta delar, med lådan runt var och en. Armarna och det målade är inte med. */
export function hinder({ matt, delar }) {
  return delar(matt).filter((d) => d.kant && d.led !== "armH" && d.led !== "armV" && d.nat.tri.length > 20).map(({ led, nat }) => ({
    led: typeof led === "function" ? "bal" : led, nat,
    min: [0, 1, 2].map((k) => Math.min(...nat.pos.map((p) => p[k]))), max: [0, 1, 2].map((k) => Math.max(...nat.pos.map((p) => p[k]))),
  }));
}

/** Var `tacker` punkter: glest, för avståndet till ett nät är dyrt att räkna. */
export const glest = (delar, antal = 90) => {
  const p = delar.filter((d) => d.kant || d.nat.pos.length > 60).flatMap((d) => d.nat.pos), steg = Math.max(1, Math.floor(p.length / antal));
  return p.filter((_, i) => i % steg === 0);
};

/** skelettet för en figur. flyttad(p, fran, till) = punkten på leden fran, sedd från leden till, i ställningen som gäller. */
export function stallbar(T, matt) {
  const bas = byggSkelett(T, matt), rum = tillMeter(matt.golv), ben = Object.fromEntries(bas.skelett.bones.map((b) => [b.name, b]));
  const vila = (led) => new T.Vector3(...rum(matt.leder[led].vid));
  return {
    stall(p, ligger = 0, lage = null) { bas.satLigger(ligger); if (lage) bas.satLage(lage); bas.stall(p); bas.rot.updateMatrixWorld(true); },
    /** Till leden `till`, eller till världen (meter) när den utelämnas. */
    flytt(fran, till) {
      const m = ben[fran].matrixWorld.clone().multiply(new T.Matrix4().makeTranslation(vila(fran).negate()));
      if (till) m.premultiply(ben[till].matrixWorld.clone().invert()).premultiply(new T.Matrix4().makeTranslation(vila(till)));
      return (p) => { const v = new T.Vector3(...rum(p)).applyMatrix4(m); return till ? [50 + v.x * PER_METER, matt.golv - v.y * PER_METER, v.z * PER_METER] : [v.x * PER_METER, v.y * PER_METER, v.z * PER_METER]; };
    },
  };
}

/** Det djupaste som någon punkt på leden `fran` går in i figuren: { djup, var }. */
export function djupast(stallbart, fran, punkter, delar) {
  let varst = { djup: 0, var: "" };
  for (const led of new Set(delar.map((d) => d.led))) {
    const flytta = stallbart.flytt(fran, led), p = punkter.map(flytta);
    for (const d of delar) if (d.led === led) for (const q of p) {
      if (q.some((v, k) => v < d.min[k] || v > d.max[k])) continue;
      const djup = -avstand(q, d.nat);
      if (djup > varst.djup) varst = { djup, var: `${led} ${q.map(Math.round)}` };
    }
  }
  return varst;
}
