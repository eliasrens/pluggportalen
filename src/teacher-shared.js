// ============================================================================
// Pluggporten – lärarsidan: delat (teacher-shared.js)
// ----------------------------------------------------------------------------
// Delade byggstenar för lärarsidans undersidor:
//   * Lärarinloggning via Firebase Auth (claim teacher:true, src/auth.js).
//   * Små DOM-/text-hjälpare (el, esc, copyText, wireHashLinks).
//   * Flik-registryn (TEACHER_TABS), kopplingen till vänstermenyn (teacherNav, #994)
//     och kartan över gamla adresser (TEACHER_REDIRECTS).
//   * Diskret sidtitel (teacherHead) och vänliga tomtillstånd (emptyState).
//   * renderGate: lärarspärren, laddas lat ur teacher-gate.js.
//
// Sidorna anropas från app.js router med ctx = { app, go, renderTopbar }.
// ============================================================================

import { isAdmin, isTeacher } from "./auth.js";

// --- Lärarläge --------------------------------------------------------------
// isTeacher()/isAdmin() läser claims ur Auth-användaren – re-exporteras här
// eftersom lärarsidans moduler importerar dem härifrån.
export { isAdmin, isTeacher };

// --- Små hjälpare -----------------------------------------------------------

export function el(html) {
  const t = document.createElement("template");
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}

