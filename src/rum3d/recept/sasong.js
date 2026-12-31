// Recept i 3D: säsongerna. Halloween ligger i halloween.js och julen i jul.js.

import { HALLOWEEN } from "./halloween.js";
import { JUL } from "./jul.js";

export const SASONG = { ...HALLOWEEN, ...JUL };
