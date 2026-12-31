// Gården syns eller är gömd (#1027), oavsett vad src/gard-syns.js säger just nu. Importeras före första import() av src-moduler.
//   import { GARD } from "./helpers/gard-lage.js";     gömd: GARD = false
//   import "./helpers/gard-pa.js";                     först i filen: hela testfilen kör med gården påslagen, GARD = true
// En testfil som ska köras i båda lägena har en liten syskonfil, <namn>-pa.test.js, som slår på gården och importerar den.
import { register } from "node:module";

export const GARD = process.env.GARD_SYNS === "1";

const FIL = new URL("../../src/gard-syns.js", import.meta.url).href;
register(`data:text/javascript,${encodeURIComponent(`export const load = (url, ctx, next) => (url === ${JSON.stringify(FIL)}
  ? { shortCircuit: true, format: "module", source: "export const GARDEN_SYNS = ${GARD};" } : next(url, ctx));`)}`);
