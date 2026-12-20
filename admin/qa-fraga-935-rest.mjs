// ============================================================================
// QA-rigg #935 (slut-QA Fråga klassen): elever via REST genom förhandsvisningens
// proxy (admin/qa-emulator-proxy.mjs) – riktiga regler, riktiga ID-token. Bara
// emulatorn. Används när webbläsaren redan är inloggad som läraren/en elev och
// en ANDRA elev ska svara, eller för att visa att en elev i en annan klass nekas.
//
//   PREVIEW=http://…:8934 node admin/qa-fraga-935-rest.mjs svara 4a02 <fsId> '{"f1":[1],"f2":["Hajar"],"f3":4}'
//   PREVIEW=… node admin/qa-fraga-935-rest.mjs las 4b01 fragestunder/<fsId>          (elevens läsning)
//   PREVIEW=… node admin/qa-fraga-935-rest.mjs las 4b01 fragestunder/<fsId>/svar/<uid>
//   PREVIEW=… node admin/qa-fraga-935-rest.mjs owner fragestunder/<fsId>             (allt, Bearer owner)
//   PREVIEW=… node admin/qa-fraga-935-rest.mjs lista <fsId>                          (svaren, owner)
//   PREVIEW=… node admin/qa-fraga-935-rest.mjs fokus 4a [av]                          (fokuslås på klassen)
// Lösenord lilla123 (admin/qa-larkonton-seed.mjs). Svaret skrivs som klienten
// gör (classId, svar, uppdaterad = request.time) – reglerna avgör.
// ============================================================================

const PREVIEW = (process.env.PREVIEW || "").replace(/\/$/, "");
if (!PREVIEW) { console.error("Sätt PREVIEW=<förhandsvisningens origin>"); process.exit(1); }
const PROJ = "pluggportalen-so-2026";
const BAS = `${PREVIEW}/v1/projects/${PROJ}/databases/(default)/documents`;

async function loggaIn(namn) {
  const r = await fetch(`${PREVIEW}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=qa`, {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: `${namn}@elev.pluggportalen.local`, password: "lilla123", returnSecureToken: true }),
  });
  const j = await r.json();
  if (!j.idToken) throw new Error(`inloggning ${namn}: ${JSON.stringify(j)}`);
  return { token: j.idToken, uid: j.localId };
}

// Firestore REST-värden ↔ JS.
const tillVarde = (v) => v === null ? { nullValue: null }
  : typeof v === "string" ? { stringValue: v }
  : typeof v === "boolean" ? { booleanValue: v }
  : typeof v === "number" ? (Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v })
  : Array.isArray(v) ? { arrayValue: { values: v.map(tillVarde) } }
  : { mapValue: { fields: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, tillVarde(x)])) } };
const franVarde = (v) => "nullValue" in v ? null : "stringValue" in v ? v.stringValue : "booleanValue" in v ? v.booleanValue
  : "integerValue" in v ? Number(v.integerValue) : "doubleValue" in v ? v.doubleValue : "timestampValue" in v ? v.timestampValue
  : "arrayValue" in v ? (v.arrayValue.values || []).map(franVarde)
  : "mapValue" in v ? Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k, x]) => [k, franVarde(x)])) : v;
const dok = (j) => Object.fromEntries(Object.entries(j.fields || {}).map(([k, v]) => [k, franVarde(v)]));

async function hamta(path, token) {
  const r = await fetch(`${BAS}/${path}`, { headers: { authorization: `Bearer ${token}` } });
  const j = await r.json();
  return { status: r.status, data: r.ok ? dok(j) : j.error?.message };
}

const [cmd, a, b, c] = process.argv.slice(2);
if (cmd === "svara") {
  const { token, uid } = await loggaIn(a);
  const fs = (await hamta(`fragestunder/${b}`, "owner")).data;
  const r = await fetch(`${BAS.replace(/\/documents$/, "/documents:commit")}`, {
    method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
    body: JSON.stringify({ writes: [{
      update: { name: `projects/${PROJ}/databases/(default)/documents/fragestunder/${b}/svar/${uid}`,
        fields: { classId: tillVarde(fs.classId), svar: tillVarde(JSON.parse(c)) } },
      updateTransforms: [{ fieldPath: "uppdaterad", setToServerValue: "REQUEST_TIME" }],
    }] }),
  });
  const j = await r.json();
  console.log(r.ok ? `✓ ${a} (${uid}) svarade på ${b}` : `✗ ${a} nekad (${r.status}): ${j.error?.message?.split("\n")[0]}`);
  process.exitCode = r.ok ? 0 : 2;
} else if (cmd === "las") {
  const { token, uid } = await loggaIn(a);
  const r = await hamta(b.replace("{uid}", uid), token);
  console.log(`${a} läser ${b}: ${r.status}`, r.status === 200 ? JSON.stringify(r.data) : String(r.data).split("\n")[0]);
} else if (cmd === "owner") {
  console.log(JSON.stringify((await hamta(a, "owner")).data, null, 1));
} else if (cmd === "lista") {
  const r = await fetch(`${BAS}/fragestunder/${a}/svar`, { headers: { authorization: "Bearer owner" } });
  for (const d of (await r.json()).documents || []) console.log(d.name.split("/").pop(), JSON.stringify(dok(d).svar));
} else if (cmd === "fokus") {
  const av = b === "av";
  const lock = av ? null : { mal: { typ: "lasresan" }, till: Date.now() + 3600e3, doljOvrigt: true };
  const r = await fetch(`${BAS}/classes/${a}?updateMask.fieldPaths=lock`, {
    method: "PATCH", headers: { "content-type": "application/json", authorization: "Bearer owner" },
    body: JSON.stringify({ fields: av ? {} : { lock: tillVarde(lock) } }),
  });
  console.log(r.ok ? `✓ fokuslås ${av ? "av" : "på (Läsresan, dölj övrigt, 1 h)"} i ${a}` : `✗ ${r.status} ${await r.text()}`);
} else {
  console.error("okänt kommando – se huvudet"); process.exit(1);
}
