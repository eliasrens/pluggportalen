// ============================================================================
// Läxor (#939, fix F1): REST-formen för documents:runQuery – ren (ingen DOM,
// ingen Firebase), används av laxor-rest.js och testas i test/laxor-elev.test.js.
//   byggFraga({ classIds, fran, till, max }) → runQuery-kroppen
//   franRest(värde) / franSvar(svar)         → JS (tider blir Date)
//   franDok(dokument)                        → { id, ...fält } (GET av en läxa, #941)
// ============================================================================

const iso = (ms) => new Date(ms).toISOString();

/** runQuery-kroppen: classId in klasser, arkiverad == false, fran < synligFran <= till, nyast först. */
export function byggFraga({ classIds, fran, till, max }) {
  const falt = (fieldPath, op, value) => ({ fieldFilter: { field: { fieldPath }, op, value } });
  return {
    structuredQuery: {
      from: [{ collectionId: "laxor" }],
      where: {
        compositeFilter: {
          op: "AND",
          filters: [
            falt("classId", "IN", { arrayValue: { values: classIds.map((c) => ({ stringValue: c })) } }),
            falt("arkiverad", "EQUAL", { booleanValue: false }),
            falt("synligFran", "GREATER_THAN", { timestampValue: iso(fran) }),
            falt("synligFran", "LESS_THAN_OR_EQUAL", { timestampValue: iso(till) }),
          ],
        },
      },
      orderBy: [{ field: { fieldPath: "synligFran" }, direction: "DESCENDING" }],
      limit: max,
    },
  };
}

/** Ett REST-värde → JS (tider blir Date, som tillMs i veckans-laxor.js tar emot). */
export function franRest(v) {
  if (!v || typeof v !== "object") return null;
  if ("stringValue" in v) return v.stringValue;
  if ("booleanValue" in v) return v.booleanValue;
  if ("integerValue" in v) return Number(v.integerValue);
  if ("doubleValue" in v) return Number(v.doubleValue);
  if ("timestampValue" in v) return new Date(v.timestampValue);
  if ("nullValue" in v) return null;
  if ("arrayValue" in v) return (v.arrayValue.values || []).map(franRest);
  if ("mapValue" in v) return franFalt(v.mapValue.fields);
  if ("referenceValue" in v) return v.referenceValue;
  return null;
}

const franFalt = (fields) => Object.fromEntries(Object.entries(fields || {}).map(([k, v]) => [k, franRest(v)]));

/** Ett REST-dokument ({ name, fields }) → { id, ...fält }, annars null. */
export function franDok(dok) {
  return typeof dok?.name === "string" && dok.name ? { id: dok.name.split("/").pop(), ...franFalt(dok.fields) } : null;
}

/** runQuery-svaret → [{ id, ...fält }] (rader utan document = bara readTime, t.ex. tom träff). */
export function franSvar(svar) {
  return (Array.isArray(svar) ? svar : []).map((r) => franDok(r?.document)).filter(Boolean);
}
