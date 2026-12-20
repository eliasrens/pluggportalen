// ============================================================================
// Läxor (#939, fix F1): klassens synliga läxor via Firestores REST-API
// (documents:runQuery) i stället för SDK:ts strömmar.
//
// VARFÖR: SDK:t kör alla frågor (onSnapshot, getDocs, getDocsFromServer) över
// EN långlivad Listen-ström, och reglerna prövar `synligFran <= request.time`
// mot tiden då strömmen öppnades. En fråga vars övre gräns ligger efter det
// nekas (permission-denied) – en ny läxa kan alltså aldrig hämtas med SDK:t så
// länge sidan är öppen (verifierat mot emulatorn, se docs/LAXOR.md). Ett eget
// HTTP-anrop får request.time = nu, så gränsen "serverns nu − marginal" går.
// Samma regler, samma läsningar (minst en per fråga), samma index.
//
// Formen (byggFraga/franSvar) ligger i laxor-rest-form.js (ren, testad);
// hamtaRest gör anropet med elevens ID-token mot samma värd som SDK:t (QA-proxyn i QA).
// ============================================================================

import { auth, db } from "../../firebase-config.js";
import { byggFraga, franDok, franSvar } from "./laxor-rest-form.js";

/** fetch mot Firestores REST-API (samma värd som SDK:t) med elevens ID-token. Fel → kastar med `code`. */
async function anrop(sokvag, init = {}) {
  const s = db.toJSON?.().settings || db._settings || {};
  const bas = s.host ? `${s.ssl === false ? "http" : "https"}://${s.host}` : "https://firestore.googleapis.com";
  const token = await auth.currentUser?.getIdToken();
  if (!token) throw Object.assign(new Error("Inte inloggad."), { code: "unauthenticated" });
  const res = await fetch(`${bas}/v1/projects/${db.app.options.projectId}/databases/(default)/documents${sokvag}`, {
    ...init,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
  });
  const svar = await res.json().catch(() => null);
  if (!res.ok) {
    const status = String((Array.isArray(svar) ? svar[0] : svar)?.error?.status || res.status);
    const code = status === "PERMISSION_DENIED" ? "permission-denied" : status === "NOT_FOUND" ? "not-found" : status;
    throw Object.assign(new Error(`Läxorna kunde inte hämtas (${status}).`), { code });
  }
  return svar;
}

/** Kör frågan. Nekad/fel → kastar ett fel med `code` (som SDK:t: "permission-denied" …). */
export async function hamtaRest(arg) {
  return franSvar(await anrop(":runQuery", { method: "POST", body: JSON.stringify(byggFraga(arg)) }));
}

/**
 * EN läxa (#941): GET laxor/{id} med request.time = nu – en läxa som blivit
 * synlig efter att SDK:ts ström öppnades nekas annars (se ovan). Nekad eller
 * saknas → kastar ("permission-denied" / "not-found").
 */
export async function hamtaRestLaxa(id) {
  return franDok(await anrop(`/laxor/${encodeURIComponent(id)}`));
}
