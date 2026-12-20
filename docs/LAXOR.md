# Läxor – teknisk översikt (epic #936)

Spec: [`docs/UTVECKLINGSUPPDRAG_LAXOR.md`](UTVECKLINGSUPPDRAG_LAXOR.md). Datamodellen:
[`docs/DATAMODELL.md`](DATAMODELL.md) "Läxor". Behörigheterna:
[`docs/BEHORIGHETER.md`](BEHORIGHETER.md) (`laxor`, `laxor/{laxaId}/elev`, Storage).
Drift och deploy: [`docs/ADMIN.md`](ADMIN.md) §9.

Grunden (sub-issue A, #937) innehåller bara rena moduler, regler och docs – inget
användargränssnitt. Allt i `src/laxor/` laddas bara med `import()` (#271);
`test/laxor-grund.test.js` fäller om en fil därifrån hamnar i bootgrafen.

## Modulerna

| Fil | Vad |
| --- | --- |
| `src/laxor/bilagetyper.js` | Registret `BILAGETYPER` (pdf, lank, text, glosor, tabell, plugga), `bilagetyp(id)`, `bilageIkon(b)`, `validateBilagor(lista, ctx)` |
| `src/laxor/typer/<typ>.js` | En typ per fil: `{ id, namn, ikon, beskrivning, validera(b, ctx) }`. Plus små hjälpare: `filSokvag` (pdf), `arHttps` (lank), `glosDubbletter` (glosor), `TABELL_SNABBVAL` (tabell), `pluggaAdress` (plugga) |
| `src/laxor/typer/delat.js` | `GRANS` (alla gränser på ett ställe), `ID_RE`, `FIL_MIME` |
| `src/laxor/laxa-validera.js` | `validateLaxa(obj, { classId, laxaId, nu })` → `{ ok, errors, warnings, value }`, samma form som `validateProv` |
| `src/laxor/veckans-laxor.js` | Ren modul utan beroenden: `veckansLaxor` (§0.1), veckohjälpare (`veckoStart`, `isoVecka`, `perVecka`, `grupperaElevLaxor`), texterna (`tillText` "Till fredag 24/1", `forsenadText` "Skulle vara klar i onsdags"), status (`arSynlig`, `laxStatus`) och slutdatumets snabbval (`tillImorgon`, `tillFredag`, `omEnVecka`) |

### Bilagetypregistret

NY TYP = en ny fil i `src/laxor/typer/` + en rad i `BILAGETYPER` + typen i
`lxBilagaOk` i `firestore.rules` (testet i `test/laxor-bilagor.test.js` håller
listorna i synk). `validera(b, ctx)` returnerar `{ ok, fel, varningar, value }`:
felen på svenska utan plats (`validateBilagor` sätter "Bilaga 2 (Länk): …"),
`value` = typens egna fält utan `id`/`typ`.

Typfilerna är rena (ingen DOM) så att valideringen testas i Node. Vyerna
(formuläret i B/D, elevens visning i C/E) läggs i egna filer bredvid och slår upp
typen i registret – samma registry, men visningen i separata moduler.

## Beslut (sub-issue A)

1. **Lärarfliken: en egen grupp, "Läxor", inte i Material.** `TEACHER_GROUPS` får
   `{ key: "laxor", label: "Läxor", icon: "clipboard" }` (eller en ny ikon) efter
   Prov, och `TEACHER_TABS` fliken `laxor` → `#/larare/laxor` (B bygger den).
   Motivering: Material är *innehåll* som läraren bygger en gång och återanvänder
   (områden, texter, banor) och är en enda sida med egna underflikar
   (`teacher-material.js ?flik=`) – en läxa är något läraren gör *varje vecka*,
   till en klass, med ett datum och en uppföljning ("18 av 24 klara"). Det liknar
   Prov (egen grupp med Mina prov + Provtillfällen) mer än Material. En egen
   toppflik gör det också till ett klick från Hem, vilket målet "under en minut"
   kräver. Snabbvalet "Lägg upp läxa" på Hem pekar dit.
2. **En fil per klass.** Storage-sökvägen bär klassen
   (`laxor/{classId}/{laxaId}/{filId}.{ext}`), och reglerna släpper bara in den
   klassens elever. "Flera klasser = en läxa per klass, filen laddas upp en gång
   och delas" (§6.3) blir därför: läraren *väljer* filen en gång, formuläret laddar
   upp den en gång per klass (samma `File`, en kopia per läxa). Det håller
   reglerna enkla och säkra (ingen elev i 4b kan läsa 4a:s mapp), och att radera
   eller arkivera en klass läxa kan aldrig ta bort en annan klass fil.
   Firestore-reglerna nekar en pdf-bilaga vars `sokvag` inte ligger i läxans egen
   mapp. "Kopiera till annan klass" kopierar alltså också filen.
3. **Ingen pdf.js i Etapp 1** (§5.3). PDF:en visas med webbläsarens inbyggda
   visare i `<iframe>`/`<object>` från `getDownloadURL`, bilder med `<img>`, och
   knapparna "Öppna i ny flik"/"Ladda ner" är reserven. Det håller sajten liten.
4. **Eleven läser en fil bara när läxan syns.** §7.2 kräver bara klassmedlemskap
   för att läsa, men testlistan säger "elev ser inte en läxa före `synligFran`".
   `storage.rules` läser därför också `laxor/{laxaId}` och kräver samma klass,
   `synligFran <= nu` och inte arkiverad. Läraren laddar upp filen *före* läxan
   sparas (§6.3) – det går, för läraren behöver inget läxdokument.
5. **Slutdatumet är dagens slut.** `klarTill` sparas som 23:59:59.999 lokal tid
   (`slutetAvDagen`), så "Till fredag" är försenad först på lördagen.
   "Till fredag" = nästa fredag efter idag (på en fredag: veckan efter).
6. **Gränser som specen inte satte:** ämne ≤ 40 tecken, text-bilaga ≤ 2000 tecken,
   länk ≤ 2000 tecken och rubrik ≤ 100, filnamn ≤ 200, glosornas kolumnrubriker
   ≤ 30 och ord ≤ 100, tabellmålet 1–100 rätt i rad, `bonusar` ≤ 18 (6 bilagor ×
   3 bonusar). WebP godtas som bild (§7.2 tillåter den, §2 nämner bara JPG/PNG).
7. **Reglerna prövar inte typernas fält** – Firestore-regler kan inte gå igenom en
   lista. De prövar läxans gränser, att varje bilaga (alla sex platser) har ett
   giltigt `id` och en känd `typ`, och pdf-sökvägen. Resten gör `validateLaxa`.
8. **Ingen mynt-regel här.** Källan `laxa`, bonusarnas mynt och taken kommer i E3;
   reglerna i A säger bara att `bonusar` växer utan dubbletter.

## Lärarsidan (sub-issue B, #938)

| Fil | Vad |
| --- | --- |
| `src/laxor/laxor-storage.js` | **Enda** modulen som laddar Storage-SDK:t: `storage()`, `laddaUpp(fil, sokvag, { mime, onProgress, signal })` (uploadBytesResumable), `filUrl(sokvag)`, `raderaFil`, `raderaMapp(classId, laxaId)`, `storageFelText(err)`. Delas med C. |
| `src/laxor/laxtext.js` | Text-bilagans formatering, ren: `laxTextHtml(text)` (`**fetstil**`, rader med `- `/`* `/`• ` = punktlista, `1. ` = numrerad, tom rad = nytt stycke, HTML escapas alltid) och `laxTextKort(text, max)`. Delas med C. |
| `src/laxor/larare/page-larare-laxor.js` | Fliken `#/larare/laxor` (`TEACHER_TABS`, gruppen Läxor): listan, eller formuläret med `?vy=ny` (`&id=` redigera, `&kopia=` kopiera, `&mall=laslaxa`, `&klass=`). |
| `src/laxor/larare/laxl-lista.js` | Listan per klass (samma klassval som Mina klasser, `pp:larare:klass`), vecka för vecka efter slutdatum, nyast först; äldre än förra veckan hopfällt; arkiverade bara med kryssrutan. Platsen för "18 av 24 klara" är `<span class="lxl-klara" data-laxa="…" hidden>` – **F fyller den**. |
| `src/laxor/larare/laxl-form.js` + `laxl-form-bilagor.js` | Formuläret (§6.3) och bilagedelen (ordning med ⋮⋮ eller ↑/↓). |
| `src/laxor/larare/laxl-bilagor.js` | Redigerarna för pdf, länk, text och Plugga + **kroken `LAGG_TILL`**: D lägger `{ typ: "glosor", text: "Glosor", ladda }` och E2 `{ typ: "tabell", … }` på de markerade raderna – `ladda()` ger `rita(b, { andra, ersatt })`. Saknas en redigerare visas en sammanfattning och bilagan sparas som den är. |
| `src/laxor/larare/laxl-ops.js`, `laxl-fil-ops.js` | Ren logik (test/laxor-larare.test.js): datum/snabbval, mallen, utkasten, `valideraUtkast` (en plan per klass), filvalet (typen ur filens första byte), listans veckor. |
| `src/laxor/larare/laxl-spara.js` | Spara (ren, Firebase via `deps`): validera allt → ladda upp filerna med gemensamt förlopp → skriv läxorna → (redigering) radera filer som inte används. Går något fel raderas filerna som aldrig fick en läxa. |
| `src/laxor/larare/laxl-data.js` | Firestore: `listaLaxor(classId)` (en fråga `classId ==` – inget sammansatt index), `hamtaLaxa`, `sparaLaxa`, `sattArkiverad`, `raderaLaxa` (bockar → filer → läxan). Laddar Storage-SDK:t först när en fil behövs. |
| `src/laxor/larare/laxl-visa.js` | Projektorvyn `#/larare/laxor/visa?id=` (route i `app.js`, som `/larare/prov/tillfalle`): titel, slutdatum och bilagorna stort; PDF i `<iframe>`, bild i `<img>`, glosorna som tabell, tabellerna som text; Helskärm. |
| `src/styles/57-laxor-larare.css` | Stilarna (`.lxl-`), `npm run build:css`. |

Hem har snabbvalet **"Lägg upp läxa"** (`#/larare/laxor?vy=ny`).

### Beslut och antaganden (B)

1. **Flera klasser = filen laddas upp en gång per klass.** Läraren väljer filen
   en gång; Spara laddar upp samma `File` till `laxor/{klass}/{läxa}/{filId}.pdf`
   för varje vald klass (beslut 2) – förloppet räknar alla uppladdningarna som en.
   Samma `filId` i alla klasser, olika mappar.
2. **Kopiera till annan klass = nytt utkast, filen kopieras vid Spara.** Formuläret
   öppnas med originalets innehåll, ingen klass vald, synlig nu (ett passerat
   slutdatum blir "Till fredag"). Spara hämtar originalets fil i webbläsaren
   (`fetch` på `getDownloadURL`, en gång även till flera klasser) och laddar upp
   den i den nya läxans mapp. **Kräver CORS på bucketen** (docs/ADMIN.md §9);
   utan den ber formuläret läraren välja filen igen.
3. **Läxan sparas efter filerna.** Läxans id skapas i klienten
   (`doc(collection(db, "laxor")).id`) så att sökvägen finns före uppladdningen;
   storage.rules kräver ingen läxa för läraren (beslut 4). Avbryt stoppar
   uppladdningen (AbortSignal → `task.cancel()`) och städar.
4. **Filtypen kontrolleras på innehållet.** Filens första byte (`%PDF-`, PNG,
   JPEG, WebP) avgör `contentType` – en .exe som heter .pdf nekas redan i
   formuläret (storage.rules ser bara den typ klienten anger). WebP godtas men
   nämns inte i texten (§2: "PDF, JPG, PNG").
5. **Redigering byter aldrig klass** (reglerna, §7.1) – klassvalet är låst; för fler
   klasser finns Kopiera. En ny fil får ett nytt `filId`; den gamla raderas först
   när läxan är sparad.
6. **"Synlig från: Nu"** = klientens klocka när läxan sparas. En läxa som redan
   syns behåller sin tid när den redigeras.
7. **Ämnet** är fri text med förslag (`<datalist>`: Svenska, Engelska, Matte, SO,
   NO …), högst 40 tecken.
8. **Listan läser klassens alla läxor** (en fråga per klassbyte, inga lyssnare).
   Läraren lägger upp några läxor i veckan, så det är få dokument; vill vi
   begränsa senare krävs ett index (`classId`, `klarTill`).
9. **Mallen Läsläxa:** titeln "Läsläxa v. N" (veckan för slutdatumet), Svenska,
   PDF + texten "Läs sidorna och svara på frågorna", slutdatum nästa fredag.
10. **QA mot emulatorn:** `admin/qa-emulator-proxy.mjs` skickar `/v0/…` till
    Storage-emulatorn när `FIREBASE_STORAGE_EMULATOR_HOST` är satt och ger sidan
    `globalThis.__PP_STORAGE_URL`; `laxor-storage.js` kopplar då SDK:t dit.

## Att tänka på i nästa sub-issues

- **Elevens lyssnare (C):** frågan måste vara `where("classId", "==", k)`,
  `where("arkiverad", "==", false)`, `where("synligFran", "<=", nu)` – utan
  `synligFran`-villkoret nekas hela frågan (reglerna kan då inte bevisa att den
  bara träffar synliga läxor). En klient vars klocka går före servern får
  "permission-denied" – dra av en marginal (t.ex. 2 minuter) från `nu`.
  En schemalagd läxa dyker inte upp förrän lyssnaren startas om (t.ex. vid
  sidbyte eller en timer vid nästa `synligFran`). Frågan behöver ett sammansatt
  index (`classId`, `arkiverad`, `synligFran`) i `firestore.indexes.json`.
- **Läraren (B):** frågor på `where("classId", "in", egnaKlasser)` (årskurskonton
  får inte lista hela samlingen). Radera = klientbatch: bockarna
  (`laxor/{id}/elev/*`), filerna i Storage och sist läxan.
- **Storage-reglernas `firestore.get()`** läser emulatorns eget projekt
  (`pluggportalen-so-2026`) – därför använder `test/storage-rules-laxor.test.js`
  det projekt-id:t och körs i ett eget skript, `npm run test:rules:storage`.
- **Storage läser Firestore** (`firestore.get()` i `storage.rules`). I produktion
  kräver det rollen `roles/firebaserules.firestoreServiceAgent` för Storages
  tjänstekonto – första `firebase deploy --only storage` frågar om den. Utan den
  nekas alla filer (docs/ADMIN.md §9). Emulatorn märker inte det här.
- **Bonusarna (E3):** reglerna i A kontrollerar bara att `bonusar` växer utan
  dubbletter, inte vad posterna betyder – eleven kan själv lägga till
  `"glosor100:b1"`. E3 får därför aldrig betala ut mynt bara för att listan växt:
  myntregeln måste koppla bonusen till resultatet (`glosor.{id}.basta`,
  `tabell.{id}.basta` mot läxans `mal`) och till läxans bilage-id.
- **Länkar (C):** reglerna prövar inte typernas fält (beslut 7), så elevvyn kör
  `arHttps` igen innan en `lank` visas – en `javascript:`-adress blir aldrig en länk.
- I produktion kostar varje filläsning för en elev Firestore-läsningar
  (`classes/{classId}` och `laxor/{laxaId}`) – PDF:en laddas bara när eleven
  öppnar läxan (§9), så det är få.
