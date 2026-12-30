// ============================================================================
// Läxor E3 (#944, spec docs/UTVECKLINGSUPPDRAG_LAXOR.md §4.4): Pluggmynt för
// läxträningen – kopplingen till övningarnas krokar (glosorMynt i
// lxe-glosor.js, tabellMynt i lxe-tabell.js). Laddas lat ihop med övningen
// (OVNINGAR i lxe-bilagor.js); reglerna och talen: ../laxor-mynt.js.
//
//   kopplaGlosor(glosorMynt) / kopplaTabell(tabellMynt) – fyller krokarna och
//   betalar det som en tidigare vy lämnat kvar.
//
// UTBETALNINGEN går samma väg som övriga källor: data-mynt.js tjanaMynt med
// källan "laxa" (dagskvittot, taken). Mynten per rätt samlas per bilaga och
// betalas högst var BETALA_MS (och direkt när en Skriv-omgång är klar, målet
// i tabellen nås eller fliken döljs) – en transaktion per rätt svar vore för
// dyrt (§9). En bonus = en egen utbetalning där bocken (bonusar) skrivs i
// SAMMA transaktion (medDok) – reglerna (lxBonusarOk) nekar då hela
// transaktionen om bonusen redan finns, läxan inte syns eller mynten är av.
// Läxans myntPa/arkiverad läses ur bevakningen (lärarens ändringar live).
// Kassan betalas också före utloggningen (lxe-lamna.js). Hinner den inte det ligger
// mynten kvar på elevens post tills samma elev är tillbaka (#969).
//
// Raden (myntRad) visar mynten från den här bilagan i sessionen, bonusarna
// och MYNT_DAG_TAK_TEXT när dagstaket är nått. Övningen och sparningen av
// resultatet rörs aldrig av mynten.
// ============================================================================

