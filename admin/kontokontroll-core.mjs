// ============================================================================
// Kärnan i kontokontrollen (admin/kontokontroll-core.mjs)
// ----------------------------------------------------------------------------
// Jämför kontona i Authentication med dokumenten i students, teacherAccounts och
// classes. LÄSER bara: inget anrop här skriver, och bara fälten som behövs hämtas
// (select). deps = { auth, db } injiceras, som i importera-elever-core.mjs.
// CLI:t är admin/kontokontroll.mjs.
// ============================================================================

/** Alla konton i Authentication (1000 per sida). */
async function allaKonton(auth) {
  const ut = [];
  let sida;
  do {
    const r = await auth.listUsers(1000, sida);
    ut.push(...r.users);
    sida = r.pageToken;
  } while (sida);
  return ut;
}

/** Hämta underlaget. Tre samlingsläsningar + kontolistan. */
export async function hamta({ auth, db }) {
  const lista = (samling, ...falt) =>
    db.collection(samling).select(...falt).get().then((s) => s.docs.map((d) => ({ id: d.id, ...d.data() })));
  const [konton, elever, larare, klasser] = await Promise.all([
    allaKonton(auth),
    lista("students", "username"),
    lista("teacherAccounts", "role", "active"),
    lista("classes", "name", "studentIds"),
  ]);
  return { konton, elever, larare, klasser };
}

const tid = (t) => (t ? new Date(t).toISOString().slice(0, 16).replace("T", " ") : "aldrig");

/** Ren sammanställning av underlaget. */
export function sammanstall({ konton, elever, larare, klasser }) {
  const elevIds = new Set(elever.map((e) => e.id));
  const lararIds = new Set(larare.map((l) => l.id));
  const kontoIds = new Set(konton.map((k) => k.uid));
  const klassnamnFor = new Map(); // uid → klasserna där uid:t står
  for (const k of klasser) {
    for (const uid of Array.isArray(k.studentIds) ? k.studentIds : []) {
      klassnamnFor.set(uid, [...(klassnamnFor.get(uid) || []), k.name || k.id]);
    }
  }
  const utanDokument = konton
    .filter((k) => !elevIds.has(k.uid) && !lararIds.has(k.uid))
    .map((k) => ({
      uid: k.uid,
      epost: k.email || "(ingen e-post)",
      skapad: tid(k.metadata?.creationTime),
      senast: tid(k.metadata?.lastSignInTime),
      avstangt: k.disabled === true,
      lararclaim: k.customClaims?.teacher === true,
      klasser: klassnamnFor.get(k.uid) || [],
    }))
    .sort((a, b) => a.skapad.localeCompare(b.skapad) || a.epost.localeCompare(b.epost));
  return {
    antal: { konton: konton.length, elever: elever.length, larare: larare.length, klasser: klasser.length },
    utanDokument,
    // Står i en klass men saknar elevdokument: måste vara 0 innan reglerna läggs ut.
    klassUtanDokument: [...klassnamnFor].filter(([uid]) => !elevIds.has(uid))
      .map(([uid, namn]) => ({ uid, klasser: namn, harInloggning: kontoIds.has(uid) })),
    // Elevdokument utan username (äldre eller tomma): styr om username kan krävas.
    dokumentUtanUsername: elever.filter((e) => typeof e.username !== "string" || !e.username)
      .map((e) => ({ uid: e.id, klasser: klassnamnFor.get(e.id) || [], harInloggning: kontoIds.has(e.id) })),
    dokumentUtanInloggning: elever.filter((e) => !kontoIds.has(e.id)).map((e) => ({ uid: e.id, username: e.username || "" })),
  };
}

/** Rapporten som text (en rad per konto). */
export function rapport(r) {
  const klass = (k) => (k.length ? `  klass: ${k.join(", ")}` : "");
  const del = (rubrik, rader) => ["", `${rubrik}: ${rader.length}`, ...rader.map((x) => `  ${x}`)];
  return [
    `Konton i Authentication: ${r.antal.konton}`,
    `Dokument: ${r.antal.elever} i students, ${r.antal.larare} i teacherAccounts, ${r.antal.klasser} klasser`,
    ...del("Konton utan dokument i students och teacherAccounts", r.utanDokument.map((k) =>
      `${k.epost}  uid ${k.uid}  skapad ${k.skapad}  senast inloggad ${k.senast}` +
      `${k.lararclaim ? "  LÄRARBEHÖRIGHET" : ""}${k.avstangt ? "  avstängt" : ""}${klass(k.klasser)}`)),
    ...del("Elever i en klass utan dokument i students", r.klassUtanDokument.map((k) =>
      `uid ${k.uid}${klass(k.klasser)}${k.harInloggning ? "" : "  ingen inloggning"}`)),
    ...del("Dokument i students utan username", r.dokumentUtanUsername.map((k) =>
      `uid ${k.uid}${klass(k.klasser)}${k.harInloggning ? "" : "  ingen inloggning"}`)),
    ...del("Dokument i students utan inloggning", r.dokumentUtanInloggning.map((k) => `${k.username || "(utan username)"}  uid ${k.uid}`)),
    "",
    "Tiderna är i UTC. Ingenting har ändrats.",
  ].join("\n");
}
