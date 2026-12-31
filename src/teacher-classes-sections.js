// ============================================================================
// Pluggporten – lärarsidan: klassdetaljens sektions-registry
// (teacher-classes-sections.js)
// ----------------------------------------------------------------------------
// Issue #440 (epic #438, Del 6): detaljytans flikar byggs ur CLASS_SECTIONS.
// En rad = { key, label, icon, svg?, what, render(ctx, cls, host, store) } (svg(size) =
// egen flikikon i stället för icon(), #781). En ny klass-modul krokas i med EN
// rad + en plats i KLASS_SIDOR (teacher-mina-val.js) och teacher-struktur.js.
//
// Raderna är TUNNA adaptrar runt de befintliga renderarna, som anropas
// OFÖRÄNDRADE (samma data-anrop, samma sparning). `what` används i laddnings-
// och felraden ("Laddar byar…", "Kunde inte ladda byar: …", K-16).
// Byar/Moduler/Fokusläge/Läsresan/Klasscentret laddas med import() (#271).
// Lead-beslut D-1: 6 sektioner – Moduler + Byar staplade i "Synlighet",
// Läsresan stannar som underflik i Statistik (X-07).
//
// "Inloggning" är elevtabellen utan adminval (det årskurskonton får, #805).
// Vilken sida under Klassen som visar vilka sektioner, och för vilken roll, står i
// KLASS_SIDOR (teacher-mina-val.js). Schack är statistikens underflik (STATS_TABS).
// ============================================================================

import { el, esc, errText, isAdmin } from "./teacher-shared.js";
import { renderClassStats } from "./teacher-class.js";

/** Laddningsrad → render; vid fel en snäll felrad i samma värd (K-16). */
export async function withLoading(host, what, render) {
  host.replaceChildren(el(`<div class="spinner">Laddar ${esc(what)}…</div>`));
  try {
    await render();
  } catch (err) {
    host.replaceChildren(el(`<p class="err-inline">Kunde inte ladda ${esc(what)}: ${esc(errText(err))}</p>`));
  }
}

// #805 (§3.4): båda elevsektionerna är den kompakta elevtabellen (lat, #271).
// Inloggning = lösenord + inloggningskort (alla); Elever = samma tabell med
// adminvalen (konton, mynt). isAdmin() är ett extra lås – reglerna spärrar ändå.
// `mer` = sidans egna val (larare-klassen/elever.js), och tabellen lämnas tillbaka till den.
const elevSection = (admin) => async (ctx, cls, host, store, mer = {}) =>
  (await import("./teacher-elever-tabell.js")).renderElevTabell(ctx, {
    cls,
    state: store.state,
    host,
    ...mer,
    admin: admin && isAdmin(),
    onChange: () => store.notify(),
    creds: {
      initial: store.creds.get(cls.id) || null,
      save: (created) => store.creds.set(cls.id, created),
      clear: () => store.creds.delete(cls.id),
    },
  });

export const CLASS_SECTIONS = [
  {
    // #679: elevernas lösenord + inloggningskort (§2.1 Elevlösenord).
    key: "inloggning",
    label: "Inloggning",
    icon: "key",
    what: "elever",
    render: elevSection(false),
  },
  {
    key: "elever",
    label: "Elever",
    icon: "grad",
    what: "elever",
    // E-01–E-17, A-, C-: elevtabellen med adminvalen (#805). Elevantalet i
    // klasshuvudet hålls i synk via onChange → notify (E-17); nyss skapade
    // lösenord ligger kvar i storen tills läraren stänger panelen (X-08).
    render: elevSection(true),
  },
  {
    // #867 (Matchdagen §1.2): Matchdagen på/av för klassen och valda elever, ovanför
    // elevlistan (#995). Inställningarna per elev ligger i elevens detaljer.
    key: "anpassningar",
    label: "Anpassningar per elev",
    icon: "sliders",
    what: "anpassningar",
    render: async (ctx, cls, host, store, mer) =>
      (await import("./matchdagen/larare/md-anpassningar.js")).renderAnpassningar(ctx, cls, host, store, mer),
  },
  // Vad eleverna ser (larare-klassen/ser.js): klassens områden, lägena i ett område, och delarna i
  // elevernas meny med byarna (klassbyar = bara admin, §2.2).
  { key: "omraden", label: "Områden", icon: "pin", what: "områden" },
  { key: "lagen", label: "Lägen per område", icon: "sliders", what: "övningslägen" },
  { key: "synlighet", label: "Spel och delar", icon: "eye", what: "spel och delar" },
  {
    key: "fokus",
    label: "Fokusläge",
    icon: "lock",
    what: "fokusläge",
    // F-01–F-09 (#436). Statusens setInterval stannar själv när rutan lämnar DOM:en.
    // onChange → notify: masterns 🔒 följer direkt (#449 F1); samma klass/sektion
    // ritar bara om huvudet, Fokus-rutan står kvar.
    // #901: sektionen Veckoschema längst ned, under låset (kryssrutan alltid synlig);
    // onChange → notify håller klassväljarens 📅 i synk.
    render: async (ctx, cls, host, store) => {
      const library = await store.loadLibrary();
      const lockEl = el(`<div class="cls-block"></div>`);
      const schemaEl = el(`<div class="cls-block"></div>`);
      host.replaceChildren(lockEl, schemaEl);
      await Promise.all([
        withLoading(lockEl, "fokusläge", async () =>
          (await import("./teacher-class-lock.js")).renderClassLock(ctx, cls, lockEl, library, {
            onChange: () => store.notify(),
          })
        ),
        withLoading(schemaEl, "veckoschemat", async () =>
          (await import("./teacher-class-schema.js")).renderClassSchema(ctx, cls, schemaEl, library, {
            onChange: () => store.notify(),
          })
        ),
      ]);
    },
  },
  {
    key: "klasscenter",
    label: "Klasscentret",
    icon: "school",
    what: "Klasscentret",
    // #491: vem får inreda, insamlingen (med donatorer) och rummets historik.
    render: async (ctx, cls, host, store) =>
      (await import("./teacher-class-klasscenter.js")).renderClassKlasscenter(ctx, cls, host, store.state.students),
  },
  {
    key: "statistik",
    label: "Statistik",
    icon: "chart",
    what: "statistik",
    // Biblioteket bär redan områdena per ämne (ingen ny läsning). Progress läses
    // bara för VALD klass (kvot-regeln #114/X-11). opts: renderClassStats (Hur går det?).
    render: async (ctx, cls, host, store, opts) => {
      const library = await store.loadLibrary();
      const subjects = library.map(({ areas, ...s }) => s);
      const loadAreas = (subjectId) =>
        Promise.resolve(library.find((s) => s.id === subjectId)?.areas || []);
      const students = store.state.students;
      const classStudents = (Array.isArray(cls.studentIds) ? cls.studentIds : [])
        .map((id) => students.find((s) => s.id === id))
        .filter(Boolean);
      const studentById = new Map(students.map((s) => [s.id, s]));
      return renderClassStats(ctx, host, {
        students: classStudents, subjects, studentById, loadAreas, classId: cls.id, cls, ...opts,
      });
    },
  },
];
