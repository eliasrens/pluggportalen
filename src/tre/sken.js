// ============================================================================
// Mjuka ljusfläckar på canvas: sken.js  (#957, utbrutna ur Gruvan i #966)
// Figurens skugga är samma fläck i svart.
// ============================================================================

/** Ett mjukt sken. farg = "r,g,b". */
export function sken(g, x, y, r, farg, styrka) {
  const t = g.createRadialGradient(x, y, 0, x, y, r);
  t.addColorStop(0, `rgba(${farg},${styrka})`);
  t.addColorStop(1, `rgba(${farg},0)`);
  g.fillStyle = t;
  g.fillRect(x - r, y - r, 2 * r, 2 * r);
}

/** Rund, mjuk ljusfläck (vit) på en egen liten canvas. */
export function ritaSken(canvas) {
  canvas.width = canvas.height = 64;
  sken(canvas.getContext("2d"), 32, 32, 32, "255,255,255", 1);
}
