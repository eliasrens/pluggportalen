// Pingvinen i 3D. Kroppen är pingvin.js, som julpingvinen också har.

import { pingvinAnsikte, pingvinKropp, pingvinMatt, vinge } from "../pingvin.js";

const FJADER = "#46557A";

export const recept = {
  matt: pingvinMatt(),
  delar: ({ fot }) => [...pingvinKropp(fot, FJADER), ...vinge("armV", -1, FJADER), ...vinge("armH", 1, FJADER), ...pingvinAnsikte()],
};
