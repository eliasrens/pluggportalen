// ============================================================================
// Figurerna i 3D (#1036): det som hattarna delar.
//
//   insida(r, y, farg)  → hattens undersida, sedd nerifrån när figuren ligger i sängen
// ============================================================================

import { ritat } from "./delar.js";
import { antal, rutnat } from "./nat.js";

/** Hattens undersida: en skiva på höjden y, vänd neråt. Utan den syns hattens insida som svarta fläckar. */
export const insida = (r, y, farg, { djup = r, inre = 0 } = {}) => ritat("huvud", rutnat(antal(24, 12), 2, (u, v) => {
  const a = u * 2 * Math.PI, k = inre + (1 - inre) * v;
  return [50 + r * k * Math.cos(a), y, djup * k * Math.sin(a)];
}), farg);
