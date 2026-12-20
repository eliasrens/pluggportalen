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