import { escHtml } from "../../ui.js";
import { coinIcon } from "../../icons.js";
import { serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { serverNow } from "../../data-class-lock.js";
import { currentStudentId } from "../../auth.js";
import { laxorForMe } from "./laxor-watch.js";
import { innanUtloggning } from "./lxe-lamna.js";
import {
  KALLA, MYNT_DAG_TAK_TEXT, attBetala, bonusBelopp, bonusFalt, efterBetalning, glosBonusar, laxaGerMynt,
  myntRadDelar, noteraTak, nyKassa, rattSvar, tabellBonusar, takIdag,
} from "../laxor-mynt.js";

const BETALA_MS = 10000;
const OMFORSOK_MS = 30000;
const BONUS_TEXT = { glosor80: "Bonus för 80 % rätt", glosor100: "Bonus för alla rätt", tabellmal: "Bonus för målet" };

// `${meId}/${laxaId}/${bilagaId}` → { meId, laxaId, kassa, rad, timer, pagar, bonusRader }
const poster = new Map();
// meId → svenska dagen då dagstaket nåddes (gäller alla bilagor).
const takDagar = new Map();
// `${meId}/${laxaId}` → bonusar som vi vet är givna (bevakningens bock läses bara en gång).
const givnaNu = new Map();

const tjana = async (...a) => (await import("../../data-mynt.js")).tjanaMynt(...a);

/** Är postens elev inloggad? En utloggning laddar inte om sidan (delad dator). */
const inloggad = (p) => currentStudentId() === p.meId;

function post({ laxa, bilaga, meId, myntRad }) {
  const nyckel = `${meId}/${laxa.id}/${bilaga.id}`;
  let p = poster.get(nyckel);
  if (!p) {
    p = { meId, laxaId: laxa.id, kassa: nyKassa(), rad: null, timer: 0, pagar: null, bonusRader: [] };
    poster.set(nyckel, p);
  }
  if (myntRad) p.rad = myntRad;
  p.kassa.takDag = takDagar.get(meId) ?? p.kassa.takDag;
  return p;
}

/** Läxan som den ser ut i bevakningen just nu (null = inte synlig längre, eller eleven har loggat ut). */
async function aktuell(meId, laxaId) {
  if (currentStudentId() !== meId) return null;
  const { laxor } = await laxorForMe(meId);
  return laxor.find((l) => l.id === laxaId) || null;
}

async function givna(meId, laxaId) {
  const nyckel = `${meId}/${laxaId}`;
  if (!givnaNu.has(nyckel)) {
    const { bock } = await laxorForMe(meId);
    const b = bock(laxaId)?.bonusar;
    givnaNu.set(nyckel, new Set(Array.isArray(b) ? b : []));
  }
  return givnaNu.get(nyckel);
}

function rita(p) {
  const rad = p.rad;
  if (!rad?.isConnected) return;
  const { mynt: n, bonusar, tak } = myntRadDelar(p.kassa, p.bonusRader, serverNow());
  if (!n && !bonusar.length && !tak) {
    rad.hidden = true;
    return;
  }
  rad.classList.add("lxe-mynt-rad");
  rad.innerHTML = [
    n ? `<span>${coinIcon("1em")} +${n} Pluggmynt</span>` : "",
    ...bonusar.map((t) => `<span class="lxe-mynt-bonus">⭐ ${escHtml(t)}</span>`),
    tak ? `<span class="lxe-mynt-tak">${escHtml(MYNT_DAG_TAK_TEXT)}</span>` : "",
  ].join("");
  rad.hidden = false;
}

/** Sidomenyns myntsaldo direkt efter en utbetalning (annars först vid nästa navigering, #945). */
function visaSaldo(res) {
  const saldo = Number(res?.saldo);
  const span = document.querySelector("[data-sido-mynt]");
  if (!span || !Number.isFinite(saldo) || !(res.mynt > 0)) return;
  span.innerHTML = `${coinIcon(18)} ${Math.max(0, Math.floor(saldo)).toLocaleString("sv-SE")}`;
}

/** Betala det som väntar i kassan (i delar ≤ PER_GANG.laxa), en utbetalning i taget. */
function betala(p) {
  clearTimeout(p.timer);
  p.timer = 0;
  // Pågår en utbetalning tar dess slinga det nya också – annars en ny runda efteråt.
  if (p.pagar) return p.pagar.then(() => (p.kassa.vantar && !p.timer ? betala(p) : undefined));
  p.pagar = (async () => {
    while (inloggad(p)) {
      p.kassa.takDag = takDagar.get(p.meId) ?? p.kassa.takDag;
      const m = attBetala(p.kassa, serverNow());
      if (!m) break;
      let res = null;
      try {
        res = await tjana(KALLA, m, { studentId: p.meId });
      } catch (err) {
        console.warn("Läxor: mynten kunde inte betalas", err?.code || err);
      }
      if (res?.nekad && !inloggad(p)) res = null; // eleven loggade ut under tiden: mynten väntar
      efterBetalning(p.kassa, m, res, serverNow());
      if (inloggad(p)) visaSaldo(res);
      if (res?.tak) takDagar.set(p.meId, p.kassa.takDag);
      rita(p);
      if (!res) {
        p.timer = setTimeout(() => betala(p), OMFORSOK_MS);
        break;
      }
    }
  })().finally(() => {
    p.pagar = null;
  });
  return p.pagar;
}

const betalaSnart = (p) => {
  if (!p.timer) p.timer = setTimeout(() => betala(p), BETALA_MS);
};

/** Bonusarna i ordning, en transaktion var (bocken + mynten). */
async function geBonusar(p, bilagaId, nycklar) {
  const har = await givna(p.meId, p.laxaId);
  for (const k of nycklar) {
    if (har.has(k) || takIdag(p.kassa, serverNow())) continue;
    const laxa = await aktuell(p.meId, p.laxaId);
    if (!laxaGerMynt(laxa, serverNow())) return;
    let res;
    try {
      res = await tjana(KALLA, bonusBelopp(k), {
        studentId: p.meId,
        medDok: {
          vag: ["laxor", laxa.id, "elev", p.meId],
          falt: (fore, plan) => bonusFalt(fore, k, plan, { classId: laxa.classId, uppdaterad: serverTimestamp() }),
        },
      });
    } catch (err) {
      console.warn("Läxor: bonusen kunde inte betalas", bilagaId, err?.code || err);
      return;
    }
    if (res.tak) {
      noteraTak(p.kassa, serverNow());
      takDagar.set(p.meId, p.kassa.takDag);
    } else if (res.avbrutet) {
      har.add(k); // redan given (en annan flik eller dator)
    } else if (res.mynt > 0) {
      har.add(k);
      visaSaldo(res);
      p.bonusRader.push(`${BONUS_TEXT[k.split(":")[0]]}: +${res.mynt}!`);
    }
    rita(p);
  }
}

async function vidRatt(info) {
  if (!info?.meId || !info.laxa) return;
  const p = post(info);
  p.bonusRader = []; // en ny omgång: förra omgångens bonusar visas inte igen (#945)
  const laxa = await aktuell(p.meId, p.laxaId);
  if (rattSvar(p.kassa, laxa, serverNow())) betalaSnart(p);
  rita(p);
}

/** Omgången klar / målet nått: betala kassan, sedan bonusarna. */
async function vidKlar(info, nycklar) {
  if (!info?.meId || !info.laxa) return;
  const p = post(info);
  rita(p);
  await betala(p);
  const laxa = await aktuell(p.meId, p.laxaId);
  if (!laxaGerMynt(laxa, serverNow())) return;
  await geBonusar(p, info.bilaga.id, nycklar(await givna(p.meId, p.laxaId)));
}

export function kopplaGlosor(krok) {
  betalaAllt();
  krok.ratt = (info) => void vidRatt(info).catch((err) => console.warn("Läxor: mynt", err));
  krok.omgangKlar = (info) => void vidKlar(info, (har) => glosBonusar(info.procent, info.bilaga.id, [...har]))
    .catch((err) => console.warn("Läxor: mynt", err));
}

export function kopplaTabell(krok) {
  betalaAllt();
  krok.ratt = (info) => void vidRatt(info).catch((err) => console.warn("Läxor: mynt", err));
  krok.malNatt = (info) => void vidKlar(info, (har) => tabellBonusar(info.bilaga.id, [...har]))
    .catch((err) => console.warn("Läxor: mynt", err));
}

// Fliken döljs, sidan stängs eller eleven loggar ut: betala det som väntar.
const betalaAllt = () => Promise.all([...poster.values()].filter((p) => p.kassa.vantar || p.pagar).map(betala));
innanUtloggning(betalaAllt);
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") betalaAllt();
});
window.addEventListener("pagehide", betalaAllt);
