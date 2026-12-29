# TILLÄGG: FÖRBERED FRÅGA KLASSEN FÖR KLASSRUMSVERKTYGET

**Bygger på** `docs/UTVECKLINGSUPPDRAG_FRAGA_KLASSEN.md` (Pluggporten), som är **byggt och mergat** (#929–#935, PR #946, QA-rapport `docs/QA-RAPPORT-fraga-klassen.md`). Ändra inget som redan fungerar där. Det här tillägget gör att läraren kan **köra Fråga klassen från Klassrumsverktyget** (`eliasrens/classroom`), där hen redan växlar smidigt mellan lägen och visar saker på elevskärmen.

Spara som `docs/TILLAGG_FRAGA_KLASSEN_KLASSRUMSVERKTYGET.md` i **båda** repona. Varje sub-issue nedan säger vilket repo den hör till. Börja inte med classroom-delen förrän Pluggportens grund (sub-issue A i huvuduppdraget: datamodell + regler) är klar.

---

# 0. Idén

| | Pluggporten (`eliasrens/pluggportalen`) | Klassrumsverktyget (`eliasrens/classroom`) |
| --- | --- | --- |
| Vem | Eleverna, med sina egna inloggningar | Läraren + projektorn |
| Gör | Lagrar frågestunder och svar, regler, elevens svarssida (allt som redan är beställt) | **Nytt läge "Fråga klassen":** skapa, öppna, stänga och visa resultatet live på elevskärmen |
| Firebase | `pluggportalen-so-2026`, där all data bor | `klassrum-260913-1c02`, som **inte** tar emot några svar |

Eleverna märker ingen skillnad: de svarar i Pluggporten som förut. Läraren slipper byta till Pluggporten och kan stå kvar i Klassrumsverktyget mellan Trafikljus, Lottning och Fråga klassen.

Pluggportens egen lärarsida och projektorvy (från huvuduppdraget) **ligger kvar** som reserv, för när Klassrumsverktyget inte är uppe.

---

# 1. Kopplingen ("logga ihop sidorna")

- Klassrumsverktyget startar en **andra, namngiven Firebase-app** mot Pluggportens projekt: `initializeApp(pluggportenConfig, "pluggporten")`. Pluggportens webbconfig är publik (finns i Pluggportens `src/firebase-config.js`). Klassrumsverktygets vanliga Firebase-koppling (standardappen, `getApp()`) **rörs inte**. Kontrollera att inget i `js/auth.js` eller `js/data/` råkar ta den namngivna appen.
- **Koppla Pluggporten (en gång per dator):** rutan "Logga in med ditt Pluggporten-lärarkonto" (användarnamn + lösenord). Inloggningen gör `signInWithEmailAndPassword(authPP, "<namn>@larare.pluggportalen.local", pw)` och kontrollerar `teacher`-claim, precis som `signInTeacher` i Pluggportens `src/auth.js`. Sessionen sparas med `browserLocalPersistence` på den namngivna appen, så att läraren slipper logga in varje dag. Knapp: **Koppla från**.
- **Klasskoppling (en gång per klass):** frågan "Vilken klass i Pluggporten är 4B?" med en lista över lärarkontots Pluggporten-klasser (bara de som kontot har rätt till). Valet sparas i Klassrumsverktygets **privata** lärarinställningar (`teachers/{uid}/settings/…`, som menyns nålar) och innehåller bara klass-id, inga elevdata.
- **Pluggporten-sidan:** lägg Klassrumsverktygets domän under *Authorized domains* i Pluggportens Firebase Auth och skriv det i `docs/ADMIN.md`. Inga regeländringar behövs. Det är samma lärarkonto, så samma regler (`hasClass`) gäller.

# 2. Dataskyddet håller

Klassrumsverktyget lovar att ingen elevdata lämnar datorn via appen (dess `docs/DATASKYDD.md`). Det fortsätter att gälla:
- Svaren läses direkt från Pluggportens Firestore, **bara i lärarfönstret**. De sparas aldrig i Klassrumsverktygets datalager, Firestore eller localStorage.
- **Elevskärmen får bara den sammanställda bilden** via sync-bussen (`ctx.sync`, `docs/SYNC.md`): antal per alternativ, ordmolnets önskningar, medelvärde. Aldrig uid:n, namn eller svarsdokument. Elevskärmen har ingen egen Pluggporten-koppling.
- Lägg till ett stycke om Fråga klassen i `docs/DATASKYDD.md`.

# 3. Delad kärna

Klassrumsverktyget ska räkna ihop svaren **exakt** som Pluggporten. Fråga klassen är byggt och mergat (#929/#930, PR #946), och logiken finns redan i rena moduler som bara rör DOM när en render-funktion anropas:

- `src/fraga/delat.js` (gränser `GRANS`, text-hjälpare, DOM-byggaren `h`)
- `src/fraga/ordmoln.js` (normalisering och ordmoln)
- `src/fraga/fragetyper.js` + `src/fraga/typer/{rosta,onska,skala}.js` (validera, `sammanstall`, `renderElev`, `renderResultat`)
- `src/fraga/fraga-modell.js` (`validateFragestund`, `STATUS`, `VISNING`, `FRAGA_IDS` f1–f10, `rensaSvar`, `sammanstallFragestund`, `statusOvergangOk`)

**Flytta dem inte.** Gör så här:
- Lägg `export const KARNA_VERSION = 1` i `delat.js`. Höj den när en ändring gör att sammanställningen eller fälten ändras.
- `validateFragestund` skriver `karnaVersion: KARNA_VERSION` i varje ny frågestund. Lägg till `karnaVersion` (heltal 1–1000, **valfritt**) i reglernas `keys().hasOnly([...])` för `fragestunder`, och i DATAMODELL.md. Frågestunder som redan finns saknar fältet och ska fungera som förut. Regeltest för båda fallen.
- Skriptet `node admin/sync-fraga-karna.mjs <sökväg till classroom>` (samma idé som `sync:guldrush`) kopierar **exakt de filerna ovan, med samma inbördes sökvägar**, till classrooms `js/vendor/pluggporten-fraga/`. Importerna mellan dem fungerar då utan ändring. Skriptet lägger överst i varje kopia en rad `// KOPIA från pluggportalen <commit> – ändra inte här` och vägrar kopiera om någon av filerna importerar något utanför listan. Testa det.
- Klassrumsverktyget jämför sin `KARNA_VERSION` med frågestundens `karnaVersion` (saknas = 1). Är frågestundens högre visas "Uppdatera Klassrumsverktyget" i stället för fel siffror.

# 4. Läget "Fråga klassen" i Klassrumsverktyget

Nytt läge enligt `docs/MODULKONTRAKT.md`: `js/modes/fraga.js` (+ `js/modes/fraga/…`), registrerat i `js/modes/registry.js` med `group: "tools", short: "Fråga klassen", order: 42` (mellan Lottning och Klassråd). Lägg till en linje-ikon i `js/lib/icons.js` (inga emoji i lärarvyn). Menyns nålar, kortkommandon och hjälpen följer med av sig själva. Ingen väntan på nät i `mount` (kontraktets 3-sekundersgräns): rita direkt och fyll på via lyssnare.

### Lärarvyn (`ctx.view === "teacher"`)
1. **Inte kopplad:** "Koppla Pluggporten" (§1).
2. **Klassen är inte kopplad:** "Vilken klass i Pluggporten är 4B?"
3. **Kopplad:**
   - **Vänster:** klassens frågestunder (Öppen överst, sedan Förberedda, sedan de 5 senaste Stängda), **+ Ny fråga** och mallarna ("Vad ska vi göra på fredag?", "Vad vill du lära dig mer om?", "Hur kändes lektionen?").
   - **Höger:** vald frågestund med "17 av 24 har svarat", live-resultat per fråga och knapparna **Öppna för klassen / Stäng**, **Dölj resultat / Visa resultat** och **◀ Fråga 1 av 3 ▶**.
   - **Ny fråga:** formulär i läget. Typ (Rösta / Önska / Tyck till), frågetext, typens fält, **+ Lägg till fråga**, anonymt (på), "Visa resultatet för eleverna när jag stänger", **Öppna nu** / **Spara till senare**. **Snabbväg:** skriv en fråga och tryck Enter, så öppnas den direkt som en Önska-fråga.
   - Allt skrivs till Pluggportens Firestore via den namngivna appen, med exakt samma fält och regler som i huvuduppdraget (`createdBy` = Pluggporten-lärarens uid). Skrivningar som nekas av reglerna visas som ett vänligt fel och kraschar aldrig läget.

### Elevskärmen (`ctx.view === "student"`), projektorn
- "Visa på elevskärm" fungerar som för de andra lägena (`onPresent`).
- Lärarfönstret publicerar `fraga:visa` med **bara** `{ frageText, typ, sammanstallning, antalSvar, antalElever, dolt, index, totalt }` vid varje ändring (debounce ~300 ms). En omladdad elevskärm skickar `fraga:behover` och får svar direkt.
- Bilden: frågan stort, "Svara i Pluggporten → Fråga klassen", sedan staplar som växer (Rösta), ordmoln där nya önskningar poppar in och vanliga växer (Önska), eller fördelning + medel (Tyck till). **Dolt** läge visar bara "17 har svarat", och **Visa resultat** avslöjar.
- Följ elevtemat i `css/tokens.css` och storlekarna S/M/L som morgonskärmen har.

# 5. Tester

**classroom** (rena Node-tester som de andra i `docs/test-*.mjs`, körs i CI):
- Elevskärmens payload innehåller aldrig uid, namn eller svarsdokument.
- Inget från Fråga klassen hamnar i datalagret eller localStorage, utom klasskopplingen.
- Standardappen (`getApp()`) används fortfarande av auth och datalagret, inte den namngivna appen.
- Versionskontrollen av kärnan visar "Uppdatera" när versionerna skiljer sig.

**pluggportalen:**
- Alla Fråga klassen-tester gröna som förut.
- Regeltest: `karnaVersion` godtas som heltal och får saknas.
- Synkskriptet: kopierar rätt filer, vägrar vid en import utanför listan.

---

# Sub-issues

**`eliasrens/pluggportalen`**
- **T1 – Förbered för Klassrumsverktyget:** `KARNA_VERSION`/`karnaVersion` (regler + test), `admin/sync-fraga-karna.mjs` (+ test), ADMIN.md (Authorized domains), DATAMODELL.md. Inga filer flyttas.

**`eliasrens/classroom`** (efter T1)
- **T2 – Kopplingen:** namngiven Firebase-app, Koppla Pluggporten/Koppla från, klasskoppling, DATASKYDD.md.
- **T3 – Lärarvyn:** lista, formulär, snabbväg, öppna/stäng, live-resultat.
- **T4 – Elevskärmen:** sync-payload, staplar, ordmoln, dölj/visa, bläddra, omladdning.
- **T5 – QA-rapport:** hela flödet från "Ny fråga" i Klassrumsverktyget, via svar på en Chromebook i Pluggporten, till staplar på projektorn, med skärmdumpar.

# Senare
- **Klassrådet:** knappen "Rösta om det här" på en punkt startar en Rösta-fråga, och resultatet (bara antal) klistras in i anteckningarna.
- **Morgonskärmen:** "Dagens fråga" som eleverna svarar på när de kommer in.
- **Läxor** (eget uppdrag): "Veckans läxor" på morgonskärmen, via samma koppling.