/** Enkel HTML-escape för att lägga in text säkert i markup. */
export function esc(s) {
  return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/**
 * Icke-blockerande anmärkningar från validateArea/mergeAreaContent (t.ex. okänd
 * frågekategori, #445/#467) som en gul ruta. Tom lista → "". Spara går ändå.
 */
export function warningsHtml(warnings) {
  if (!Array.isArray(warnings) || warnings.length === 0) return "";
  return `<div class="msg warn" role="status">
    <div style="margin-bottom:6px">Bra att veta (du kan ändå spara):</div>
    <ul class="error-list">${warnings.map((w) => `<li>${esc(w)}</li>`).join("")}</ul>
  </div>`;
}

/**
 * Koppla interna navigeringslänkar/-knappar (`data-hash`) i ett element till
 * routern. Delas av alla lärarvyer så länkar mellan vyer beter sig likadant.
 */
export function wireHashLinks(ctx, root) {
  root.querySelectorAll("[data-hash]").forEach((a) =>
    a.addEventListener("click", (e) => {
      e.preventDefault();
      ctx.go(a.dataset.hash);
    })
  );
}

// --- Linje-ikoner (lärar-chrome) --------------------------------------------
// Tunna inline-SVG-stroke-ikoner (currentColor, ~1.7px) som ersätter emojis i
// lärarsidans chrome (nav, knappar, sektionsrubriker) – issue #363. Ärver färg
// från texten, så samma ikon fungerar i både mörkt och ljust läge. Rita med
// icon("namn", storlek). Håll setet litet och delat så designspråket är enhetligt.
const ICONS = {
  users:
    '<path d="M16 19v-1.4a3.4 3.4 0 0 0-3.4-3.4H7.4A3.4 3.4 0 0 0 4 17.6V19"/><circle cx="10" cy="8" r="3.1"/><path d="M16.8 6.8a3.3 3.3 0 0 1 0 6.4"/><path d="M20 19v-1.3a3.3 3.3 0 0 0-2.4-3.2"/>',
  book:
    '<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v15.5H6a2 2 0 0 0-2 2z"/><path d="M20 5.5A1.5 1.5 0 0 0 18.5 4H13v15.5h5a2 2 0 0 1 2 2z"/>',
  lock: '<rect x="5" y="10.5" width="14" height="9.5" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/><circle cx="12" cy="15" r="1.1"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="M10.8 12.2 20 3M16 7l3 3M14 9l2 2"/>',
  pencil: '<path d="M4 16.4V20h3.6L18.2 9.4l-3.6-3.6L4 16.4z"/><path d="M12.8 7.2l3.6 3.6"/>',
  grad:
    '<path d="M12 4 2.5 9 12 14l9.5-5L12 4z"/><path d="M6 11.2v4c0 1 2.7 2.3 6 2.3s6-1.3 6-2.3v-4"/><path d="M21.5 9v4.5"/>',
  pin: '<path d="M12 21s6-5.2 6-10a6 6 0 1 0-12 0c0 4.8 6 10 6 10z"/><circle cx="12" cy="11" r="2.3"/>',
  sliders: '<path d="M4 8h8M16 8h4M4 16h4M12 16h8"/><circle cx="14" cy="8" r="2.2"/><circle cx="10" cy="16" r="2.2"/>',
  chart: '<path d="M4 4v16h16"/><path d="M8 16v-4"/><path d="M12 16V8"/><path d="M16 16v-6"/>',
  trash:
    '<path d="M4 7h16"/><path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7"/><path d="M6.2 7l.8 12.6A1.5 1.5 0 0 0 8.5 21h7a1.5 1.5 0 0 0 1.5-1.4L17.8 7"/><path d="M10 11v6M14 11v6"/>',
  school:
    '<path d="M3 21h18"/><path d="M5 21V9.5L12 5l7 4.5V21"/><path d="M9.5 21v-4.5h5V21"/>',
  inbox: '<path d="M4 13l2.1-7A2 2 0 0 1 8 4.5h8a2 2 0 0 1 1.9 1.5L20 13v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><path d="M4 13h5l1.1 2h3.8l1.1-2h5"/>',
  logout: '<path d="M14 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h8"/><path d="M18 15l3-3-3-3"/><path d="M21 12H9"/>',
  eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.6"/>',
  save: '<path d="M5 4h11l3 3v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z"/><path d="M8 4v5h7V4"/><path d="M8 14h8v6H8z"/>',
  copy:
    '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  printer:
    '<path d="M6 9V4h12v5"/><rect x="4" y="9" width="16" height="7" rx="2"/><path d="M7 16h10v4H7z"/><circle cx="17" cy="12" r="0.8"/>',
  link:
    '<path d="M9.5 14.5 14.5 9.5"/><path d="M8 12H6.5a3.5 3.5 0 0 1 0-7H10"/><path d="M16 12h1.5a3.5 3.5 0 0 1 0 7H14"/>',
  shuffle:
    '<path d="M4 7h3l10 10h3"/><path d="M4 17h3L17 7h3"/><path d="M18 4l3 3-3 3"/><path d="M18 14l3 3-3 3"/>',
  minus: '<path d="M5 12h14"/>',
  search: '<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5"/>',
  image: '<rect x="4" y="5" width="16" height="14" rx="1.5"/><path d="M4 16l4.5-4.5L13 16l3-3 4 4"/>',
  clipboard: '<rect x="5" y="4.5" width="14" height="16.5" rx="2"/><path d="M9 3h6v3H9z"/><path d="M8.5 11h7M8.5 15h5"/>',
  trophy:
    '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4.5M16 6h3a3 3 0 0 1-3 4.5"/><path d="M12 13v4"/><path d="M8.5 20h7l-.8-3H9.3z"/>',
  bolt: '<path d="M13 3 5 13.5h6L10 21l8-10.5h-6L13 3z"/>',
  chat: '<path d="M5.5 4.5h13A1.5 1.5 0 0 1 20 6v9a1.5 1.5 0 0 1-1.5 1.5H11L6.5 20v-3.5h-1A1.5 1.5 0 0 1 4 15V6a1.5 1.5 0 0 1 1.5-1.5z"/><path d="M8.5 10.5h.01M12 10.5h.01M15.5 10.5h.01"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  check: '<path d="M5 12.5 10 17.5 19 6.5"/>',
  sparkle:
    '<path d="M12 4l1.6 4.4L18 10l-4.4 1.6L12 16l-1.6-4.4L6 10l4.4-1.6z"/><path d="M18.5 14.5l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"/>',
  brak: '<circle cx="12" cy="12" r="8"/><path d="M12 4v8h8"/>',
  home: '<path d="M4 11.5 12 5l8 6.5"/><path d="M6.5 10v9.5h11V10"/><path d="M10 19.5v-5h4v5"/>',
  upload: '<path d="M12 15V4"/><path d="M8 8l4-4 4 4"/><path d="M5 15v3a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-3"/>',
  calendar: '<rect x="4" y="5.5" width="16" height="15" rx="2"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>',
  bag: '<rect x="5" y="7" width="14" height="14" rx="3"/><path d="M9 7V5.5a3 3 0 0 1 6 0V7"/><path d="M8.5 14h7v3.5h-7z"/><path d="M5 12h14"/>',
};

/**
 * Inline-SVG linje-ikon för lärar-chromet. currentColor + rund stroke.
 * @param {string} name  Nyckel i ICONS.
 * @param {number} size  Kant i px (default 18).
 */
export function icon(name, size = 18) {
  const path = ICONS[name] || "";
  return `<svg class="t-icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${path}</svg>`;
}

export async function copyText(text, btn) {
  const done = () => {
    const old = btn.innerHTML;
    btn.textContent = "✓ Kopierat!";
    btn.classList.add("copied");
    setTimeout(() => ((btn.innerHTML = old), btn.classList.remove("copied")), 1600);
  };
  try {
    await navigator.clipboard.writeText(text);
    done();
  } catch {
    // Fallback för äldre webbläsare / osäker kontext.
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.cssText = "position:fixed;opacity:0";
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
      done();
    } catch {
      alert("Kunde inte kopiera automatiskt – markera texten och kopiera manuellt.");
    }
    ta.remove();
  }
}

