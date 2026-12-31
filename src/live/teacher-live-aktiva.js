// ============================================================================
// Live – matcherna som pågår eller väntar i lobbyn (#460, #543, #996)
// ----------------------------------------------------------------------------
//   foljAktiva({ role, onLista, onFel })  ALLA lärares matcher i realtid. Årskurskontot
//                  (#678) ser bara matcher med någon av sina klasser – andra får det inte
//                  styra. En match vars tid gått ut utan att någon projektor var öppen
//                  markeras klar härifrån (vilken klient som helst får, reglerna kollar
//                  tiden). Svarar med en funktion som slutar följa.
//   aktivaRader(ctx, host)                rita(lista): raderna i avsnittet Pågår. Klockan
//                  går varje sekund, och raden ritas bara om när matchen har ändrats, så
//                  att fokus och en öppen fråga ("Radera …?") ligger kvar.
// ============================================================================

import { getGameMode } from "./modes/index.js";
import { formatOf } from "./formats/index.js";
import { watchActiveSessions, autoFinish, setClassDivisor, deleteLiveSession } from "./live-data.js";
import { openDivisorDialog } from "./live-divisor-dialog.js";
import { canSeeLiveSession } from "../teacher-role.js";
import { serverNow } from "./live-clock.js";
import { phaseAt, formatClock } from "./live-core.js";
import { bekrafta, h, knapp, rader } from "../larare-ui/index.js";
import { direktknapp, listrad, plats } from "../larare-undervisning/rad.js";
import { onAuthChange } from "../auth.js";

const finishTried = new Set();
onAuthChange(() => finishTried.clear()); // nästa lärare i samma flik (#999)
function avslutaUtgangna(lista) {
  for (const s of lista) {
    if (phaseAt(s, serverNow()).phase === "ended" && !finishTried.has(s.id)) {
      finishTried.add(s.id);
      autoFinish(s.id);
    }
  }
}

export function foljAktiva({ role, onLista = () => {}, onFel = () => {} }) {
  let aktiva = [];
  const varv = () => { avslutaUtgangna(aktiva); onLista(aktiva); };
  const sluta = watchActiveSessions((lista) => { aktiva = lista.filter((s) => canSeeLiveSession(s, role)); varv(); }, (err) => { clearInterval(iv); onFel(err); });
  const iv = setInterval(varv, 1000);
  return () => { sluta(); clearInterval(iv); };
}

function statusText(s) {
  const ph = phaseAt(s, serverNow());
  if (ph.phase === "lobby") return "I lobbyn, väntar på start";
  if (ph.phase === "countdown") return "Startar…";
  if (ph.phase === "live") return s.durationSeconds == null ? "Pågår" : `Pågår · ${formatClock(ph.msLeft)} kvar`;
  return "Tiden är ute";
}

export function aktivaRader(ctx, host) {
  const kvar = new Map(); // id → { nyckel, rad, lage }
  const nyckel = (s) => JSON.stringify([s.name, s.status, s.gameMode, s.durationSeconds, s.questionCount, s.createdByName, s.classDivisors]);

  /** Knappen med samma namn. Raden kan ha ritats om medan den hade fokus eller en ruta låg över sidan. */
  const fokusera = (namn) => namn && [...host.querySelectorAll("button")].find((b) => b.getAttribute("aria-label") === namn)?.focus();

  function nyRad(s) {
    const mode = getGameMode(s.gameMode), format = formatOf(s), svar = plats(), lage = h("span", {});
    const radera = () => bekrafta(svar, {
      text: `Radera "${s.name}"? Matchen har inte startat och tas bort helt. Elever som väntar i lobbyn får se att den ställts in.`,
      knapp: "Radera matchen", onJa: () => deleteLiveSession(s.id),
    });
    const rad = listrad({
      fast: true, namn: s.name, lage, plats: svar, cls: "live-aktiv",
      under: [format?.displayName, mode ? mode.displayName : s.gameMode,
        s.durationSeconds == null ? `${Number(s.questionCount) || 0} frågor` : `${Math.round(s.durationSeconds / 60)} min`,
        s.createdByName && `skapad av ${s.createdByName}`].filter(Boolean).join(" · "),
      direkt: [
        direktknapp("Öppna projektorvy", s.name, () => ctx.go(`#/larare/live?id=${s.id}`)),
        format?.classDivisors && direktknapp("Ändra nämnare", s.name, (e) => {
          const namn = e.currentTarget.getAttribute("aria-label");
          openDivisorDialog(document.body, { session: s, larare: true, save: (cid, n) => setClassDivisor(s.id, cid, n), vidStangd: () => fokusera(namn) });
        }),
        s.status === "lobby" && knapp({ text: "Radera", namn: `Radera: ${s.name}`, typ: "tabort", onClick: radera }),
      ].filter(Boolean),
    });
    return { nyckel: nyckel(s), rad, lage };
  }

  return function rita(lista) {
    const ids = new Set(lista.map((s) => s.id));
    let andrat = !host.firstChild;
    for (const id of kvar.keys()) if (!ids.has(id)) { kvar.delete(id); andrat = true; }
    for (const s of lista) {
      if (kvar.get(s.id)?.nyckel !== nyckel(s)) { kvar.set(s.id, nyRad(s)); andrat = true; }
      const { lage } = kvar.get(s.id), text = statusText(s);
      if (lage.textContent !== text) lage.textContent = text;
      lage.className = phaseAt(s, serverNow()).phase === "lobby" ? "" : "lu-pagar";
    }
    if (!andrat) return;
    const fokus = host.contains(document.activeElement) && document.activeElement.getAttribute("aria-label");
    host.replaceChildren(lista.length ? rader(...lista.map((s) => kvar.get(s.id).rad)) : h("p", { class: "lu-svag" }, "Ingen match pågår."));
    if (fokus && !host.contains(document.activeElement)) fokusera(fokus);
  };
}
