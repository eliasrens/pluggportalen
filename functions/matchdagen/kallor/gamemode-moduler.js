// ============================================================================
// Pluggporten – elevens modulregister + routerns grind (gamemode-moduler.js)
// ----------------------------------------------------------------------------
// Utbruten ur gamemode-visibility.js (#949, radtaket 400): MODULREGISTRET
// (STUDENT_MODULES och dess filter), modulgrinden per klass/elev och sparrMal.
// gamemode-visibility.js re-exporterar allt härifrån, så importera därifrån som
// förut. Här bor också normalizeHiddenModes, som både lägessynligheten och
// registret använder – modulen importerar inget och är browser-fri (Node-testbar,
// kopieras till functions/matchdagen/kallor/ av npm run sync:matchdagen).
// ============================================================================

/**
 * Rensa en lista med dolda mode-id: behåll bara icke-tomma strängar, trimmade,
 * utan dubbletter, i ordningen de kom in. Ogiltig indata ger en tom lista.
 * Okända id filtreras INTE bort här (validate.js känner inte spelkatalogen) –
 * de matchar helt enkelt inget läge och är därför ofarliga.
 * @param {*} v
 * @returns {string[]}
 */
export function normalizeHiddenModes(v) {
  const seen = new Set();
  const out = [];
  for (const m of Array.isArray(v) ? v : []) {
    const s = String(m == null ? "" : m).trim();
    if (s && !seen.has(s)) {
      seen.add(s);
      out.push(s);
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// MODULREGISTRET (#412/#605/#734): elevens TOP-NIVÅ-moduler med egen route.
//
//   Ny modul = en rad här, så följer fokusläget, modul-av/på och menyn med.
//   (Ett nytt LÅSMÅL kräver dessutom typen i firestore.rules validLockShape –
//   testet test/class-lock.test.js fångar en glömd typ. Se docs/FOKUSLAGE.md.)
//
// Ordning = lärar-UI:ts ordning och, inom varje menygrupp, sidomenyns ordning.
// Fält:
//   id, label, ikon   – modul-id (= låstypen i fokusläget), namn och menyikon
//   routes            – elev-routerna modulen äger (första = modulens startsida);
//                       en dold modul nås inte ens via direktlänk
//   grupp             – sidomenyns grupp (ui.js NAV_GRUPPER: "mitt" | "ova")
//   toggle:false      – INTE av/på-bar för läraren (styrs av annat, t.ex. en period)
//   optIn             – av tills läraren aktiverar den (classes/{id}.enabledModules)
//   villkor           – menylänken syns bara när ui.js NAV_VILLKOR[villkor] svarar sant
//   learning          – inlärningsmodul: fokuslåset spärrar den när den inte är målet
//   lockable          – kan väljas som mål i fokusläget (låstypen = id)
//   lockAreas         – låsmålet är ETT område i modulen (Plugga → typen "omrade")
//   lockGrupp         – rubrik i lärarens målväljare (standard "Moduler")
//   lockId            – låsmålet är ETT tillfälle i modulen: mal.id krävs och
//                       eleven skickas till `lockRoute?<lockId>=<mal.id>` (Prov:
//                       provtillfället, #740). Sätts av modulens eget flöde
//                       ("Kör i klass"), inte i lärarens målväljare
//   ovning            – övningsmodul (#788): öppen för en elev som lämnat in provet
//                       när läraren valt "Bara övning" (docs/FOKUSLAGE.md)
//   perElev           – kan OCKSÅ slås på för enskilda elever (classes/{id}.elevModuler,
//                       #867), utöver hela klassen (enabledModules, #876). Kräver optIn.
//                       Se docs/MATCHDAGEN.md
//   amnesTips         – veckoschemat (#900, docs/VECKOSCHEMA.md): vilket ämne modulen hör
//                       till gissas ur ämnenas namn med de här orden (classes/{id}.schema.
//                       koppling). null = hör aldrig till något ämne (spärrad under en
//                       lektion). Saknas fältet styr schemat inte modulen (Plugga har sina
//                       områdens ämnen, Prov sitt eget lås, Matchdagen sina frågekällor)
//
// Hem (huset) är elevens startsida och går inte att dölja – den står inte här.
// Live (#460) är ingen inlärningsmodul: syns som Live-rutan när klassen bjudits in.
// ---------------------------------------------------------------------------

/** Sidomenyns schackikon (#776): en bonde i pjäsernas stil (schack-pjaser.js), i textstorlek. */
export const SCHACK_IKON =
  '<svg viewBox="12 10 76 84" width="1.15em" height="1.15em" aria-hidden="true" fill="#FFF3DC" stroke="#3B3350" ' +
  'stroke-width="5" stroke-linejoin="round" stroke-linecap="round"><path d="M39 52 C39 63 31 69 29 77 L71 77 C69 69 61 63 61 52 Z"/>' +
  '<rect x="35" y="45" width="30" height="8" rx="4"/><circle cx="50" cy="31" r="14"/><rect x="22" y="76" width="56" height="12" rx="6"/></svg>';

/** Sidomenyns Matchdagen-ikon (#867): en fotboll, samma som skissens logga (ingen emoji). */
export const MATCHDAGEN_IKON =
  '<svg viewBox="0 0 30 30" width="1.15em" height="1.15em" aria-hidden="true"><circle cx="15" cy="15" r="13" fill="#fff" ' +
  'stroke="#0a1220" stroke-width="2"/><path d="M15 8l5 3.6-1.9 5.9h-6.2L10 11.6zM15 8V3M20 11.6l4.6-1.6M18.1 17.5l2.9 4M11.9 ' +
  '17.5l-2.9 4M10 11.6L5.4 10" fill="#0a1220" stroke="#0a1220" stroke-width="1.6" stroke-linejoin="round"/></svg>';

export const STUDENT_MODULES = [
  // Prov (#740, docs/PROV.md): överst i "Öva" – länken syns bara när ett prov är
  // öppet för klassen eller ett rättat prov lämnats tillbaka (NAV_VILLKOR.prov).
  // Låses bara via "Kör i klass" (mal.id = provtillfället, lockHomeHash → provet).
  { id: "prov", label: "Prov", ikon: "📝", grupp: "ova", learning: true, lockable: true, lockId: "t",
    lockRoute: "/elev/prov/skriv", toggle: false, villkor: "prov", routes: ["/elev/prov", "/elev/prov/skriv", "/elev/prov/resultat"] },
  { id: "plugga", label: "Plugga", ikon: "📚", grupp: "ova", learning: true, lockable: true, lockAreas: true, ovning: true,
    routes: ["/elev/plugga", "/elev/omrade", "/elev/spela", "/elev/aventyr"] },
  // Läsresan (#398): egen huvudmodul, fristående från Plugga.
  { id: "lasresan", label: "Läsresan", ikon: "📖", grupp: "ova", learning: true, lockable: true,
    lockGrupp: "Läsning", ovning: true, amnesTips: ["svenska", "sv"], routes: ["/elev/lasresan"] },
  { id: "shop", label: "Shoppen", ikon: "🛒", grupp: "mitt", routes: ["/elev/shop"] },
  // Mattematchen (#458): bara under en aktiv period för elevens klass – inte av/på-bar.
  { id: "mattematchen", label: "Mattematchen", ikon: "🧮", grupp: "ova", learning: true, lockable: true,
    toggle: false, villkor: "mattematchen", amnesTips: ["matte", "matematik", "ma"], routes: ["/elev/mattematchen"] },
  // Hitta rätt! (#605) och Ekvationsresan (#618, E1.11): OPT-IN – av tills läraren
  // aktiverar dem för klassen. Läraren kan alltså inte "dölja" dem utan bara slå på/av.
  { id: "hittaratt", label: "Hitta rätt!", ikon: "🗺️", grupp: "ova", learning: true, lockable: true,
    optIn: true, ovning: true, amnesTips: ["so", "geografi"], routes: ["/elev/hitta-ratt"] },
  { id: "ekvationsresan", label: "Ekvationsresan", ikon: "⚖️", grupp: "ova", learning: true, lockable: true,
    optIn: true, ovning: true, amnesTips: ["matte", "matematik", "ma"], routes: ["/elev/ekvationsresan"] },
  // Bråkresan (#705/#713/#735): synlig som standard, döljbar per klass (hiddenModules).
  { id: "brakresan", label: "Bråkresan", ikon: "🐉", grupp: "ova", learning: true, lockable: true,
    ovning: true, amnesTips: ["matte", "matematik", "ma"], routes: ["/elev/brakresan"] },
  // Schack (#776, docs/SCHACK.md): OPT-IN per klass. Pluggmynt (#798): första vinsten mot
  // varje datornivå, lektionerna och pusslen – inte partier mot kompisar.
  // Fokusläget stänger det som alla andra moduler (learning), men det går inte att
  // låsa klassen TILL schack (lockable: false). Ikonen är en egen SVG-bonde –
  // inga unicode-schacktecken (de ser olika ut på olika datorer).
  { id: "schack", label: "Schack", ikon: SCHACK_IKON, grupp: "ova", learning: true, lockable: false,
    optIn: true, amnesTips: null, routes: ["/elev/schack"] },
  // Matchdagen (#866/#867/#876, docs/MATCHDAGEN.md): OPT-IN för hela klassen (Vad eleverna ser)
  // eller per elev (elevModuler, Elever → Anpassningar per elev). Fokusläget stänger den
  // (learning); inget låsmål.
  { id: "matchdagen", label: "Matchdagen", ikon: MATCHDAGEN_IKON, grupp: "ova", learning: true, lockable: false,
    optIn: true, perElev: true, routes: ["/elev/matchdagen"] },
];

/** Moduler med modulgrind (dolda → routern och menyn spärrar): klassvisa + per elev. */
const GRINDADE_MODULES = STUDENT_MODULES.filter((m) => m.toggle !== false);

/** Moduler läraren kan slå av/på per klass (#412, ordning = lärar-UI:ts ordning; #876: även perElev). */
export const TOGGLABLE_MODULES = GRINDADE_MODULES;

/** Moduler som slås på per elev (#867, classes/{id}.elevModuler). */
export const PER_ELEV_MODULES = GRINDADE_MODULES.filter((m) => m.perElev);

/** Modulen (ur hela registret) som äger elev-routen `path`, annars null. */
export function studentModuleForRoute(path) {
  return STUDENT_MODULES.find((m) => m.routes.includes(path)) || null;
}

/** Normalisera hiddenModules: bara kända modul-id, samma regler som lägen. */
export function normalizeHiddenModules(v) {
  const kanda = new Set(TOGGLABLE_MODULES.map((m) => m.id));
  return normalizeHiddenModes(v).filter((id) => kanda.has(id));
}

/** Normalisera enabledModules (#605): bara kända OPT-IN-modul-id. */
export function normalizeEnabledModules(v) {
  const optIn = new Set(TOGGLABLE_MODULES.filter((m) => m.optIn).map((m) => m.id));
  return normalizeHiddenModes(v).filter((id) => optIn.has(id));
}

/** Modul-id som äger elev-routen `path` (utan query), annars null. */
export function moduleForRoute(path) {
  return GRINDADE_MODULES.find((m) => m.routes.includes(path))?.id || null;
}

/** Högst så många elever per klass i elevModuler (#867, speglas i firestore.rules). */
export const ELEV_MODULER_MAX = 100;

/**
 * Normalisera classes/{id}.elevModuler (#867): { [uid]: [modul-id] } med bara kända
 * per-elev-moduler, utan tomma listor, högst ELEV_MODULER_MAX elever – och, om
 * `studentIds` ges, bara klassens elever (skrivsidan rensar bort gamla elever).
 * @param {*} map
 * @param {string[]} [studentIds]
 * @returns {Record<string, string[]>}
 */
export function normalizeElevModuler(map, studentIds) {
  const out = {};
  if (!map || typeof map !== "object" || Array.isArray(map)) return out;
  const kanda = new Set(PER_ELEV_MODULES.map((m) => m.id));
  const iKlassen = Array.isArray(studentIds) ? new Set(studentIds) : null;
  for (const [uid, lista] of Object.entries(map)) {
    if (Object.keys(out).length >= ELEV_MODULER_MAX) break;
    if (!uid || (iKlassen && !iKlassen.has(uid))) continue;
    const ids = normalizeHiddenModes(lista).filter((id) => kanda.has(id));
    if (ids.length) out[uid] = ids;
  }
  return out;
}

/**
 * Modulerna som är dolda för eleven: union över ALLA elevens klasser (en elev i
 * flera klasser får den striktaste vyn – samma regel som visibleVillageClasses).
 * @param {Array<{studentIds?:string[], hiddenModules?:string[]}>} classes
 * @param {string|null} meId
 * @returns {string[]}
 */
export function hiddenModulesForStudent(classes, meId) {
  if (!meId || !Array.isArray(classes)) return [];
  const egna = classes.filter((c) => Array.isArray(c.studentIds) && c.studentIds.includes(meId));
  return [...new Set(egna.flatMap((c) => normalizeHiddenModules(c.hiddenModules)))];
}

/**
 * Allt som är dolt för eleven (#605): hiddenModules (#412) PLUS de opt-in-
 * moduler som INGEN av elevens klasser har aktiverat (enabledModules) – eller,
 * för per-elev-moduler (#867), som ingen klass har slagit på för just eleven
 * (elevModuler[meId]). Aktiverad i någon klass → syns, så länge ingen klass döljer den.
 * Elev utan klass ser alltså inga opt-in-moduler.
 * @param {Array<{studentIds?:string[], hiddenModules?:string[], enabledModules?:string[]}>} classes
 * @param {string|null} meId
 * @returns {string[]}
 */
export function modulesHiddenForStudent(classes, meId) {
  const dolda = new Set(hiddenModulesForStudent(classes, meId));
  const egna = !meId || !Array.isArray(classes) ? []
    : classes.filter((c) => Array.isArray(c.studentIds) && c.studentIds.includes(meId));
  const pa = new Set(egna.flatMap((c) => [...normalizeEnabledModules(c.enabledModules),
    ...(normalizeElevModuler(c.elevModuler)[meId] || [])]));
  for (const m of GRINDADE_MODULES) if (m.optIn && !pa.has(m.id)) dolda.add(m.id);
  return [...dolda];
}

/** Opt-in-modulernas id (även per elev) – dolda när klasslistan inte gick att läsa. */
export const OPT_IN_MODULES = GRINDADE_MODULES.filter((m) => m.optIn).map((m) => m.id);

/**
 * Elev-routes som ALDRIG grindas (#932): Fråga klassen (#/elev/fraga) nås även
 * under fokusläget och veckoschemat – att läraren öppnar en frågestund är redan
 * valet. Ingen modul i registret (inte av/på-bar, inte opt-in i enabledModules);
 * menylänken styrs av NAV_VILLKOR.fraga i ui.js.
 */
export const ALLTID_OPPNA = Object.freeze(["/elev/fraga"]);

/**
 * Elev-grinden (app.js-routern): vart ska eleven skickas i stället för `path`?
 * null = får öppnas.
 *  - ALLTID_OPPNA (#932) släpps alltid igenom.
 *  - Fokusläget (#436, lärarens klass-lås) styr när det är aktivt: målet nås
 *    alltid (även om modulen är dold), resten bara om låset OCH modul-valet
 *    tillåter – annars till låsets mål (som alltid är öppet → ingen loop).
 *  - Veckoschemat (#902) under en lektion: det som inte hör till lektionens ämne
 *    → Plugga-listan (grindens home); dolda moduler → hem som vanligt.
 *  - Annars modul-grinden (#412): dold modul (classes/{id}.hiddenModules) → hem.
 *  - Läxor (#939) är ingen modul och spärras bara av ett provlås.
 * @param {string} path  @param {URLSearchParams} query
 * @param {object|null} las grinden (gateFor/gateForSchema)  @param {string[]} dolda
 */
export function sparrMal(path, query, las, dolda) {
  if (ALLTID_OPPNA.includes(path)) return null;
  // Läxor (#939) nås alltid – även under fokusläge och veckoschema – utom när
  // klassen är låst till ett prov (test/laxor-grind.test.js).
  if (path === "/elev/laxor" && las?.lock?.mal?.typ !== "prov") return null;
  const modul = moduleForRoute(path);
  const modulOk = !modul || !dolda.includes(modul);
  // Veckoschemat (#902): dold modul → hem som vanligt (schemat visar aldrig något dolt);
  // annars spärrat under lektionen → Plugga-listan.
  if (las?.schema) return !modulOk ? "#/elev/hus" : las.allows(path, query) ? null : las.home;
  if (las) {
    return las.allows(path, query) && (las.isTarget(path, query) || modulOk) ? null : las.home;
  }
  return modulOk ? null : "#/elev/hus";
}
