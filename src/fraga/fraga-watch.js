// ============================================================================
// Fråga klassen (#932, spec §6.1, §8): elevens bevakare – samma mönster som
// Prov (prov-watch.js). "Fråga klassen" syns i menyn bara när elevens klass
// har en ÖPPEN frågestund: EN onSnapshot (fraga-data.js
// lyssnaOppnaFragestunder, classId in … + status == "oppen" – en förberedd
// syns aldrig). Svarssidan läser frågestunderna härifrån – ingen egen läsning
// av listan. Laddas DYNAMISKT av ui.js (getFragaVisible) – aldrig i bootgrafen
// (#271).
//
// API
//   fragaVisibleFor(meId) → Promise<boolean> (startar bevakningen första gången)
//   fragaForMe(meId)      → Promise<{ oppna, myClassIds }> (oppna nyast öppnad först)
//   onFragaChange(fn)     → fn({ oppna, synligt, nyOppen, andrat }) · @returns avsluta
//   stopFragaWatch()
// ============================================================================

import { getClasses } from "../data-classes.js";
import { lyssnaOppnaFragestunder } from "./fraga-data.js";

let watch = null; // { meId, myClassIds, oppna, unsub, ready }
const lyssnare = new Set();

export function onFragaChange(fn) {
  lyssnare.add(fn);
  return () => lyssnare.delete(fn);
}

function meddela(w, fore, nyOppen) {
  const info = { oppna: w.oppna, synligt: w.oppna.length > 0, nyOppen, andrat: fore !== (w.oppna.length > 0) };
  lyssnare.forEach((fn) => { try { fn(info); } catch (e) { console.warn(e); } });
}

export function stopFragaWatch() {
  if (!watch) return;
  watch.unsub?.();
  watch = null;
}

/** Starta (eller återanvänd) bevakningen för eleven. */
export async function fragaForMe(meId) {
  if (!meId) {
    stopFragaWatch();
    return { oppna: [], myClassIds: [] };
  }
  if (watch?.meId !== meId) {
    stopFragaWatch();
    const w = { meId, myClassIds: [], oppna: [], unsub: null };
    watch = w;
    w.ready = (async () => {
      const klasser = await getClasses().catch(() => []);
      if (watch !== w) return;
      w.myClassIds = klasser.filter((c) => Array.isArray(c.studentIds) && c.studentIds.includes(meId)).map((c) => c.id);
      if (!w.myClassIds.length) return;
      // Sidomenyn väntar på svaret – häng aldrig mer än 4 s (offline o.d.).
      const timeout = new Promise((resolve) => setTimeout(resolve, 4000));
      let forsta = true;
      await Promise.race([timeout, new Promise((resolve) => {
        w.unsub = lyssnaOppnaFragestunder(w.myClassIds, (oppna) => {
          if (watch !== w) return;
          const fore = new Set(w.oppna.map((fs) => fs.id));
          const varSynligt = w.oppna.length > 0;
          w.oppna = oppna;
          // Ny = en frågestund som inte var öppen nyss (även en som öppnats igen).
          const ny = !forsta && oppna.some((fs) => !fore.has(fs.id));
          forsta = false;
          meddela(w, varSynligt, ny);
          resolve();
        }, (err) => {
          console.warn("Fråga klassen: kunde inte bevaka frågestunder", err);
          resolve();
        });
      })]);
    })();
  }
  const w = watch;
  await w.ready;
  return { oppna: w.oppna, myClassIds: w.myClassIds };
}

/** Ska Fråga klassen synas i elevens meny? Första anropet startar bevakningen. */
export async function fragaVisibleFor(meId) {
  const info = await fragaForMe(meId);
  return info.oppna.length > 0;
}
