/** Kortaste vägen från vinkeln b till a, −π…π (radianer). */
export const vinkelDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