// --- Gemensam navigation & sidhuvud ----------------------------------------

/**
 * Lazy route-handler för en lärarflik: laddar sidmodulen med import() och visar
 * ett snällt fel om modulen inte kan hämtas (t.ex. mitt i en Pages-utrullning,
 * #271) i stället för en evig spinner. admin-flikar spärras för årskurskonton
 * med ett vänligt besked (#679) – reglerna (#678) spärrar på riktigt.
 */
function lazyPage(load, fn, admin = false) {
  return async (ctx) => {
    if (admin && isTeacher() && !isAdmin()) return renderAdminOnly(ctx);
    let mod;
    try {
      mod = await load();
    } catch (err) {
      return loadFailed(ctx, err);
    }
    return mod[fn](ctx);
  };
}

function loadFailed(ctx, err) {
  ctx.renderTopbar();
  ctx.app.replaceChildren(el(`<div class="teacher-page teacher-dark"><div class="panel"><div class="msg error">
      Kunde inte ladda lärarsidan – ladda om sidan om en stund. (${esc(err.message)})</div></div></div>`));
}

/** Vänligt besked när servern nekar (#679): aldrig ett tekniskt felmeddelande. */
export const ADMIN_ONLY = "Det här kan bara admin göra.";
export function errText(err) {
  const code = String(err?.code || "").replace(/^(functions|firestore)\//, "");
  if (code === "permission-denied" || /insufficient permissions|permission.denied/i.test(err?.message || ""))
    return ADMIN_ONLY;
  return String(err?.message || err || "Okänt fel");
}

function renderAdminOnly(ctx) {
  ctx.renderTopbar();
  const page = el(`<div class="teacher-page teacher-dark"><div class="panel">
    <div class="msg warn">${ADMIN_ONLY}</div></div></div>`);
  page.prepend(teacherNav(ctx, ""));
  ctx.app.replaceChildren(page);
}

/**
 * Vänstermenyns grupper (epic #985 §2). Varje flik i TEACHER_TABS hör till en grupp; gruppen "profil"
 * (Hjälp och guide) nås via profilmenyn. Hem har ingen rubrik. En grupp utan synliga sidor (Admin för
 * årskurskonton) finns inte alls. Menyn ritas av src/larare-ram/ (lat, #271).
 */
export const TEACHER_GROUPS = [
  { key: "hem", label: "Hem", rubrik: false },
  { key: "klassen", label: "Klassen" },
  { key: "undervisning", label: "Undervisning" },
  { key: "material", label: "Material" },
  { key: "admin", label: "Admin" },
];

/**
 * Lärarskalets flik-registry (#440). EN rad per lärarsida: key/hash/label/title/icon
 * (id, route som app.js registrerar, menytext, sidtitel, linje-ikon), group (ur
 * TEACHER_GROUPS), admin (bara admin, #679) och page (lat import(), #271).
 * under = sidan har ingen egen rad i menyn utan är en flik på sidan med den nyckeln.
 * Var varje sida och del ligger står i teacher-struktur.js.
 */
const tab = (key, hash, group, label, title, icon, load, fn, { admin = false, under = "" } = {}) => ({ key, hash, group, label, title, icon, admin, under, page: lazyPage(load, fn, admin) });
const klassen = (key, label, icon, o) => tab(key, `#/larare/klassen/${key}`, "klassen", label, label, icon, () => import("./teacher-classes.js"), "pageLarareKlassen", o);
const ADMIN = { admin: true };
export const TEACHER_TABS = [
  // Hem (#807): Kom igång, Att göra, Snabbval och klasskorten.
  tab("hem", "#/larare/hem", "hem", "Hem", "Hem", "home", () => import("./teacher-hem.js"), "pageLarareHem"),
  // Klassen (#804, #994): fem sidor om klassen som är vald i menyn, samma vy (teacher-mina-klasser.js).
  klassen("hur", "Hur går det?", "chart"),
  klassen("elever", "Elever", "users"),
  klassen("ser", "Vad eleverna ser", "eye"),
  klassen("schema", "Schema och fokus", "calendar"),
  klassen("klasscentret", "Klasscentret", "school", ADMIN),
  // Läxor (#938): lista per klass/vecka + formuläret (?vy=ny); projektorvyn /larare/laxor/visa i app.js.
  tab("laxor", "#/larare/laxor", "undervisning", "Läxor", "Läxor", "bag", () => import("./laxor/larare/page-larare-laxor.js"), "pageLarareLaxor"),
  // Prov (epic #737): Mina prov (#739, skapa/redigera) + fliken Provtillfällen (#740, öppna/stäng/översikt).
  tab("prov", "#/larare/prov", "undervisning", "Prov", "Mina prov", "clipboard", () => import("./prov/larare/page-larare-prov.js"), "pageLarareProv"),
  tab("provtillfallen", "#/larare/prov/tillfallen", "undervisning", "Provtillfällen", "Provtillfällen", "inbox", () => import("./prov/prov-tillfallen-sida.js"), "pageProvTillfallen", { under: "prov" }),
  // Live (#460): realtidsmatch klass mot klass. ?id=<sid> = projektorvyn. Fråga klassen (#931): rösta/önska/tyck till.
  tab("live", "#/larare/live", "undervisning", "Live", "Live", "bolt", () => import("./live/teacher-live.js"), "pageLarareLive"),
  tab("fraga", "#/larare/fraga", "undervisning", "Fråga klassen", "Fråga klassen", "chat", () => import("./fraga/larare/page-larare-fraga.js"), "pageLarareFraga"),
  // Mattematchen (#459): skapa/styr tävlingsperioder – bara admin (§2.2).
  tab("mattematchen", "#/larare/mattematchen", "undervisning", "Mattematchen", "Mattematchen", "trophy", () => import("./tavling/teacher-mattematchen.js"), "pageLarareMattematchen", ADMIN),
  // Material (#806, #994): Plugga-områden, och Spel och resor med ett testläge i taget (?flik=).
  tab("plugga", "#/larare/material/plugga", "material", "Plugga-områden", "Plugga-områden", "book", () => import("./teacher-material.js"), "pageLarareMaterial"),
  tab("spel", "#/larare/material/spel", "material", "Spel och resor", "Spel och resor", "sparkle", () => import("./teacher-material.js"), "pageLarareMaterial"),
  // Admin → Klasser (#805): skapa/döp om/ta bort klass + genvägar till verktygen.
  tab("klasser", "#/larare/admin/klasser", "admin", "Klasser", "Klasser", "school", () => import("./teacher-admin.js"), "pageLarareAdmin", ADMIN),
  tab("konton", "#/larare/konton", "admin", "Lärarkonton", "Lärarkonton", "key", () => import("./teacher-accounts.js"), "pageLarareKonton", ADMIN),
  // Säsong (#690): config/season – Sommar/Höst + Halloween på/av och slutdatum.
  tab("sasong", "#/larare/admin/sasong", "admin", "Säsong", "Säsong och tillägg", "sparkle", () => import("./teacher-season.js"), "pageLarareSasong", ADMIN),
  // Hjälp och guide (#803): nås via profilmenyn.
  tab("hjalp", "#/larare/hjalp", "profil", "Hjälp och guide", "Hjälp och guide", "book", () => import("./teacher-hjalp.js"), "pageLarareHjalp"),
];

// --- Gamla adresser -----------------------------------------------------------
// ?flik= i Mina klasser och ?sektion= från före #804 → sidan under Klassen.
const FLIK = { __proto__: null, hur: "hur", ser: "ser?del=omraden", fokus: "schema", elever: "elever" };
const SEKTION = {
  __proto__: null, statistik: "hur", schack: "hur?del=schack", omraden: "ser?del=omraden", lagen: "ser?del=omraden&oppen=lagen",
  synlighet: "ser?del=spel", fokus: "schema", inloggning: "elever", elever: "elever", anpassningar: "elever", klasscenter: "klasscentret",
};
const SPEL = ["lasresan", "ekvationsresan", "brakresan", "hitta-ratt", "schack"];
const ta = (q, namn) => { const v = q.get(namn); q.delete(namn); return v; };
const tillKlassen = (standard) => (q) => {
  const sektion = SEKTION[ta(q, "sektion")], flik = FLIK[ta(q, "flik")];
  const mal = sektion || flik || standard;
  if (mal !== "hur") q.delete("del"); // del hörde bara till Hur går det?
  return `#/larare/klassen/${mal}`;
};

/**
 * Gamla lärar-adresser → ny plats (docs/LARARSIDAN_INVENTERING.md §8). Ett mål är en adress eller
 * en funktion av adressens parametrar, som tar bort dem den själv använder (null = sidan finns).
 * Alla andra parametrar (?klass=, ?prov=, ?id= …) följer med oförändrade.
 */
export const TEACHER_REDIRECTS = {
  "/larare": "#/larare/hem",
  "/larare/oversikt": "#/larare/hem",
  "/larare/klassen": tillKlassen("hur"),
  "/larare/mina-klasser": tillKlassen("hur"),
  "/larare/klasser": tillKlassen("ser"),
  "/larare/statistik": tillKlassen("hur"),
  "/larare/klass": tillKlassen("hur"),
  "/larare/elever": tillKlassen("elever"),
  // Sidan Klasser (Admin), men med ?klass= är det den gamla adressen till klassens elever.
  "/larare/admin/klasser": (q) => (q.get("klass") ? tillKlassen("elever")(q) : null),
  // ?verktyg=dopom|tabort följer med och öppnar verktyget på sidan Klasser.
  "/larare/admin": (q) => (q.get("verktyg") === "skapa" ? (q.delete("verktyg"), "#/larare/admin/klasser?vy=ny") : "#/larare/admin/klasser"),
  "/larare/material": (q) => (SPEL.includes(q.get("flik")) ? "#/larare/material/spel" : (q.delete("flik"), "#/larare/material/plugga")),
  "/larare/innehall": "#/larare/material/plugga",
  "/larare/prompter": "#/larare/material/plugga",
  "/larare/brakresan": "#/larare/material/spel?flik=brakresan",
  "/larare/hitta-ratt": "#/larare/material/spel?flik=hitta-ratt",
};

/** Ny adress för en gammal lärarroute (path utan #, query utan ?) – null = ingen omdirigering. */
export function teacherRedirect(path, query = "") {
  const q = new URLSearchParams(query);
  const mal = TEACHER_REDIRECTS[path];
  const till = typeof mal === "function" ? mal(q) : mal;
  if (!till) return null;
  const [bas, egna] = till.split("?");
  const ut = new URLSearchParams(egna || "");
  for (const [k, v] of q) ut.set(k, v);
  return ut.size ? `${bas}?${ut}` : bas;
}

// --- Ramen runt sidorna (src/larare-ram/) ----------------------------------------

/** Menyns grupper med sina sidor för rollen (admin = true/false). */
export function navGroups(admin) {
  const tabs = TEACHER_TABS.filter((t) => (!t.admin || admin) && !t.under);
  return TEACHER_GROUPS.map((g) => ({ ...g, tabs: tabs.filter((t) => t.group === g.key) })).filter((g) => g.tabs.length);
}

/** Vyer som fyller hela skärmen, utan menyn: projektorn och provspelet i Hitta rätt!. */
const UTAN_MENY = {
  __proto__: null, "/larare/laxor/visa": () => true, "/larare/fraga/projektor": () => true,
  "/larare/live": (q) => !!q.get("id"), "/larare/material/spel": (q, admin) => admin && !!q.get("prov"), // Hitta rätt! är bara för admin
};
/** Har adressen (utan #) menyn runt sig, för rollen? */
export function harMeny(adress, admin = isAdmin()) {
  const [path, query] = String(adress).split("?");
  return path.startsWith("/larare/") && !UTAN_MENY[path]?.(new URLSearchParams(query || ""), admin);
}
/** Gör plats för menyn, eller tar bort den. Routern anropar den före sidan, så att inget hoppar. */
export function visaMeny(adress = window.location.hash.slice(1)) {
  document.body.classList.toggle("larare-meny", isTeacher() && harMeny(adress));
}

/**
 * Sidans plats i menyn. Vänstermenyn ligger bredvid sidorna och ritas inte om när man byter sida:
 * här får den veta vilken sida som visas. Det som returneras läggs överst på sidan: flikarna, om sidan
 * har några (Prov), annars ingenting synligt. klasser och elever() = det sidan redan har läst.
 */
export function teacherNav(ctx, active, { klasser, elever } = {}) {
  visaMeny();
  const nu = TEACHER_TABS.find((t) => t.key === active);
  const rad = nu?.under || nu?.key;
  const flikar = TEACHER_TABS.filter((t) => t.under === rad || (t.key === rad && TEACHER_TABS.some((x) => x.under === rad)));
  const topp = el(flikar.length ? `<nav class="teacher-subnav" aria-label="${esc(flikar[0].label)}">${flikar.map((t) =>
    `<a class="tsub${t.key === active ? " active" : ""}" href="${t.hash}"${t.key === active ? ' aria-current="page"' : ""}>${icon(t.icon)}<span>${esc(t.title)}</span></a>`).join("")}</nav>`
    : `<div class="teacher-topp"></div>`);
  import("./larare-ram/ram.js").then((m) => m.visaRam(ctx, rad || "", { klasser, elever }), (err) => {
    console.error("Menyn kunde inte laddas:", err);
    topp.before(el(`<div class="msg error">Menyn kunde inte laddas – ladda om sidan om en stund.</div>`));
  });
  return topp;
}

/**
 * Diskret sidtitel för en lärar-undersida (#304: menyn orienterar). `emoji`/
 * `title` behålls, ev. `lead` ignoreras – eller en flik-nyckel ur TEACHER_TABS.
 */
export function teacherHead(_ctx, opts = {}) {
  // #440: en flik-nyckel (sträng) hämtar titel + ikon ur TEACHER_TABS.
  if (typeof opts === "string") opts = TEACHER_TABS.find((t) => t.key === opts) || {};
  const { emoji = "", title = "", icon: iconName = "" } = opts;
  // Chromet är emoji-fritt (#363): linje-ikon; `emoji` ritas bara utan ikon (bakåtkompatibelt).
  const mark = iconName ? `<span class="teacher-page-ic" aria-hidden="true">${icon(iconName, 22)}</span>` : emoji ? `${esc(emoji)} ` : "";
  return el(`<header class="teacher-head-slim">
    <h1 class="teacher-page-title">${mark}<span>${esc(title)}</span></h1>
  </header>`);
}

/**
 * Vänligt tomtillstånd: ikon + rubrik + kort text + (valfri) knapp till nästa
 * steg. Används när det inte finns klasser/elever/innehåll ännu, i stället för
 * en tom yta. `text` får innehålla enkel markup.
 */
export function emptyState(
  ctx,
  { emoji = "", title = "", text = "", actionLabel = "", actionHash = "", icon: iconName = "inbox" } = {}
) {
  // Linje-ikon i chromet (issue #363); `emoji` kvar för bakåtkompatibilitet.
  const mark = iconName ? icon(iconName, 34) : esc(emoji);
  const box = el(`<div class="empty-state">
    <span class="empty-state-icon">${mark}</span>
    <h3 class="empty-state-title">${esc(title)}</h3>
    ${text ? `<p class="empty-state-text">${text}</p>` : ""}
    ${actionHash ? `<button class="btn" data-hash="${esc(actionHash)}">${esc(actionLabel || "Nästa steg →")}</button>` : ""}
  </div>`);
  if (ctx) wireHashLinks(ctx, box);
  return box;
}

// Lärarspärren (inloggningsvyn) bor i teacher-gate.js och laddas med import()
// – precis som sidorna som visar den (#271).
export function renderGate(ctx) {
  return import("./teacher-gate.js").then((m) => m.renderGate(ctx), (err) => loadFailed(ctx, err));
}
