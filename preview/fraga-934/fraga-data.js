// Stub (#934): frågestunden och svarslyssnaren utan Firestore. Styrs från
// konsolen/sidan: window.fkpSvar(docs) skickar en ny "snapshot".
import { validateFragestund } from "../../src/fraga/fraga-modell.js";
import { FRAGESTUNDER } from "./data.js";

let lyssnare = null;
export async function hamtaFragestund(id) {
  const fs = FRAGESTUNDER[id];
  if (!fs) return null;
  const r = validateFragestund({ classId: "4a", anonym: true, visaForElever: false, ...fs });
  return { id, status: "oppen", ...r.value, status: fs.status || "oppen" };
}
export function lyssnaSvar(fsId, cb) {
  lyssnare = cb;
  window.fkpLyssnare = (window.fkpLyssnare || 0) + 1;
  setTimeout(() => cb(structuredClone(window.fkpStart?.(fsId) || [])), 150);
  return () => { lyssnare = null; window.fkpLyssnare -= 1; };
}
window.fkpSvar = (docs) => lyssnare?.(structuredClone(docs));
