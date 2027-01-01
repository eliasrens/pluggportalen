# Datamodell – Pluggporten (Firestore)

Detta dokument beskriver Firestore-databasen. **Övriga delar av projektet
(gamemodes, shop, elevrum, lärarsida) bygger på den här modellen** – ändra med
eftertanke.

All åtkomst går genom datamodulen [`src/data.js`](../src/data.js). Bygg inte
egna Firestore-anrop i andra filer – använd modulens funktioner.
(Kunskapsinnehåll + elevkonton är internt utbrutna till `src/data-content.js`,
men re-exporteras av `data.js` – importera fortfarande bara från `data.js`.)

## Översikt av collections

```
subjects/{subjectId}                     ← ämne (t.ex. "so")
subjects/{subjectId}/areas/{areaId}      ← arbetsområde (t.ex. "vikingatiden")
students/{studentId}                     ← elevkonto (inloggning)
studentCredentials/{studentId}           ← sparat elevlösenord – BARA lärare läser
studentData/{studentId}                  ← elevens speldata (coins, framsteg, ...)
classes/{classId}                        ← klass (lärarens gruppering, t.ex. "6A")
classProjections/{classId}               ← förberäknad by-översikt per klass (O(1) läsningar)
classProjects/{classId}                  ← gemensamma klassprojekt (donationer till byns ytor)
studentData/{studentId}/lasresaAttempts/{autoId}  ← Läsresan: ett försök per färdig text (#399)
studentData/{studentId}/ekvationsresa/progress     ← Ekvationsresan: nivå, fönster, räknare (#618)
studentData/{studentId}/ekvationsresaAttempts/{taskId}  ← Ekvationsresan: ett försök per uppgift (#618)
studentData/{studentId}/brakresa/state             ← Bråkresan: progress, totaler, drake (#706, servern skriver)
studentData/{studentId}/brakresaRounds/{roundId}   ← Bråkresan: omgång med tio uppgifter + svar
studentData/{studentId}/brakresaRewards/{eventId}  ← Bråkresan: belöningsbokföring (unikt händelse-id)
studentData/{studentId}/brakresaHunts/{datum}      ← Bråkresan: daglig guldjakt
studentData/{studentId}/provMynt/{tillfalleId}     ← Prov: pluggmynt-kvitto per prov (#746, löpande summa)
studentData/{studentId}/mmMynt/{dag}               ← Mattematchen: dagsräknare för pluggmynt (#846, ÅÅÅÅ-MM-DD svensk tid)
studentData/{studentId}/myntDag/{dag}              ← dagskvitto för elevens intjäning i klienten (#853, SAKERHET-MYNT §6 B1, src/mynt-dag.js)
brakresaSecrets/{roundId}                ← Bråkresan: omgångens facit – bara Cloud Functions
brakresaRecommendations/{recId}          ← Bråkresan: lärarens rekommendationer
schackKlass/{classId}                    ← Schack (#779): lobbyn, pågående partier och topplistan – EN doc per klass, bara servern skriver
schackPartier/{partiId}                  ← Schack: ett parti elev mot elev (FEN, drag, klocka) – bara servern skriver
schackMynt/{uid}                         ← Schack (#798): kvittot för schackets pluggmynt – bara servern skriver
matchdagenInst/{uid}                     ← Matchdagen (#867): lärarens inställningar per elev – läraren skriver, eleven läser
matchdagen/{uid}                         ← Matchdagen (#869): elevens karriär (klubb, liga, kassa, summa) – eleven skriver, läraren läser
matchdagen/{uid}/matcher/{matchId}       ← Matchdagen (#869): en per spelad match – bara create av eleven
mdLobby/{classId}                        ← Matchdagen (#874): vänskapslobbyn per klass – bara servern skriver
mdVanskap/{matchId}(/privat|/facit/{uid}) ← Matchdagen (#874): en vänskapsmatch, elevens fråga, frågebanken – bara servern skriver
mdVanskapElev/{uid}                      ← Matchdagen (#874): spärren och dagens antal vänskapsmatcher – bara servern skriver
mdTopplista/skolan                       ← Matchdagen (#880): topp 5 per årskurs – bara servern skriver (varje timme)
mathCompetitions/{cid}/…                 ← Mattematchen (#457), se "Mattematchen & Live"
mattematchKlass/{cid}_{classId}          ← Mattematchen: klassens kopia av tävlingen (#1011), se "Mattematchen & Live"
hittaRattPokaler/{uid}                   ← Hitta rätt!: kartorna eleven leder (#1011) – bara servern skriver, se HITTA-RATT-ARKITEKTUR.md §3.2
liveSessions/{sid}/…                     ← Live-matcher (#457), se "Mattematchen & Live"
liveClock/{uid}                          ← Live: klocksynk per inloggad (#460)
classCenters/{classId}/…                 ← Klasscentret (#476–): Klass-EXP, crowdfunding, layout, pokaler
teacherAccounts/{uid}                    ← lärarkonto: admin eller årskurskonto (#677)
prov/{provId}                            ← Prov (#738): provet MED facit – bara lärare
provTillfallen/{t}/…                     ← Prov: ett prov i en klass, elevernas svar och rättningen
fragestunder/{fsId}(/svar/{elevUid})     ← Fråga klassen (#930): frågor till en klass + elevernas svar – läraren och eleven skriver (inga Functions)
config/season                            ← säsong + tillägg (Halloween, Jul) – bara admin skriver, alla läser (se nedan)
```

Vem som får läsa och skriva varje samling (admin respektive årskurskonto) står i
[`docs/BEHORIGHETER.md`](BEHORIGHETER.md).

`studentData` har **samma dokument-id** som `students` (elevens id), så de hör ihop.

---

## `config/season` – säsong och tillägg (#690, #907)

Ett dokument. Bara admin skriver (`validSeasonDoc` i `firestore.rules`), alla läser,
även utloggade (porten). Klienten har EN lyssnare (`src/season.js`). Hur en säsong
eller ett tillägg läggs till står i [SASONGER.md](SASONGER.md).

| Fält | Typ | Beskrivning |
| --- | --- | --- |
| `season` | string | `"sommar"`, `"host"` eller `"vinter"` (`SEASONS` i `src/season-config.js`) |
| `halloween` | bool | Halloween på |
| `halloweenUntil` | timestamp/null | *(valfri)* Halloween slutar då; `null` = inget slutdatum |
| `jul` | bool | *(valfri, #907)* Jul på. Saknas fältet (gamla dokument) = Jul av |
| `julUntil` | timestamp/null | *(valfri, #907)* Jul slutar då; förval 13 jan 23.59 (tjugondag Knut) |
| `updatedAt` | timestamp | `== request.time` |
| `updatedBy` | string | admins uid |

Saknas dokumentet = sommar utan tillägg. Ett tillägg är på när fältet är `true` och
slutdatumet inte har passerat (server-korrigerad klocka). Fältnamnen kommer ur
tilläggsregistret `TILLAGG` (`falt`/`tillFalt`).

**Butikens samlingar:** varor med `collection: "halloween"` eller `collection: "jul"`
(`src/shop-items.js`, registreras lazy) säljs bara i tilläggets flik medan tillägget är
på, men behålls och används året runt (`ownedItems` som vanligt). Julens katalog:
`src/jul/jul-katalog.js` (23 dekor, möbler, trädgård och hus), `src/jul/jul-kostymer.js`
(11), `src/jul/jul-avatarer.js` (6) och `src/jul/jul-djur-katalog.js` (10 julklappsägg).
Servern (`butikKop`) läser samma rader via `npm run sync:butik`.

---

## `subjects/{subjectId}` – ämne

| Fält          | Typ    | Beskrivning                         |
| ------------- | ------ | ----------------------------------- |
| `name`        | string | Visningsnamn, t.ex. "SO"            |
| `order`       | number | Sorteringsordning i listor          |
| `icon`        | string | Emoji, t.ex. "🌍"                    |
| `description` | string | Kort beskrivning                    |

Exempel (`subjects/so`):

```json
{ "name": "SO", "order": 1, "icon": "🌍", "description": "Historia, geografi, samhälle och religion." }
```

---

## `subjects/{subjectId}/areas/{areaId}` – arbetsområde

Ett arbetsområde samlar allt innehåll för ett tema. Texter, frågor och par
ligger som **arrayer inuti dokumentet** (ett arbetsområde = ett dokument = en
läsning för klienten).

| Fält          | Typ            | Beskrivning                              |
| ------------- | -------------- | ---------------------------------------- |
| `name`        | string         | Namn, t.ex. "Vikingatiden"               |
| `order`       | number         | Sorteringsordning                        |
| `coverEmoji`  | string         | Emoji på kortet                          |
| `description` | string         | Kort beskrivning                         |
| `grade`       | string \| null | Årskurs, `"ak1"`–`"ak9"` eller `null` (se nedan) |
| `texts`       | array\<Text\>  | Faktatexter för läsförståelse            |
| `quiz`        | array\<Quiz\>  | Quizfrågor (flerval)                     |
| `pairs`       | array\<Pair\>  | Fakta-par (begrepp ↔ förklaring)         |
| `exerciseTypes` | string[]     | Valda övningstyper (se nedan)            |
| `generator`   | object \| saknas | Räknegenerator – ett eller flera räknesätt (se nedan) |
| `timeline`    | array\<TimelineEvent\> \| saknas | Tidslinjefrågor för Tidsjakten, Quiz och Live (se nedan, #596) |
| `timelineSpan` | `{ from, to }` \| saknas | Valfritt tidsspann för tidslinjen (se nedan, #596) |
| `createdBy`   | string \| saknas | Ägarens uid (lärarkontot som skapade området, #680). Saknas = admins. |
| `createdByName` | string \| saknas | Ägarens namn, visas som "skapad av …" på lärarsidan |

**Ägarskap (#680, spec `UTVECKLINGSUPPDRAG_LARARKONTON.md` §2.3):** `data.saveArea`
stämplar ägaren centralt (`withOwner` i `src/teacher-role-core.js`). Ett nytt
område får den inloggade lärarens `createdBy`/`createdByName`. Ett befintligt
behåller sin ägare (eller saknar den), oavsett vem som sparar. Reglerna låter ett
årskurskonto skapa med `createdBy` = sig själv och ändra/radera bara egna
områden; admin ändrar allt. **Duplicera** (`data.duplicateArea`) gör en kopia
med nytt id (`<id>-kopia`), titeln "(kopia)" och den som duplicerar som ägare.
När ett lärarkonto raderas tas `createdBy`/`createdByName` bort från dess
områden, som därmed blir admins.

**exerciseTypes**: läraren kryssar i vilka övningstyper området ska ha i
"Fix område"-formuläret (`src/teacher-content.js`). Giltiga id (se
[`src/exercise-types.js`](../src/exercise-types.js)): `"quiz"` (Quiz, Läsförståelse,
Kunskapsjakt), `"pairs"` (Para ihop, Memory), `"bildpar"` (fakta-par med bild),
`"generator"` (räknegeneratorn) och `"tidsjakt"` (Tidsjakten + tidslinjefrågor, #596).
Valet styr AI-prompten (`buildAreaPrompt`) så att bara passande innehåll efterfrågas
(t.ex. inga bildpar om `"bildpar"` inte kryssats). Saknas fältet (äldre områden)
härleds typerna ur innehållet vid validering, så dokumentet får alltid fältet.

**generator** (räknegeneratorn, #279/#322, flera räknesätt #470): ett generator-område
sparar inget färdigt innehåll utan *vilka* uppgifter som ska genereras:

```js
generator: {
  topics: [                                    // minst ett räknesätt, varje topic högst en gång
    { topic: "addition", variants: ["enkel"] },
    { topic: "multiplikation", variants: ["tabeller", "dubbelt"],
      talstorlek: "liten",                     // valfri: "liten" | "mellan" | "stor"
      bildstod: false },                       // valfri, bara multiplikation/division (default på)
  ],
  grade: "ak3",                                // valfri, områdets årskurs
}
```

Topics/varianter valideras mot katalogen i `src/exercise-types.js`
(`listTopics`/`listVariants`); `normalizeGenerator` rensar, `src/validate-generator.js`
ger felmeddelandena. Räkna-läget och äventyren blandar de valda räknesätten
**balanserat** (deterministisk shuffle-bag, `createTopicBag` i `src/rakna-core.js`:
alla förekommer lika ofta, aldrig samma två i rad), sedan slumpas variant som förut;
rättning/answerType/bildstöd följer varje uppgifts faktiska topic.
**Bakåtkompatibelt:** det gamla formatet `{ topic, variants, talstorlek?, bildstod?, grade? }`
läses som en lista med ett räknesätt (ger exakt samma uppgifter som förut) – ingen
migrering; nästa sparning skriver det nya formatet.

**timeline** (Tidsjakten, epic #595/#596): historiska händelser som eleven besvarar
genom att **dra en markör på en tidslinje** till ett årtal – aldrig flerval. EN lagring
per händelse på området; samma lista används av Tidsjakten, Quiz, Guldrushen och
Snilleblixten (inga kopior per läge). Ligger i en egen lista, inte i `quiz[]`, så
lägen som läser `quiz[]` (Kunskapsjakt, Fånga sanningar, äventyr …) aldrig får en
tidslinjefråga som flerval.

```js
timeline: [
  { id: "e1",                                   // "e1", "e2" … (eller eget id, slug)
    event: "Stockholms blodbad",                // händelsens namn (obligatoriskt)
    question: "Vilket år inträffade Stockholms blodbad?", // frågan (obligatorisk)
    year: 1520,                                 // HELTAL, obligatoriskt; negativt = f.Kr.
    description: "Kristian II lät avrätta …",   // visas FÖRE svaret – får inte avslöja årtalet
    explanation: "Det skedde i november 1520." } // visas EFTER svaret (årtalet får stå här)
],
timelineSpan: { from: 1500, to: 1580 }          // valfritt; heltal, from < to
```

Regler (`src/validate-timeline.js`, anropas från `validate.js`): `event`, `question`
och `year` är obligatoriska; `year` är ett heltal mellan −100000 och 2100 (en sträng
med bara ett heltal, `"1520"`, godtas och blir tal). `event`, `question` och
`description` får inte innehålla årtalet som fristående tal (årtal under 100
kontrolleras inte – för många falsklarm). Saknad `description`/`explanation` ger en
**varning**. Samma händelse + år två gånger tas med en gång (varning). Ett satt
`timelineSpan` måste rymma alla händelser. Fältet `exerciseTypes` får `"tidsjakt"`
(härleds ur `timeline` för områden utan uttryckligt val).

`timelineSpan` styr tidslinjens spann. Saknas det härleder tidslinjekomponenten ett
spann med marginal ur områdets händelser – linjen centreras **aldrig** på rätt svar.

**Bakåtkompatibelt:** områden utan `timeline` valideras och sparas exakt som förut –
fälten skrivs bara när det finns händelser respektive ett spann. Firestore-reglerna för
`areas` (lärare skriver, riktiga konton läser) täcker de nya fälten utan ändring.

**I Live (#600):** spelläget `plugga_quiz` kan blanda in områdets `timeline[]` bland
flervalsfrågorna (`buildQuizSnapshot { timeline, timelineSpan }` i
`src/live/modes/plugga-quiz-core.js`). Formatet säger `timelineQuestions: true`
(Snilleblixten, Guldrushen #601) → quizväljaren visar rutan "Ta med tidslinjefrågor" (på som standard)
→ sessionen får `quiz.timeline: true` (fältet finns BARA då). Varje sådan fråga har
`kind: "timeline"`; den elevsynliga delen är `{ id: "tl-<id>", key, kind, text,
event, description?, span: { min, max } }` (spannet = hela områdets, aldrig
centrerat på svaret) och årtalet ligger bara i facit `{ year, … }`. Svarssättet
`"timeline"` gäller **per fråga** och åsidosätter sessionens `answerKind`
(`questionAnswerKind` i `src/tavling/answer-writes.js`). Rättning: **exakt år = rätt**,
ingen tolerans. Statistikkategori `"tidslinje"`. I Guldrushen (#601) rättar
servern (`guldrushAnswer`) – se Guldrushen nedan.

**Innehållsflödet** (gäller alla typer, Tidsjakten är bara en lista till):
1. **Prompt:** läraren väljer typer i wizarden (steg 2) → `buildAreaPrompt(types,
   önskemål, årskurs, { timelineCount })` (`src/prompts.js` + fragmenten i
   `src/prompt-parts.js`). Är `"tidsjakt"` vald läggs schemat för `timeline`, antalet
   (lärarens 5/10/15/20 eller en skala efter materialet), kvalitetskraven och ett
   exempel till; annars nämns tidslinjen inte alls.
2. **Inklistrat AI-svar:** JSON:en klistras in i materialrutan (steg 3).
3. **Validering:** `parseAndValidateArea` → `validateArea` (`src/validate.js`)
   normaliserar allt och ger fel (blockerar) och varningar (blockerar inte).
4. **Sammanslagning ("skapa fler"):** `buildMorePrompt` skickar med befintligt innehåll
   (även händelserna och spannet); svaret slås ihop med `mergeAreaContent`
   (`src/merge-area.js`) – dubbletter på händelse + år hoppas över, nya id `eN`,
   områdets spann behålls – och slutvalideras med `validateArea`.
5. **Spara:** `saveArea` (`src/data-content.js`) skriver hela dokumentet (`setDoc`).

**Eleven spelar händelserna** (#599, logiken i `src/timeline/tidsjakt-core.js`):
- **Tidsjakten** (spelläge `tidsjakt`, tänds av `areaContentFlags(area).timeline`):
  upp till 10 händelser per omgång, roterande urval (`questionRotation[area].tidsjakt`).
  Felpoäng = 1 per års avvikelse. Stjärnor ur snittavvikelsen mot en tolerans som
  följer spannet (`max(1, round(bredd/100))` år): ≤ tolerans ★★★, ≤ 5 × tolerans ★★,
  annars ★. Mynt som Quiz men med träffar (avvikelse ≤ tolerans), grind-skydd som
  övriga lägen. `progress[area].tidsjakt` = `{ completed, stars, bestScore = träffar,
  plays }`. Klass-EXP: minst 50 % träffar. Ingen topplista (vanlig träning).
- **Quiz:** samma `timeline` blandas in – i proportion till poolerna, minst 1 och högst
  3 per omgång (`questionRotation[area]["quiz-tidslinje"]`, quizets egen rotation är
  orörd). Svaras på tidslinjen; rätt = exakt år. Räknas i kategorin `fakta`.
  Kunskapsjakt, Fånga sanningar, Läsförståelse och äventyren läser bara `quiz[]` och
  får aldrig tidslinjefrågor.

**grade**: valfri årskurs på området (`"ak1"`–`"ak9"`), satt i innehålls-
formuläret (`src/teacher-content.js`). Fältet är **valfritt och bakåtkompatibelt**:
saknas det, eller är värdet okänt, räknas området som *ospecificerad* (`null`) och
inget går sönder. Normaliseras i [`src/grades.js`](../src/grades.js) (`normalizeGrade`
tål även tal och `"åk4"`-stavning). Används för att (1) sortera/filtrera område-
listan i lärarvyn och (2) styra AI-prompten (`buildAreaPrompt`) så språk, svårighets-
grad och exempel anpassas till årskursen – en styrning läraren kan sätta, inte tvingande.

**Text**: `{ id, title, body }`

**Quiz**: `{ id, question, options: string[], answerIndex, explanation, passage?, category? }`
– `answerIndex` är index (0-baserat) i `options` för rätt svar.
– `passage` är källtexten (3–5 meningar) som just den frågan bygger på. I
  läsförståelse-läget visas passagen i ett lugnt block ovanför frågan och byts per
  fråga. **Obligatorisk för läsförståelse:** eftersom samma `quiz`-lista används av
  både Quiz och Läsförståelse räknas en övning som läsförståelse så snart någon fråga
  har `passage` – och då kräver valideringen (`validate.js`) `passage` på *varje*
  fråga, så ingen fråga kan visas utan sin källtext. Ett rent quiz (ingen fråga har
  `passage`) påverkas inte. Övriga gamemodes ignorerar fältet.
– `category` (valfri, epic #444/#445) taggar vad frågan tränar: `"begrepp"`
  (Begreppsförståelse), `"fakta"` (Fakta) eller `"analys"` (Analys/resonemang).
  Nycklarna bor i `QUESTION_CATEGORY_KEYS` (`src/exercise-types.js`, bootgraf-säker),
  etiketter/ikoner/färger i `src/question-categories.js`. Valideringen normaliserar
  (versaler/etikett-stavning) och ger en **varning** (`res.warnings`, stoppar inte
  sparningen) för okända värden – fältet utelämnas då. Samma valfria fält finns på
  **Pair** (används när äventyren gör flervalsfrågor av par).

**ReadingText** (Ämnesläsning, #673) – fältet `readingTexts` på arbetsområdet, **inte** samma sak
som `texts` (faktatexter utan frågor) eller `quiz[].passage` (Pluggas Läsförståelse):
`{ id, title, level (ämnesnivå 1–3), textType ("fact"|"story"), body, questions: [{ id, question,
options: [4], answerIndex, category ("fakta"|"ordforstaelse"|"mellan_raderna"|"helhet_slutsats") }] }`
– Läsresans innehållskontrakt, så `renderReader` visar texten direkt. Validering i
`src/amneslasning/content.js` (Läsresans `validateText` med ämnesläsningens tal ur
`src/lasresan/config.js`): fel stoppar texten, ordantal/frågeantal/svarsposition/längdledtråd/
för få texter per nivå är varningar. Läraren skriver (Innehållsstudion: panelen "📖 Skapa
ämnestexter" och fliken Ämnesläsning), eleven läser – samma regel som resten av området.
Övningstypen heter `amneslasning`; ett område kan ha bara den (inga quiz/par).

**Borttaget (#531):** de gamla nivåtexterna (3 nivåer, #152, `{ id, title, levels: { 1: { body,
questions } … } }`) och Plugga-läget Läsuppdrag/`lastext` finns inte längre. Äldre dokument kan ha
kvar sådana poster i `readingTexts` – de känns igen på `levels` (`isLegacyReadingText`) och
ignoreras (valideras inte, visas inte, räknas inte som ämnestexter). Läsresan (#398) ersätter dem.

**Pair**: `{ id, term, definition, termImage?, defImage?, group? }` – används för para ihop / memory.

- `termImage` / `defImage` är **valfria** och pekar med en **nyckel** in i det inbyggda
  bildpaketet ([`src/pair-images.js`](../src/pair-images.js)). Nyckelformat: `"partier/<bokstav>"`
  (t.ex. `"partier/s"`, `"partier/sd"`, `"partier/kd"`). Se `listPairImageKeys()` för hela listan
  (riksdagens 8 partier: s, m, sd, c, v, kd, l, mp).
- Regel: varje sida (term/definition) måste ha **antingen text eller bild** (eller båda). `term`
  får alltså vara tom om `termImage` finns – och tvärtom för `definition`/`defImage`. Bilderna
  renderas som inline-SVG-brickor i Para ihop och Memory; bild↔text och bild↔bild fungerar båda.
- Okänd bildnyckel eller en sida helt utan innehåll ger ett tydligt valideringsfel.
- `group` är **valfri** (sträng): par med samma `group` visas aldrig samtidigt i en och samma
  spelomgång – Para ihop/Memory plockar slumpmässigt högst ett par per group innan urvalet
  begränsas till max 6. Använd den för ömsesidigt uteslutande varianter av samma sak (t.ex.
  ett bild-par och ett text-par för samma parti). Par utan `group` är opåverkade.

**Nyckel-namnrymd & fler bildpaket:** en bildnyckel har formen `"<paket>/<id>"`
(idag bara paketet `partier`, t.ex. `"partier/s"`). Mekaniken är **generell** – spelen
(Para ihop, Memory) och valideringen slår upp nyckeln via `resolvePairImage()` /
`isKnownPairImage()` i `pair-images.js` och bryr sig inte om vilket ämne eller moment
paret ligger i. Vill man lägga bildpar i ett annat moment/ämne (t.ex. kartor i geografi
eller symboler i religion) **lägger man bara till ett nytt paket i `pair-images.js`** med
sin egen prefix och sina nycklar – ingen ändring behövs i spelen, valideringen eller
lärar-UI:t (prompt-, innehålls- och hjälptexter listar nycklarna automatiskt via
`listPairImageKeys()`). Nya prefix ska vara korta och beskrivande (`partier`, `kartor`, …).

Exempel (`subjects/so/areas/vikingatiden`, förkortat):

```json
{
  "name": "Vikingatiden",
  "order": 1,
  "coverEmoji": "🛶",
  "description": "Lär dig om vikingarna – hur de levde, reste och trodde.",
  "grade": "ak4",
  "texts": [
    { "id": "vem-var-vikingarna", "title": "Vilka var vikingarna?", "body": "Vikingarna levde ..." }
  ],
  "quiz": [
    { "id": "q1", "question": "Ungefär när levde vikingarna?",
      "options": ["År 800–1050", "År 1500–1700", "År 0–200", "Idag"],
      "answerIndex": 0, "explanation": "Vikingatiden räknas från ca 800 till 1050.",
      "passage": "Vikingarna levde i Norden ungefär mellan år 800 och 1050." }
  ],
  "pairs": [
    { "id": "p1", "term": "Oden", "definition": "Gudarnas kung, gud för visdom och krig" }
  ]
}
```

---

## `students/{studentId}` – elevkonto

Inloggning sker via **Firebase Auth** (Email/Password), inte via Firestore. Efter
härdningen (se `docs/security-plan.md` + `docs/ADMIN.md`) finns **inget
`password`-fält** kvar i dokumentet – lösenorden bor i Firebase Auth. `uid` för
Auth-kontot är samma som `studentId` (kopplingen till `studentData` behålls).
Reglerna låter eleven läsa sitt eget dokument, läraren allt, och en **klasskamrat**
(samma klass) elevens namn/avatar till klassbyn – se `classIds` nedan.

| Fält       | Typ    | Beskrivning                                  |
| ---------- | ------ | -------------------------------------------- |
| `namn`     | string | Elevens namn (visas i appen)                 |
| `username` | string | Användarnamn, gemener (mappas till `username@elev.pluggportalen.local` vid login) |
| `avatarId` | string | Vald avatar (se `AVATARS` i `src/avatars.js`)|
| `classIds` | array\<string\> | **Denormaliserad** klasstillhörighet (klass-id:n). Speglar vilka `classes` som listar eleven i `studentIds`. Låter `firestore.rules` avgöra "samma klass" utan att loopa över `classes` → klassbyn får läsa klasskamraters `students`/`studentData`. Underhålls av `setClassStudents`/`deleteClass`; backfill: `admin/backfill-class-ids.mjs`. Saknas/tom ⇒ ingen kamratåtkomst. |

> `password` är **borttaget** efter migreringen (`admin/migrate-passwords.mjs`).
> Äldre dokument kan fortfarande ha ett kvarblivet `password`-fält tills
> migreringen körts – det tas bort då.

Exempel (`students/elev1`):

```json
{ "namn": "Astrid", "username": "elev1", "avatarId": "fox", "classIds": ["6a"] }
```

---

## `studentCredentials/{studentId}` – sparade elevlösenord (bara lärare)

Firebase Auth lagrar bara en hash, så lärarens klartextlösenord sparas här för
att läraren ska kunna se det igen ("Inloggning" på elevraden) och skriva ut
inloggningskort. **Läsbart och skrivbart bara av lärare**: admin läser och
skriver, ett årskurskonto läser bara sina elevers (`hasStudent`, #678); en elev
kan aldrig läsa något dokument här, inte ens sitt eget (regeltester:
`test/firestore-rules-student-credentials.test.js`).

| Fält        | Typ       | Beskrivning |
| ----------- | --------- | ----------- |
| `username`  | string    | Användarnamnet när lösenordet sparades (gemener) |
| `password`  | string?   | Klartextlösenord, ≥ 6 tecken. Saknas ⇒ "Lösenord okänt – sätt nytt" |
| `updatedAt` | timestamp | Senaste skrivning |

Skrivs av två Cloud Functions (Admin SDK): (1) `adminCreateStudent` när konton
skapas (`data.upsertStudent(null, …)`) och (2) `updateStudentLogin` när läraren byter användarnamn/
lösenord. Raderas av `data.deleteStudent`. Konton skapade före funktionen har
inget dokument.

### Cloud Function `adminCreateStudent` (callable, `europe-west1`)

`functions/student-login-anrop.js` + `functions/student-create-core.js`. Anrop
`{ namn, username, password, avatarId? }` från `src/data-student-login.js`, svar
`{ uid }`. Bara admin. Skapar Auth-kontot och sedan `students`, `studentData` och
`studentCredentials` i en batch (formen ur `klass-membership.js`, som importen).
Misslyckas batchen tas Auth-kontot bort igen. Klassen kopplas av klienten efteråt
(`setClassStudents`). Tester: `test/functions-student-create.test.mjs`.

### Cloud Function `updateStudentLogin` (callable, `europe-west1`)

`functions/student-login-anrop.js` + `functions/login-core.js`. Anrop `{ uid, username?, password? }`
från lärarsidan (`src/data-student-login.js`). Admin får byta allt; ett
årskurskonto bara lösenordet, och bara för elever i sina klasser (#678,
`functions/teacher-role.js`). Målet får inte vara ett lärarkonto. Validerar användarnamn
(trim/gemener, `^[a-z0-9._-]{3,40}$`, unikt i både `students` och Auth) och
lösenord (6–64 tecken). Skriver i EN Firestore-batch `students/{uid}.username`,
`classProjections/{klass}.members.{uid}.username` (bara klasser där eleven redan
har en post) och `studentCredentials/{uid}`, och uppdaterar sedan Auth (e-post
`username@elev.pluggportalen.local` + lösenord). Fallerar Auth återställs
Firestore-batchen. Fel: `permission-denied`, `invalid-argument`, `already-exists`,
`not-found`, `internal` – med svenska meddelanden som visas i dialogen.

---

## `teacherAccounts/{uid}` – lärarkonto (#677)

Ett dokument per lärare, med samma id som Auth-kontot. Rollen finns också i
custom claims (`teacher: true` + `admin: true`, eller `teacher: true` +
`role: "arskurs"`), men årskurskontots klasser och `active` läses ur dokumentet
(`get()` i reglerna, färsk läsning i Cloud Functions). En klassändring eller
avstängning gäller därför direkt, utan ny token.

| Fält          | Typ       | Beskrivning |
| ------------- | --------- | ----------- |
| `username`    | string    | Inloggningsnamn, t.ex. `arskurs4` (e-post `arskurs4@larare.pluggportalen.local` i Auth) |
| `displayName` | string    | Visningsnamn, t.ex. "Årskurs 4" |
| `role`        | `"admin"` \| `"arskurs"` | Rollen |
| `classIds`    | string[]  | Årskurskontots klasser (admin väljer). `[]` för admin. |
| `active`      | bool      | `false` = avstängt (Auth-kontot är också `disabled`) |
| `createdAt`   | timestamp | |
| `createdBy`   | string    | uid för admin som skapade kontot, eller `"migrering"` |
| `updatedAt`   | timestamp | |

- **Skrivs bara av servern:** Cloud Functions `adminCreateTeacher`,
  `adminUpdateTeacher`, `adminSetTeacherPassword`, `adminSetTeacherActive` och
  `adminDeleteTeacher` (`functions/teacher-accounts-core.js`), samt
  admin-skripten `admin/set-teacher-claim.mjs` och `admin/migrate-teacher-admins.mjs`.
  Reglerna tillåter också admin att skriva direkt.
- **Läses** av admin (fliken Lärarkonton) och av kontot självt (sitt eget dokument).
- Det sista aktiva adminkontot kan inte stängas av, nedgraderas eller raderas,
  och ingen kan ändra sin egen roll.
- Driftordningen och vad man gör vid utelåsning: `docs/ADMIN.md` §8.

---

## `studentData/{studentId}` – elevens speldata

| Fält         | Typ    | Beskrivning                                            |
| ------------ | ------ | ------------------------------------------------------ |
| `coins`      | number | Antal pluggcoins                                       |
| `xp`         | number | Kumulativt erfarenhets-XP. Nivån räknas fram ur detta (obegränsad, stigande kurva) – se `src/leveling.js`. Saknas fältet härleds ett startvärde ur `progress` (migrering). |
| `progress`   | map    | Framsteg: `{ [areaId]: { [gamemode]: {...} } }`        |
| `ownedItems` | array  | Id:n på köpta shop-saker (se `src/shop-items.js`). Binärt "äger minst ett" – single-kategorier (kläder, hus) och legacy. För **multi-saker** (möbler/dekor) står id:t kvar en gång här medan antalet räknas i `ownedCounts`. |
| `ownedCounts`| map    | `{ [itemId]: antal }` – hur många exemplar eleven äger av **multi-saker** (möbler/dekor, `isMultiItem`). Saknas ett id men finns i `ownedItems` räknas det som **1** (bakåtkompat). Köp via callablen `butikKop` (#854, `src/butik-core.js`); `ownedCount` i `src/klass-membership.js`. Vanliga djur (husdjur) räknas i stället per instans i `roomAnimals`. |
| `avatarItems`| array  | Id:n på klädsaker eleven bär på avataren (delmängd av `ownedItems`) |
| `roomAnimals`| array  | **Vanliga djuren** (köpbara promenerande djur, `src/data-animals.js`): `{ uid, id, pos:{x,y}, name, stowed }`. `id` = arten (shop-id, "hund"), `uid` = unik **instans** – eleven får äga **flera** av samma art. Legacy-poster utan `uid` använder art-id:t som uid. |
| `room`       | map    | **Grundrummet (rum 0)** – `{ placements: { [key]: { x, y } }, paletteId, window }` – `x`/`y` i **procent** (0–100) av rummet. `key` är ett sak-id ("soffa") för ett exemplar, eller `"<id>#<n>"` ("soffa#2") för **flera exemplar** av samma möbel/dekor (`itemIdFromKey` härleder sak-id:t). `paletteId` är elevens färgpalett för hus & väggar (`src/room-palettes.js`, default `"persika"`; golvet färgas aldrig om). `window` = fönstrets läge `{ x, y, removed }`. **Riktning (#699):** en placering kan även bära valfria `rot` (heltal 1–3: 1 = sidan, 2 = bakifrån, 3 = andra sidan) och `flip` (`true` = spegelvänd). Saknas fälten = framifrån och ovänd, precis som förr (0/false skrivs aldrig). `rot` gäller bara saker med extra vyer (`src/art-furniture-vyer*.js`), `flip` alla saker utom de med text (`text: true` i konsten) – annars ignoreras fälten vid ritning. Hjälpare i `src/art-items.js` (`itemRiktning`, `vridPlacering`, `riktningsFalt`). **`tre`** (#1009) = samma rum i 3D, med egna platser – se "Rummet i 3D" under Rum nedan. |
| `extraRooms` | map    | **Fler rum** (husuppgradering, `src/data-room.js`): map keyad på `"0"`,`"1"`,… där `"0"` = rum **#2**. Varje värde har samma form som `room` (`{ placements, paletteId, window }`). Antalet upplåsta extra rum = antal ägda rums-uppgraderingar (`rum-2`/`rum-3`/`rum-4` och de små `rum-litet-1..3` i `ownedItems`, se `roomUpgradeCount`). **Rumsstorleken** (#926) sparas inte: `getRooms(sd)[i].storlek` (`"normal"` \| `"litet"`) härleds ur vilket köp som låste upp rummet – se "Små rum" under Rum nedan. `getRooms(sd)` presenterar allt som en 0-indexerad lista `[rum0, rum1, …]` (rum → rooms[0], bakåtkompatibelt: saknas `extraRooms` funkar enrums-hus oförändrat). Rum 0:s `paletteId` är även husets **exteriör**-palett; extra rums palett rör bara det rummets väggar. Även `extraRooms.<n>.tre` (3D, #1009). |
| `garden`     | map    | **Trädgården** – köpta utomhussaker placerade runt huset i ute-vyn: `{ placements: { [key]: { x, y, scen?, rot?, flip? } } }`, `x`/`y` i **procent** (0–100) av scenen. `key` = sak-id ("trad") eller `"<id>#<n>"` för **flera exemplar** (kategori `tradgard`, se `MULTI_CATEGORIES`). `scen: "gard"` (#356) = saken står i **gårds-scenen** (baksidan, placerad via gård-vyns 🧰 Verktyg-låda); saknas fältet = framsidans ute-scen (**bakåtkompatibelt**). `rot`/`flip` (#699) = riktning som i `room.placements` (i dag bara `flip` för trädgårdssaker – ingen har extra vyer). Skilt från `room` (rör aldrig rummet). **Bakåtkompatibelt:** saknas fältet är trädgården tom. Ägande via `ownedItems`/`ownedCounts`; helpers `getGardenFrom`/`saveGarden` i `src/data-room.js`, rendering/placering i `src/varld-tradgard.js`. |
| `husSkalId`  | string/null | Aktivt husskal (byter husets exteriör); `null` = default-stugan |
| `husLast`    | bool   | `true` = huset är **låst**: en klasskamrats läs-vy (`src/pages-klasskamrat.js`) visar `🔒 Låst` i stället för rummet. Toggle i verktygsmenyn (`src/pages-varld.js`); delad hjälpare `isHouseLocked(studentData)` i `src/data-room.js`. Husets exteriör i byn påverkas inte. |
| `rumstid`    | map    | **Rumstid i 3D-rummet** (#1022, `src/rum3d/rumstid-spara.js`): `{ dag, anvant, snabb }`. `dag` = svensk dag "ÅÅÅÅ-MM-DD", `anvant` = sekunder eleven har varit i rummet den dagen, `snabb` = sekunder hen har räknat ihop i rutan (högst 300). En annan dag än i dag betyder 0 och 0. Skrivs av eleven, högst en gång i minuten och när hen lämnar rummet, och bara när alla klasser har `rumstid: true`. Mynten räknas inte in här: de läses ur `myntDag/{dag}` |
| `avatarId`   | string | Vald avatar (spegel av `students`). Köpbara avatarer (#694, `category: "avatar"`, katalogen i `src/avatars.js`) kräver att id:t finns i `ownedItems` – regeln `kopAvatarOk` |
| `avatarChosen` | bool | `true` när eleven själv valt grundavatar (styr avatarvalet vid första inloggning) |
| `readingLevel` | number | **Borttaget (#531).** Gamla läsnivån (1–3, #154). Skrivs inte längre i nya elevdokument; finns kvar i äldre dokument men ignoreras. Läsresans nivå är `lasresa.level`. |
| `pets`       | array  | Kläckbara husdjuren (mystery eggs) – se nedan. Eleven kan ha **flera** samtidigt |
| `appleCount` | number | Köpta men outlagda **äpplen** (matning). Se avsnittet om äpplen nedan |
| `floorApples`| array  | Äpplen som ligger på golvet i rummet: `{ id, x, y, room? }` (procent; `room` = rum-index ≥ 1, saknas = rum 1 – #698). Se nedan |
| `pet`        | map    | **Utfasad** singular-föregångare till `pets` – migreras till `pets[0]` vid första inläsningen (fältet lämnas kvar men ignoreras när `pets` finns) |
| `farm`       | map    | **Gården** (epic gård-expansion, #327): laggård, odlingsbädd, skörde-förråd och djurplaceringar – se avsnittet nedan. **Bakåtkompatibelt:** saknas fältet (alla äldre dokument) default-mergas det vid inläsning (`farmFromData` i `src/farm-core.js`) – ingen migrering behövs |
| `lasresa`    | map    | **Läsresan** (#399): `{ level, highStreak, lowStreak, worldId, stepInWorld, completedWorlds[], totalTexts, totalQuestions, totalCorrect, totalIncorrect, moneyEarned, seenTextIds[], catStats{kategori:{q,correct}}, currentTextId, currentStartedAt, lastTextId, updatedAt, pendingLevel, levelSetAt, levelSetBy }`. Läsresans **dolda** nivå (1–10) – helt skild från `readingLevel` (1–3). **Skala 1–10 (#519):** nivån lagras i `level10` (1–10) och väntande lärarnivå i `pendingLevel10` (1–10 eller null); `level`/`pendingLevel` är en SPEGEL i gammal skala 1–7 (ny − 3, klampad) för gamla cachade klienter. Saknas `level10` är datat gammalt och nivåerna flyttas +3 vid läsning (lat migrering, `src/lasresan/level-scale.js`). **Lärarstyrd nivå (#505):** `pendingLevel10` = lärarvald nivå som gäller efter elevens påbörjade text; `levelSetAt` (ms) + `levelSetBy: "teacher"` = senaste lärarbyte (brygga `src/data-lasresan-niva.js`). **Bakåtkompatibelt:** saknas fältet = ny elev (Skogen, steg 0, klassens startnivå eller nivå 4) via `normalizeLasresa` i `src/lasresan/progress.js`. Brygga: `src/data-lasresan.js`. Se [LASRESAN.md](LASRESAN.md). |
| `lasresaAttemptsFallback` | array | Läsresan: de senaste (max 30) försöken när skrivning till `lasresaAttempts` nekas (regeln ännu ej deployad). Samma form som ett försöksdokument. Läses av `listAttempts`. |
| `amneslasning` | map | **Ämnesläsning** (#671, `docs/UTVECKLINGSUPPDRAG_AMNESLASNING.md`): `{ areas: { [areaId]: { subjectId, read: { [textId]: { count, lastAt } }, currentTextId, currentStartedAt, totals } }, totals, updatedAt }` – läst-lista med tidpunkt (`count` = antal läsningar, styr omläsningstrappan för mynten) och påbörjad text per område. Ämnesläsningen har INGEN egen nivå: den läser och uppdaterar `lasresa`s dolda nivå + streaks (tak 7 uppåt, fritt nedåt) men rör aldrig resan (`worldId`, `stepInWorld`, `seenTextIds`, `currentTextId`, totaler). `totals` (#674, per område + för all ämnesläsning) = `{ totalTexts, totalQuestions, totalCorrect, totalIncorrect, moneyEarned, catStats }` (samma namn som `lasresa`), denormaliserade i textavslutets transaktion så att lärarvyerna (Läsresans källfilter, Per område) klarar sig med detta dokument. Kärna `src/amneslasning/`, brygga `src/data-amneslasning.js`. |
| `kcDonation` | string | Klasscentret (#500): `"<classId>/<donationId>"` för elevens senaste donation – skrivs i samma batch som myntavdraget så att ett avdrag bara kan betala EN donationspost (se Crowdfunding). Läses inte av appen. |
| `schack` | map | **Schack** (#779, `docs/SCHACK.md` §12.5): `{ datorPartier, aktivtParti, lektioner, pussel, pokaler }`. `datorPartier` = antal avslutade partier mot datorn – eleven ökar räknaren själv med en skrivning (`schack-moln.js` `datorPartiKlart`, fältväg + `increment(1)`). `aktivtParti` = serverns spärr "ett parti mot kompis åt gången" (partiId medan partiet pågår, `null` annars) – sätts och nollas av Cloud Functions i samma transaktion som partiet skapas/avslutas. Regeln `schackOk` tillåter bara nycklarna `datorPartier` (heltal, aldrig nedåt, högst +1 per skrivning), `aktivtParti` (oförändrad), `lektioner` och `pussel` (nedan). Lärare (årskurskonto) skriver det aldrig. Kompispartier räknas i `schackKlass.tabell`. **`lektioner`** (#790, `docs/SCHACK.md` §15) = guiden "Lär dig schack": `{ "1": 3, "2": 1, … }` – lektionsnummer 1–12 → bästa antal stjärnor 1–3. Eleven skriver EN fältväg (`schack.lektioner.<nr>`) när en lektion blir klar med ett bättre resultat (`lektionKlar`); `schackOk` kräver en map med högst 12 kända nycklar, heltal 1–3, och att en lektions stjärnor aldrig sänks eller tas bort. **`pussel`** (#791, `docs/SCHACK.md` §16) = pusslen: `{ ett: { losta, senast }, tva: { losta, senast } }` (Matt i ett / Matt i två drag) – `senast` = numret (1, 2, …) på det senast lösta nya pusslet i den statiska banken `src/schack/pussel/*.json`, `losta` = antal lösta nya pussel. Eleven skriver EN gång per nytt löst pussel (nummer > `senast`): fältvägarna `schack.pussel.<sort>.losta` (`increment(1)`) och `.senast` (= numret) i samma `updateDoc` (`pusselLost`); att göra om ett gammalt pussel skriver inget. Var eleven står (även efter "Hoppa över") ligger bara i `localStorage`. `schackOk` → `schackPusselOk`: bara `ett`/`tva`, var och en bara `losta`/`senast` (heltal), `losta` ökar med högst 1 och sjunker aldrig, `senast` sjunker aldrig, `losta ≤ senast ≤ 1000`, en sort tas aldrig bort. **`pokaler`** (#798, `docs/SCHACK.md` §18) = schackets pokaler `{ damen: ms }` ("Damens besegrare", första vinsten mot Damen) – **bara Cloud Functions** skriver den, i samma transaktion som mynten och kvittot `schackMynt/{uid}`; `schackOk` nekar varje klientändring (`!('pokaler' in d)`). Huset ritar pokalen ur den (ingen extra läsning). |
| `matTugg` | map | **Dekormatens tuggsteg** (#925): `{ "<rätt-id>": 1 \| 2 \| 3 }` – hur många fjärdedelar av rätten som är uppätna (1 = 3/4 kvar, 2 = 1/2, 3 = 1/4). Saknas id:t = hel. Se "Dekormat" under Shop nedan. Saknas fältet = inget är uppätet. Delas av 2D- och 3D-rummet. |
| `brakdrake` | map | **Bråkresans drake i huset** (#706/#714): `{ id, level, name, pos, stowed, room }` – servern skapar den vid kläckningen och håller `level`/`name` aktuella; eleven skriver bara placeringen (`pos`, `room`, `stowed` – reglerna nekar resten, #750). Se "Bråkresan" nedan. Saknas = ingen kläckt drake. |

### `studentData/{studentId}/lasresaAttempts/{autoId}` – Läsresan-försök (#399)

Ett dokument per **färdig** text (skrivs i samma transaktion som `studentData.lasresa`
av `completeText` i `src/data-lasresan.js`):

| Fält | Typ | Beskrivning |
| ---- | --- | ----------- |
| `textId`, `title`, `textType`, `textLevel` | string/number | Vilken text (id enligt innehållskontraktet, t.ex. `lr-n3-bollen-som-forsvann`) |
| `levelScale` | number | `10` = `textLevel` är på skalan 1–10 (#519). Saknas = gammalt försök; `listAttempts` normaliserar det (nivå ur text-id, annars `textLevel` + 3) |
| `studentId` | string | Eleven |
| `startedAt`, `completedAt` | number | ms sedan epoch |
| `totalQuestions`, `correct`, `incorrect`, `percentage` | number | Resultat |
| `earnedMoney` | number | Pluggcoins för texten (3/rätt, lagda på `coins` via `addCoins`) |
| `perQuestion` | array | `[{ qid, category, chosen, correct }]` |
| `perCategory` | map | `{ kategori: { q, correct } }` |
| `source` | string | `"amnesläsning"` = försök från Ämnesläsningen (#671). **Saknas = Läsresan** (alla gamla försök) |
| `subjectId`, `areaId`, `amnesLevel`, `readNumber` | string/number | Bara Ämnesläsning: område, textens ämnesnivå 1–3 och vilken läsning av texten (1 = första). `textLevel` = textens motsvarande läsnivå (ämnesnivå 1/2/3 → 2/4/6), `earnedMoney` = 5/rätt × omläsningstrappan |

Regel: läs/skriv för eleven själv eller lärare (striktare läsning än `studentData`).
⚠️ Kräver `firebase deploy --only firestore:rules`. Innan dess faller skrivningen
tillbaka till `studentData.lasresaAttemptsFallback`.

### Ekvationsresan (#618) – `ekvationsresa/progress` + `ekvationsresaAttempts/{taskId}`

Se `docs/EKVATIONSRESAN.md` §5 (fälten, transaktionen, mynt-idempotensen). Läsning:
eleven själv + lärare. Försöket är create-only med uppgiftens id som dokument-id.
⚠️ Kräver `firebase deploy --only firestore:rules` – ingen fallback i `studentData`.

### Bråkresan (#706, epic #705) – `brakresa/state`, `brakresaRounds`, `brakresaRewards`, `brakresaHunts`

Spec: [`docs/BRAKRESAN-SPEC.md`](BRAKRESAN-SPEC.md) §13 "Logiska dataobjekt", integrationen i
[`docs/BRAKRESAN.md`](BRAKRESAN.md). **Allt nedan skrivs bara av Cloud Functions** (Admin SDK,
#708 C / #715 J). Klienten läser: eleven sitt eget, läraren egna elever (`hasStudent`), inga
klasskamrater. Reglerna nekar all klientskrivning (`test/firestore-rules-brakresan.test.js`).
⚠️ Kräver `firebase deploy --only firestore:rules` + functions.

Värden `{ n, d }` är reducerade rationella tal (`src/brakresan/math/rational.js`). Tider är
Firestore-`Timestamp` satta av servern. Händelse-id och datum är dokument-id, så unikheten
(en stjärna per ordinal, en uppmuntran per utmaning, en jakt per dag) vilar på dokumentets
existens i transaktionen – inte på klienten.

#### `studentData/{id}/brakresa/state` – elevens progress (ETT dokument per elev)

Lärarens klassöversikt och matris läser bara detta dokument per elev (§12/#231: inga 50
frågor per elev). Servern uppdaterar det i samma transaktion som svaret/avslutet/jakten.

| Fält | Typ | Beskrivning |
| ---- | --- | ----------- |
| `schema` | int | `1` |
| `totalStars` | int 0–150 | Summan av `challenges.*.stars`. Draknivån härleds ur den (`dragonLevel`, `schema/regler.js`). |
| `mastered` | int 0–50 | Antal utmaningar med `stars == 3` |
| `challenges` | map | `{ "03": ChallengeProgress }` – bara utmaningar eleven rört |
| `encouragementCoins` | int 0–500 | Utbetalda uppmuntransmynt totalt (10 per utmaning, högst en gång) |
| `totals` | map | `{ roundsCompleted, roundsAborted, firstCorrect, firstTotal, helpBefore, helpAfter }` – samma räknare som per utmaning, summerade |
| `dragon` | map/null | `null` som ägg (0–9 stjärnor). Vid kläckningen (första transaktionen som når 10): `{ id, hatchedAt, levelShown, name }`. `name` = standardnamnet "Bråkis" (eller ett namn som redan stod i `studentData.brakdrake.name`); byts med `brakresaRenameDragon` (#713) som skriver samma namn i `studentData.brakdrake.name`. `id` = personligt drak-id (`"drake-" + uid`), `levelShown` = högsta nivå vars kläcknings-/evolutionsanimation visats (H/I sätter den via servern, så en avbruten animation visas igen men ger aldrig ny drake) |
| `hunts` | map | `{ count, coins, lastDate, lastAmount }` – summerat ur BEKRÄFTADE jaktposter i samma transaktion som posten (J #715); `lastAmount` = fyndet `lastDate`, så panelen visar dagens fynd utan extra läsning |
| `lastActivityAt` | timestamp | Senaste sparade spelaktivitet (svar, avslut, avbrott, jakt) – inte en öppnad sida |
| `updatedAt` | timestamp | |

**ChallengeProgress** (`challenges["03"]`):

| Fält | Typ | Beskrivning |
| ---- | --- | ----------- |
| `stars` | int 0–3 | Tilldelade stjärnor. Höjs bara i serverns transaktion, med `brakresaRewards/stjarna-03-<ordinal>` |
| `starRounds` | list | Omgångs-id per stjärna (index = ordinal − 1) |
| `encouragementPaid` | bool | Uppmuntransmynt utbetalt för utmaningen (aldrig igen, aldrig efter bemästring) |
| `activeRoundId` | string/null | Elevens enda aktiva omgång i utmaningen (§11: högst en) |
| `activeAnswered` | int 0–10 | Bedömda uppgifter i den aktiva omgången (listans "4/10 svarade") |
| `roundsCompleted`, `roundsAborted` | int | Avslutade (alla tio bedömda) resp. uttryckligt avbrutna omgångar |
| `firstCorrect`, `firstTotal` | int | Rätta resp. alla FÖRSTA bedömningar, även i ofullständiga omgångar (§12 träffsäkerhet) |
| `helpBefore`, `helpAfter` | int | Bedömda uppgifter där hjälp öppnats före första kontroll / efter ett fel |
| `best`, `last` | int 0–10/null | Bästa och senaste avslutade resultat |
| `lastAt` | timestamp | Senaste aktivitet i utmaningen |

Status i listan (Inte påbörjad / Pågående omgång / Tränar / 1–2 av 3 stjärnor / Bemästrad)
räknas ur posten med `challengeStatus` (`schema/regler.js`) – den lagras inte.

#### `studentData/{id}/brakresaRounds/{roundId}` – omgång

`roundId` väljs av servern (slump, `^[A-Za-z0-9]{12,40}$`). Skapas av `brakresaStartRound`
med tio färdiga uppgifter; omladdning läser samma dokument (§5 återupptagning).

| Fält | Typ | Beskrivning |
| ---- | --- | ----------- |
| `schema` | int | `1` |
| `roundId`, `studentId`, `challengeId` | string | |
| `mode` | string | `"elev"` eller `"repetition"` (utmaningen hade 3 stjärnor vid start). Lärarens testläge sparas ALDRIG. Belöningsbeslutet tas ändå med färska stjärnor vid avslutet (§13 samtidighet) |
| `version` | int | Generatorversionen omgången byggdes med |
| `status` | string | `"aktiv"` → `"avslutad"` (alla tio bedömda, belöning avgjord) eller `"avbruten"` (uttryckligt "Avsluta omgången", ingen belöning) |
| `tasks` | list(10) | `publicTask(task)` (`schema/uppgift.js`) – uppgiften UTAN facit: id, prompt, view, answer, help, role |
| `answers` | list(10) | TaskAnswer per index (nedan), skapas tomma vid start |
| `answeredCount`, `correctCount` | int 0–10 | Antal första bedömningar resp. rätta – härledda ur `answers[*].first` |
| `startedAt`, `finishedAt`, `updatedAt` | timestamp | `finishedAt` sätts vid avslutad/avbruten |
| `reward` | map/null | Vid avslut: `{ kind: "stjarna"|"uppmuntran"|"ingen"|"repetition", eventId, coins, starOrdinal, stars, totalStars, levelBefore, levelAfter, hatched, coinsAfter }` – hela utfallet. Omförsök av avslutet svarar detta – betalar aldrig igen. `coins` = 0 om bokföringen redan fanns |
| `cores` | list(10) | Uppgifternas kärnor – skrivs FÖRST när omgången är avslutad/avbruten (de kan avslöja facit). Nästa omgång undviker kärnorna i de senaste tre omgångarna (`planRound` avoidCores) |

**TaskAnswer** (`answers[i]`):

| Fält | Typ | Beskrivning |
| ---- | --- | ----------- |
| `index` | int 0–9 | |
| `first` | map/null | Första GILTIGA svaret – låst när det satts: `{ answer, correct, reason, message, at }`. `answer` = elevens svar som skickat (JSON, inga arrayer i arrayer). Ett inmatningsfel (`status: "invalid"`) sparas inte |
| `helpBefore` | list | Hjälpsteg som öppnats före första kontroll (`"orientering"`, `"princip"`, `"modellering"`, `"atergang"`) |
| `helpAfter` | list | Hjälpsteg efter ett fel |
| `rework` | list ≤ 5 | Bearbetning efter fel `{ answer, correct, message, at, attemptId? }` – ändrar ALDRIG poängen. `attemptId` = klientens id för försöket (omförsök sparas inte två gånger) |
| `reveal` | map/null | Skrivs när `first` sätts: `revealTask(task)` = `{ display, feedback, review }` (facit som text, återkoppling, genomgång). Lärarhistoriken visar uppgiften ur `tasks[i]` + detta, med omgångens version |

#### `brakresaSecrets/{roundId}` – facit (bara servern)

`{ studentId, challengeId, version, seed, plan: [{ index, role, params, core, source }], tasks:
[task × 10], createdAt }` – hela uppgifterna med `key`, `feedback`, `review`. Rättningen läser
de SPARADE uppgifterna, så en ändrad generator påverkar aldrig en gammal aktiv omgång (§13).
Ingen klient läser dokumentet, inte ens admin.

#### `studentData/{id}/brakresaRewards/{eventId}` – belöningsbokföring

Dokument-id = unikt händelse-id (`schema/regler.js`): `stjarna-03-1` … `stjarna-03-3`,
`uppmuntran-03`, `jakt-2026-10-14`. Servern skapar dokumentet och ökar `studentData.coins`
med `FieldValue.increment(amount)` i SAMMA transaktion; finns dokumentet redan betalas inget
(idempotent omförsök, dubbelklick, två flikar).

| Fält | Typ | Beskrivning |
| ---- | --- | ----------- |
| `eventId`, `type` | string | `type` = `"stjarna"`, `"uppmuntran"` eller `"jakt"` |
| `studentId` | string | Mottagaren |
| `amount` | int | 40, 10 respektive 1–200 |
| `challengeId`, `starOrdinal`, `roundId` | | Stjärna/uppmuntran |
| `huntDate` | string | Jakt |
| `coinsAfter` | int | Saldot efter utbetalningen (valutareferens för läraren/felsökning) |
| `createdAt` | timestamp | |

#### `studentData/{id}/brakresaHunts/{datum}` – daglig guldjakt (#715)

Dokument-id = svensk kalenderdag `ÅÅÅÅ-MM-DD` ur SERVERNS klocka (`stockholmDate`). En post per
elev och dag, skapad i samma transaktion som `brakresaRewards/jakt-<datum>` och myntet.

| Fält | Typ | Beskrivning |
| ---- | --- | ----------- |
| `huntId`, `date` | string | = dokument-id |
| `studentId`, `dragonId` | string | |
| `startedAt` | timestamp | Serverns tid |
| `level`, `max` | int | Draknivå vid start och dagens maxbelopp (`huntMax`) |
| `amount` | int | Fyndet 1–`max`, likformigt med `node:crypto` |
| `rewardEventId` | string | `jakt-<datum>` |
| `status` | string | `"bekraftad"` |

#### `studentData.brakdrake` – draken i huset (I #714)

Draken bor INTE i `roomAnimals`: `saveAnimalPositions`/`saveAnimalName` skriver om hela listan ur
`animalsFromData`, som hoppar över arter som inte är shop-djur – en drakpost där skulle tyst
försvinna. Eget fält i stället, med samma namnregler (`cleanPetName`) och placeringsmönster:
`{ id, level, name, pos: { x, y }, stowed, room }`. Servern skapar fältet vid kläckningen (`id` =
`state.dragon.id`) och uppdaterar `level` i samma transaktion som stjärnan som ändrar nivån
(cachad nivå så att klasskamrater som besöker huset ser rätt stadium utan att läsa `state`).
Eleven skriver `pos`, `stowed`, `room` (som övriga husdjur): `pos` = fötternas punkt i procent av
rummet, `room` = rummets index (0 = Rum 1, saknas/utanför huset = Rum 1), `stowed` = vilar i
"Mina djur". Saknas `pos` står draken mitt på golvet (#714); `name` sätts av servern vid kläckningen och byts via `brakresaRenameDragon` (servern rensar texten, #713). Reglerna (`brakdrakeOk`, #750)
nekar eleven att skapa eller ta bort fältet och att ändra något utom `pos`, `stowed`, `room` –
Bråkresan och jakten utgår ändå alltid från `state`.

#### `brakresaRecommendations/{recId}` – lärarens rekommendationer (K #716)

| Fält | Typ | Beskrivning |
| ---- | --- | ----------- |
| `teacherId` | string | Skaparen (= `request.auth.uid`) |
| `classId` / `studentId` | string/null | EXAKT ett av dem. Klassrekommendationen gäller klassens elever enligt `classes/{id}.studentIds`, även senare tillkomna |
| `challengeIds` | list | 1–50 id ur `"01"`–`"50"` |
| `comment` | string/null | ≤ 200 tecken, visas som text (aldrig HTML) |
| `active` | bool | `true` vid skapande; avslutas med `active: false` + `endedAt` |
| `createdAt`, `endedAt` | timestamp | |

Eleven hämtar med `where("studentId", "==", uid)` och `where("classId", "==", klass)` (+
`where("active", "==", true)`); läraren med `where("classId", "==", …)` per egen klass.

### `studentData.pets[]` – kläckbara husdjuren

Varje äggköp i shoppen lägger till ett nytt objekt i listan. Husdjuren **bor i
Mitt rum** (`#/elev/rum`): ägget ruvar/kläcks där och djuret matas/döps via
rumsvyn. Tidsstämplar är **millisekunder** (`Date.now()`); kläckning och
tillväxt räknas ut **vid inläsning** – ingen bakgrundsprocess. Husdjuret kan
aldrig dö.

| Fält          | Typ         | Beskrivning                                              |
| ------------- | ----------- | -------------------------------------------------------- |
| `id`          | string      | Stabilt slump-id för djuret (sätts vid köp/migrering)    |
| `name`        | string/null | Elevens eget namn på djuret (max 16 tecken); `null` = odöpt |
| `pos`         | map         | `{ x, y }` – position i **procent** (0–100) av rumsscenen |
| `eggBoughtAt` | number      | När ägget köptes (ms). Kläcks ~3 dagar senare            |
| `hasHeatLamp` | bool        | Värmelampa köpt → ägget kläcks på **halva** tiden        |
| `eggSpecies`  | string      | *(valfri, #695/#912)* Valt djur för Halloween-pumpaägget (`HW_SPECIES`, t.ex. `"spokis"`) eller julklappsägget (`JUL_SPECIES`, t.ex. `"renis"`; båda i `src/art-pets-creatures.js`) – ägget kläcks till just den arten |
| `speciesId`   | string/null | Art vid kläckning: `eggSpecies` om satt, annars slumpad sprite-art (se `src/art-pets-creatures.js`) |
| `hatchedAt`   | number/null | När ägget kläcktes (ms); `null` = ruvar fortfarande      |
| `stage`       | number      | Tillväxtsteg 1–3 (0 = okläckt ägg). Härleds ur `feedCount` |
| `feedCount`   | number      | Antal **uppätna äpplen** totalt (styr steget: ≥10 → steg 2, ≥20 → steg 3) |
| `lastFedAt`   | number/null | När djuret senast åt ett äpple (ms)                     |

```json
{
  "eggBoughtAt": 1756700000000, "hasHeatLamp": true,
  "speciesId": "blomp", "hatchedAt": 1756830000000,
  "stage": 2, "feedCount": 12, "lastFedAt": 1757000000000
}
```

### Matning via äpplen (`studentData.appleCount` + `studentData.floorApples[]`)

Matning sker genom att köpa **äpplen** (förbrukningsvara, ~5 mynt) i shoppen,
lägga ut dem på golvet i Mitt rum och låta djuren gå dit och äta. Ingen
gratis-matning finns kvar – tillväxten drivs helt av uppätna äpplen (10 per steg).

| Fält                    | Typ    | Beskrivning                                                     |
| ----------------------- | ------ | -------------------------------------------------------------- |
| `appleCount`            | number | Köpta men **outlagda** äpplen. köpet (`butikKop`) ökar, `placeApple` minskar |
| `floorApples[]`         | array  | Äpplen som ligger på golvet: `{ id, x, y, room? }` (x/y i procent av rumsscenen). `room` (#698) = rummets index när maten ligger i Rum 2 eller senare; saknas = rum 1 (som förut). Maten ritas och lockar **bara djur i samma rum** |

Flöde (allt i transaktioner, `src/data-pet.js`): köpet (`butikKop` på servern, #854)
drar mynt och ökar `appleCount`; `placeApple(x, y)` flyttar ett äpple → `floorApples`; när ett
hungrigt (icke-fullvuxet) djur når fram i promenad-AI:ns **seek-läge**
(`src/rum-promenad.js`) tar `eatApple(petId, appleId)` bort äpplet och ökar
djurets `feedCount`. Äpplet är en `mat`-kategori-vara i `src/shop-items.js`
(`consumable: true`) och hamnar därför aldrig i `ownedItems`.

### `studentData.farm` – gården

**Gården är gömd (#1027)** medan `GARDEN_SYNS` i `src/gard-syns.js` är `false`. Den förblir gömd: det blir
ingen gård i 3D. Fälten ligger kvar och raderas inte. Då skriver appen bara
`trivsel`, `lastFedAt`, `lastGiftAt` och `name` på djuren, och `inventoryHarvest.crop_berries` när eleven ger ett magiskt bär.

Gård-expansionens tillstånd (epic trädgård/gård, grundlagd i #327). All ren
tillståndslogik (validering, tillväxt, skörd, placeringar) ligger browser-fritt
i [`src/farm-core.js`](../src/farm-core.js) (enhetstestad, `test/farm-core.test.js`);
Firestore-skrivningarna (transaktioner + dot-path-updates) i systermodulen
[`src/data-farm.js`](../src/data-farm.js), re-exporterad via `data.js`.

| Fält               | Typ    | Beskrivning                                                       |
| ------------------ | ------ | ----------------------------------------------------------------- |
| `barnLevel`        | number | Laggårdens nivå (**1–3**). Sparat fält – se designbeslutet nedan. Styr antal djurplatser i ladan: `FARM_BARN_PLACES_PER_LEVEL` (2/4/8, `farm-core.js`) och – utan valt skin – laggårdens fasad/interiör (`art-gard.js`) |
| `barnSkin`         | string \| null | Laggårdens **utseende** (#353), skilt från nivån: id i `LADA_SKINS`-registret (`art-lada-skins.js`) = shop-id (kategori `hus`, `barnSkin:true`, köps till `ownedItems` som husskalen). `null` (default) = klassiska nivå-fasaden. Rent kosmetiskt – kapaciteten styrs alltid av `barnLevel`. Väljs i gårds-vyns "🛖 Ny lada" (`varld-lada-skin.js`) via `setBarnSkin` (`data-farm.js`); okänt id faller tillbaka på nivå-fasaden vid rendering |
| `gardenTier`       | number | Odlingsbäddens nivå (**1–3**). Styr antal odlings-slots: `FARM_SLOTS_PER_TIER` (2/4/8 per #333, tabell i `farm-core.js`) och bäddens utseende (enkel bädd → dubbel låda → växthus) |
| `gardenSlots`      | array  | Planterade grödor: `{ slotIndex, cropId, growthStage, plantedAt }`. `slotIndex` 0-baserat `< slotCountForTier(gardenTier)`; `growthStage` **0–3** (0 = nysådd, 3 = `FARM_MAX_GROWTH_STAGE` = färdigvuxen → skördbar); `plantedAt` ms (`Date.now()`). Tomma slots har ingen post |
| `inventoryHarvest` | map    | Skörde-förrådet: `{ [cropId]: antal }` (t.ex. `{ "crop_carrot": 3 }`). Alltid ≥ 1 – noll-poster städas bort vid skrivning |
| `placedAnimals`    | array  | Djur placerade **utanför rum 1**: `{ petId, location: "paddock"\|"barn"\|"room:N" }`. `petId` = djurets instans-id (`pets[].id`, `roomAnimals[].uid` eller `farm.animals[].uid`). **Djur i alla rum (#698):** `"room:N"` = husets rum med index N (0-baserat som `getRooms`, alltså `"room:1"` = Rum 2, N ≤ 15). Rum 1 (`"room"`/`"room:0"`) är default-hemmet och **sparas aldrig** som post – ett djur utan post bor i rum 1, precis som förut (bakåtkompatibelt, ingen migrering). Har huset färre rum än det sparade visas djuret i rum 1 (`homeRoomFor`, `farm-core.js`). Mystery-djur och vanliga djur kan bara bo i rummen; hage/lada gäller bondgårdsdjuren. Flyttas i "Mina djur" (Rum 1/Rum 2 … i flerrums-hus) eller genom att dra djuret till en rums-dörr |
| `animals`          | array  | **Bondgårdsdjuren** (häst/ko/gris, #330): `{ uid, id, name, pos, trivsel, lastFedAt, lastGiftAt }`. `id` = arten (shop-id `animal_horse` …), `uid` = unik instans. `trivsel` **0–100** (default 80); **effektiv** trivsel beräknas vid läsning (`trivselNow`: −10/helt dygn sedan `lastFedAt`, golv 0). Matning (#332): rätt gröda (`FODER_FOR`) ur `inventoryHarvest` ger **+25 trivsel dagens första matning** (`feedFarmAnimal`); `trivsel ≥ 60` → daglig gåva (+`FARM_GIFT_COINS` mynt, `claimFarmAnimalGift`, gate:ad per kalenderdag via `lastGiftAt`) |

**Designbeslut – nivåer som fält, inte härledda:** rummen härleder antal rum ur
ägda shop-saker (`roomUpgradeCount` i `src/shop-items.js`); för gården sparas
`barnLevel`/`gardenTier` i stället som **egna fält** (enligt spec). Skälen:
uppgraderingarna är sekventiella nivåer på **en** byggnad (inte separata saker
man äger), och kommande odlings-/uppgraderings-issues kan då höja nivån i samma
transaktion som coins dras utan att blanda in shop-katalogen.
**Uppgraderings-issuen (#333) följer modellen så här**: uppgraderingarna finns
som shop-KORT (`farmUpgrade`/`upgradeLevel` i `shop-items.js` – rent köp-UI),
men köpet går via callablen `butikKop` (#854, `src/butik-core.js`) som drar coins **och** höjer
`farm.gardenTier`/`farm.barnLevel` i EN transaktion; **inget skrivs i
`ownedItems`** – shoppen härleder "Köpt"/låst ur nivå-fältet. Nivåerna köps i
ordning (bara `nuvarande + 1` accepteras) och kan aldrig sänkas – planterade
slots hamnar aldrig utanför bädden, och `setPlacementIn` stoppar fler djur i
ladan än `barnPlaceCountForLevel(barnLevel)` tillåter.

Flöde (allt i transaktioner, `src/data-farm.js`): `plantCrop(slotIndex, cropId)`
sår i en tom slot (stage 0); `advanceCropGrowth(slotIndex)` stegar tillväxten
(klamras vid 3 – vem/vad som driver tillväxten bestäms i odlings-issuen);
`harvestCrop(slotIndex)` tömmer en **färdigvuxen** slot och lägger grödan i
`inventoryHarvest`; `adjustHarvestInventory(cropId, delta)` förbrukar/justerar
förrådet (aldrig under 0); `setAnimalPlacement(petId, location)` flyttar ett
djur mellan rum/hage/laggård. Säkerhetsregler: `farm` ligger i `studentData`
som redan är self-writable – **inga regeländringar behövs**.

`progress`-resultat per gamemode: `{ completed, bestScore, stars, plays, lastPlayed, cat? }`.
`bestScore` är elevens bästa i just det området och läget: `saveProgress` behåller det högsta av det gamla och
det nya. Lärarens klassvy visar det ("bästa … p"). För `havshoppet` är det den längsta sträckan i en omgång i
området. Rekordet i spelet är ett annat värde: gemensamt för läxan och alla områden, bara i webbläsaren (#984).
`plays` (antal avklarade körningar) summeras per elev till `plays` i klass-
projektionens members-entry (`playsTotal`, #498 – Klasscentrets statistiktavla).
Samma members-entry har sedan #807 `ovat` (`"YYYY-MM-DD"`, lokal tid) = dagen eleven senast fick en
övning godkänd (`awardExercise`, följer med samma skrivning) – lärarens Hem räknar "Övat den här veckan" och
"inte övat på 2 veckor" ur det (en läsning per klass, [`LARARSIDAN_HEM_LASNINGAR.md`](LARARSIDAN_HEM_LASNINGAR.md)).
`gamemode` är en sträng, förslagsvis `"quiz"`, `"lasforstaelse"`, `"para"`.

`cat` (valfri, #445) = rätt/totalt per frågekategori, **ackumulerat** över alla
körningar: `{ "fakta": { "r": 7, "t": 9 }, "begrepp": { "r": 2, "t": 3 } }`. Skrivs av
`saveProgress` (adderar sessionens räkning till den sparade) när en övning slutförs i
Quiz, Läsförståelse, Kunskapsjakt eller ett äventyr. Quiz/Läsförståelse räknar varje
unik fråga en gång (första svaret), Kunskapsjakt och äventyr varje svar. Frågor utan
kategori räknas inte. Saknas fältet (gammal data) gäller stjärnor per läge som
fallback. Läs-API: `summarizeStudent` / `summarizeClass` i `src/plugga-stats.js`.
Påverkar inte stjärnor, coins eller XP. Inga regeländringar (`studentData` är self-writable).

Exempel (`studentData/elev1`):

```json
{
  "coins": 40,
  "xp": 130,
  "progress": {
    "vikingatiden": {
      "quiz": { "completed": true, "bestScore": 4, "stars": 2, "lastPlayed": "<timestamp>" }
    }
  },
  "ownedItems": ["keps", "sang", "hund"],
  "avatarItems": ["keps"],
  "room": { "placements": { "sang": { "x": 30, "y": 70 }, "hund": { "x": 60, "y": 80 } } },
  "avatarId": "fox"
}
```

---

## `classes/{classId}` – klass

Lärarens gruppering av elever, t.ex. "6A". Används som grund för att senare
tilldela uppgifter per klass. Elevlistan ligger som en **array (`studentIds`)
direkt på klassdokumentet** – enklast för den här appen (en handfull klasser
med ~30 elever styck läses/skrivs i ett dokument, och en elev kan finnas i
flera klasser utan extra kopplingsdata).

| Fält         | Typ            | Beskrivning                                   |
| ------------ | -------------- | --------------------------------------------- |
| `name`          | string                | Klassens namn, t.ex. "6A"                     |
| `order`         | number                | Sorteringsordning i listor (valfritt)         |
| `createdAt`     | timestamp             | När klassen skapades (`serverTimestamp`)      |
| `studentIds`    | array\<string\>       | Id:n på eleverna i klassen (pekar på `students`)|
| `assignedAreas` | array\<Assignment\>   | Aktiva/tilldelade arbetsområden (valfritt, se nedan) |
| `lock`          | ClassLock             | Fokusläge (#436): klassen låst till ETT mål till ett klockslag (valfritt, se nedan) |
| `schema`        | ClassSchema           | Veckoschema (#900): klassens lektioner (dag, tid, ämne) – under en lektion ser eleverna bara lektionens ämne (valfritt, se nedan) |
| `rumstid`       | bool                  | Rumstid (#1022): `true` = klockan går i elevernas 3D-rum. Saknas fältet, eller är det något annat än `true`, är läget av. Går eleven i flera klasser gäller klockan bara om **alla** klasserna har `true`. Skrivs av lärare med klassen (#1023), läsbart för klassen. |
| `hiddenModules` / `enabledModules` | array\<string\> | Moduler som döljs (#412) respektive opt-in-moduler som slås på (#605) för hela klassen. `enabledModules` får också innehålla `"matchdagen"` (#876, hela klassen). |
| `matchdagenInst` | map | Matchdagen (#876): klassens frågeinställningar, samma form som `matchdagenInst/{uid}` nedan (med `updatedAt`/`updatedBy`). Gäller elever utan egna. Läsbart för klassen, skrivs av lärare med klassen (Elever → Anpassningar per elev → Hela klassen). Saknas = "Samma som Plugga" (#899), utan synliga områden med frågor multiplikationstabellerna 0–10. |
| `elevModuler`   | map uid → array\<string\> | Moduler per ELEV (#867): `{ [uid]: ["matchdagen"] }` – modulen syns för de listade eleverna (`perElev` i `STUDENT_MODULES`). Högst 100 elever, bara klassens `studentIds` som nycklar, i dag bara listan `["matchdagen"]`. Läsbart för klassen (elevens meny), skrivs av lärare med klassen (Elever → Anpassningar per elev). En elev utan modul har ingen nyckel. Se [MATCHDAGEN.md](MATCHDAGEN.md). |
| `lasresaStartLevel10` | int 1–10      | Läsresans startnivå (#505, skala 1–10 i #519) för klassens elever som INTE börjat Läsresan (saknar `studentData.lasresa`) och nya elever. Saknas = 4. Påverkar inte elever som är igång. Bara lärare skriver (regeln validerar heltal 1–10; ⚠️ rules-deploy). Se [LASRESAN.md](LASRESAN.md). |
| `lasresaStartLevel` | int 1–7           | SPEGEL av startnivån i gammal skala (ny − 3, klampad 1–7) för gamla cachade klienter. Skrivs alltid tillsammans med `lasresaStartLevel10`. Finns bara detta fält är värdet gammalt och tolkas +3 (gammal 3 → 6). |

**Assignment**: `{ subjectId, areaId }` – pekar på ett `subjects/{subjectId}/areas/{areaId}`.

`assignedAreas` styr elevens Plugga-vy: läraren väljer vilka arbetsområden som
är **aktiva nu** för klassen. Har klassen en icke-tom lista ser eleverna i
klassen **bara** de områdena; är listan tom eller saknas (eller tillhör eleven
ingen klass) ser eleverna **hela** biblioteket (bakåtkompatibelt – aldrig en tom
sida).

**ClassLock** (#436, fokusläge): `{ mal: { typ, id?, namn? }, till, doljOvrigt, efter? }`.
`mal.typ` är en utbyggbar enum: `"omrade"` eller en låsbar moduls id
(`"prov"`, `"lasresan"`, `"mattematchen"`, `"hittaratt"`, `"ekvationsresan"`, `"brakresan"` – härledd ur
modulregistret, #734, se `docs/FOKUSLAGE.md`); för `"omrade"` är
`id` = `"<subjectId>/<areaId>"` och `namn` områdets visningsnamn; för `"prov"`
(#740) är `id` provtillfällets id (krävs, > 2 tecken) och `namn` provets namn –
sätts bara av "Kör i klass"/"Öppna" och tas bort när provet stängs. `till` = sluttid
i epoch-ms (klockslaget läraren valde). Under låset når eleverna bara målet –
övriga Plugga-områden och alla andra inlärningsmoduler är spärrade även via
direktlänk. `doljOvrigt: true` döljer **allt** utom målet
(hus/värld, shop, profil). Saknat fält eller `till` passerad = inget lås. Elevens
klient bevakar klass-dokumentet live (onSnapshot) och jämför `till` mot en
server-korrigerad klocka, så "Lås upp nu" och klockslaget slår igenom utan
omladdning. Reglerna kräver att ett nytt/ändrat lås har `till` framåt och högst
24 h bort (mot `request.time`). Logik: `src/class-lock.js`, persistens:
`src/data-class-lock.js`, lärar-UI: `src/teacher-class-lock.js`.
`efter` (#788, bara provlås) = `{ lage: "prov" | "ovning" | "klass" | "egna", moduler? }`:
vad en elev som **lämnat in** provet får göra medan låset gäller resten av klassen
(`moduler` bara i `"egna"`). Saknas = `"prov"` (stanna på provsidan, som förr).
Samma val sparas som förval på tillfället (`provTillfallen/{t}.fokus.efter`).

**ClassSchema** (#900, veckoschema, [VECKOSCHEMA.md](VECKOSCHEMA.md)):
`{ pa, lektioner: [{ id, dag, start, slut, amne }], koppling, updatedAt, updatedBy }`.
`pa` = kryssrutan "Aktivera veckoschemat" (saknas = av – planeringen ligger kvar).
`lektioner` (högst 60): `id` kort slumpat id (1–20 tecken `A–Z a–z 0–9 _ -`), `dag` 1–5
(måndag–fredag), `start`/`slut` `"HH:MM"` i svensk tid (Europe/Stockholm) med `start < slut`
(start räknas med, slut inte), `amne` = ett `subjects/{id}` (≤ 100 tecken). Samma varje
vecka; lektioner samma dag överlappar inte (klienten nekar). `koppling` = `{ [nyckel]:
subjectId | null }` – vilket ämne en inlärningsmodul hör till; nycklarna är registrets
moduler med `amnesTips` (`lasresan`, `mattematchen`, `hittaratt`, `ekvationsresan`,
`brakresan`, `schack` – alltid `null`) och `"matchdagen:tabeller"`. En saknad nyckel gissas
ur ämnenas namn. `updatedAt` = serverns tid, `updatedBy` = läraren. Ett ämne som inte längre
finns gör lektionen overksam. Läsbart för klassen (elevens klient bevakar redan
klassdokumentet – 0 nya läsningar), skrivs av lärare med klassen (`hasClass`); reglerna
prövar formen, taket 60 och kopplingen – lektionernas innehåll prövar klienten
(`normalizeSchema` släpper en ogiltig lektion; uttrycksgränsen 1000). Logik:
`src/klass-schema.js` (+ `klass-schema-tid.js`). Fokuslåset går alltid före schemat.

Exempel (`classes/6a`):

```json
{
  "name": "6A", "order": 1, "createdAt": "<timestamp>",
  "studentIds": ["elev1", "elev2"],
  "assignedAreas": [{ "subjectId": "so", "areaId": "demokrati" }]
}
```

> **OBS – två liknande begrepp i lärar-UI:t:** `#/larare/admin/klasser` (Admin → Klasser,
> HANTERA klasser – den här collectionen) skiljer sig från `#/larare/klassen/hur`
> (Klassen → Hur går det?, framstegen, som är läs-endast).

---

## `classProjects/{classId}` – gemensamma klassprojekt (#331)

Klassen donerar **tillsammans** pluggcoins till byns gemensamma ytor
(stadshus, skola, park på bykartan). Samma dokument-mönster som
`classProjections` (#231): **ett förberäknat dokument per klass** – hela
klassens insamlingsläge läses i en enda `getDoc` (O(1), aldrig ett dokument
per elev; jfr Firestore-kvot-incidenten 2026-09-09).

> **Status: framtidssäkring.** Endast schema + regler + data-scaffold finns
> (#331). Bybyggnads-rendering och doneringsknapp i UI byggs i nästa epic –
> ingen UI-kod anropar detta ännu.

| Fält       | Typ | Beskrivning |
| ---------- | --- | ----------- |
| `projects` | map | Keyad på **byggnads-id** (t.ex. `"stadshus"`, `"skola"`, `"park"`) → ett projekt-objekt (nedan). Saknat dokument/fält = inga projekt startade (bakåtkompatibelt). |

Varje projekt (`projects.{buildingId}`):

| Fält            | Typ    | Beskrivning |
| --------------- | ------ | ----------- |
| `goalAmount`    | number | Målbelopp i coins (positivt heltal). |
| `collected`     | number | Insamlat hittills. Projektet är **fullfinansierat** när `collected ≥ goalAmount` (härlett via `isProjectFunded` – ingen status-flagga att hålla i synk). |
| `contributions` | map    | `{ [studentId]: antal }` – per-elev-bidrag (ackumulerande). |
| `createdAt`     | number \| null | När projektet startades (ms, `Date.now()`). |

Exempel (`classProjects/6a`):

```json
{
  "projects": {
    "stadshus": {
      "goalAmount": 500, "collected": 90,
      "contributions": { "elev1": 40, "elev2": 50 },
      "createdAt": 1758200000000
    }
  }
}
```

**Skrivmodell (borttagen i #854, ingen anropare):** en donation gick i **en transaktion**
(`donateToClassProject` i `src/data-classes.js`):
läser elevens `studentData` + klassens `classProjects`-dokument, kontrollerar
täckning och att projektet inte är fullt, drar coins och ökar `collected` +
`contributions.{studentId}` atomiskt. Överdonation nekas (inga coins in i ett
stängt/fullt projekt). Ren normalisering/övergångslogik ligger Firebase-fritt
i [`src/class-projection-entries.js`](../src/class-projection-entries.js)
(`normalizeClassProject(s)`, `applyProjectDonation`, `isProjectFunded` –
enhetstestade i `test/class-projects.test.js`).

**Säkerhetsregler:** speglar `classProjections` – läsning för klassen och lärare,
skrivning för **klassmedlem** (`request.auth.uid ∈ classes/{classId}.studentIds`)
eller lärare (`isClassMember` i `firestore.rules`; regeltester i
`test/firestore-rules-class-docs.test.js`).
**⚠️ Reglerna är live först efter `firebase deploy --only firestore:rules`**
(separat från Pages-deployen).

---

## Matchdagen (#866–, epic Matchdagen)

Spec `docs/UTVECKLINGSUPPDRAG_MATCHDAGEN.md`; arkitekturen i [`docs/MATCHDAGEN.md`](MATCHDAGEN.md).
Åtkomsten ligger på klassen: `classes/{classId}.enabledModules` (hela klassen, #876) och `.elevModuler` (per elev),
ovan. Klassens inställningar: `classes/{classId}.matchdagenInst`.

### `matchdagenInst/{uid}` – lärarens inställningar per elev (#867)

| Fält | Typ | Beskrivning |
| --- | --- | --- |
| `omraden` | array\<string\> ≤ 60 | Plugga-områden som frågekälla, `"<subjectId>/<areaId>"` (quiz + par; quiz med passage bara när `lastext`) |
| `tabeller` | array\<int 0–10\> | Multiplikationstabeller |
| `rakna` | array\<string\> ≤ 60 | Räkna-områden (område med `generator`), `"<subjectId>/<areaId>"` |
| `svarssatt` | `"flerval"` \| `"skriv"` | Standard flerval; skriv själv där källan stödjer det |
| `klocka` | 0 \| 30 \| 60 | Sekunder per fråga, 0 = av (standard) |
| `lugnt` | bool | Lugnt läge: färre effekter, ingen publik, inga skakningar, dämpat ljud |
| `paus` | 0 \| 30 \| 45 \| 60 | Minuter till "Bra jobbat! Dags för en paus.", 0 = av (standard 60) |
| `foljPlugga` | bool (valfri) | #899 "Samma som Plugga": `omraden`/`rakna` ignoreras och källorna räknas fram ur elevens synliga områden (`assignedAreas`, tom = hela biblioteket). Saknas = false (gamla inställningar). Källorna är alltid de valda ∩ de synliga – `docs/MATCHDAGEN.md` §24 |
| `lastext` | bool (valfri) | #905 "Visa lästext till frågorna": Plugga-frågor med en kort lästext (`quiz[].passage`) används, med texten ovanför frågan. Saknas = true. Av = bara frågor utan lästext (som före #905) – `docs/MATCHDAGEN.md` §26 |
| `updatedAt`, `updatedBy` | timestamp, string | Serverns tid och lärarens uid (reglerna kräver båda) |

Skrivs av lärare med `hasStudent(uid)` i samma batch som klassens `elevModuler`
(`src/matchdagen/md-inst-data.js`), läses av läraren och av eleven själv (EN getDoc när
Matchdagen öppnas). Saknat dokument = klassens inställningar, annars "Samma som Plugga" och utan synliga
områden med frågor multiplikationstabellerna 0–10 (#876/#899, `md-inst.js effektivInst`); läraren kan radera det ("Följ klassens inställningar"). Formen och
standardvärdena: `src/matchdagen/md-inst.js`. ⚠️ rules-deploy.

### `matchdagen/{uid}` – elevens karriär (#869)

Skrivs av eleven själv (`src/matchdagen/md-data.js`), EN gång per match (i samma batch som
matchen), när klubben skapas eller döps om och (#871) efter varje köp, byte och träningsläger
(`sparaTrupp`, EN skrivning). Formen: `src/matchdagen/delat/md-sasong.js`
(`nyKarriar`, `matchKlar`, `nySasong`). Läses EN gång när Matchdagen öppnas, inga lyssnare.

| Fält | Typ | Beskrivning |
| --- | --- | --- |
| `version` | int | Formens version (1) |
| `klubb` | `{ namn, farg, legendStjarnor }` | Lagnamn 1–24 tecken, tröjfärg `#rrggbb` (en av 8), `legendStjarnor` = guldstjärnorna på klubbmärket (#873): 0 för en ny klubb, +1 för varje legendklubb – är fältet med i en ändrad klubb godtar reglerna bara det sparade värdet, eller +1 när `klubbhistorik` växer; fältet kan utelämnas (= 0, bara nedåt – Testern F3) |
| `div` | int 0–7 | Divisionen, 0 = Division 6 … 7 = Superligan. Går bara uppåt, en division per vunnet kval (#870) – utom när en legendklubb startar om i Division 6 (#873) |
| `sasong` | int | Säsongens nummer, börjar på 1 |
| `kassa` | number | Klubbkassan – spelets egen valuta, inga pluggmynt. Växer med matcherna, minskar med köpen (#871) |
| `trupp` | array, exakt 7 | Startelvan i fast ordning (MV, FÖR, FÖR, MIT, MIT, ANF, ANF): `{ id, namn, pos: "MV"\|"FÖR"\|"MIT"\|"ANF", nr, st: 1–5, xp: 0–99, grundpelare?, kapten? }` – namnen är färdiga. En köpt spelare (#871) har id `k…` och ingen `grundpelare`/`kapten` |
| `reserver` | array ≤ 5 | #871: ersatta grundpelare (och köpta som byts ut) – samma form som `trupp`; kan bytas in igen |
| `marknad` | array ≤ 6 | #871: spelarna till salu som rader `"id\|namn\|pos\|nr\|st"` (st 2–5, otränade; appen gör om dem till objekt, `md-trupp.js marknadFranDok`), nya efter varje match (tom i en ny klubb) |
| `lager` | string | #871: det senast använda träningslägret, `"säsong-omgång"` eller `"säsong-k"` (före kvalet); med `"-p"` efter (`"1-3-p"`) är lägret påbörjat men inte klart (docs/MATCHDAGEN.md §15.1). Saknas tills första lägret |
| `liga` | map | `lag: [{ id, namn?, farg?, styrka? }]` (vårt lag är `{ id: "oss" }`, namnet ur `klubb`), `schema: ["a:b\|c:d\|e:f", …]` (en sträng per omgång – Firestore tillåter inga listor i listor), `tabell: { [id]: { s, v, o, f, gm, im, p } }`, `omg` (spelade omgångar) |
| `kval` | map \| null | #870: ligavinnaren under Superligan – `{ div, sasong, mot: { namn, farg, styrka }, spelad, vann?, oss?, dem?, straffar?: [vi, de] }`. `null` när ingen kvalmatch väntar eller har spelats (ny säsong) |
| `pokaler` | array ≤ 300 | #872: rader `"typ\|namn\|säsong\|ÅÅÅÅ-MM-DD"` (appen gör om dem till `{ typ, namn, sasong, datum }`, `md-sasong.js pokalerFranDok`; äldre dokument kan ha objekten kvar tills listan ändras) – ligavinst (`typ` "liga"): "Vinnare Division 6"; uppflyttning (`typ` "kval", #870): "Kvalade upp till Division 5"; Silverpokalen (`typ` "cup", #872); mästare i Superligan (`typ` "superliga", #873 – äldre dokument har "liga\|Vinnare Superligan", som skåpet räknar som Superligan); Mästarcupen (`typ` "mastarcup", #873). Följer med till en legendklubb |
| `cup` | string | #872: Silverpokalen den här säsongen, `"säsong-spelade"` (`"3-2"`), `"-u"` efter = utslagna i den rundan (`"3-2-u"`), `"säsong-4"` = vunnen. Saknas eller annan säsong = ingen runda spelad (docs/MATCHDAGEN.md §16.1) |
| `rekord` | string | #872: rekorden som EN rad, `"mm5.3\|ms30.2\|ss6-0.3\|sv12.4\|lt\|os\|ar85.2\|sm2.1\|nu…"` (värde.säsong; tomt = inget rekord) + den här säsongens löpande tal (`nu`) – `md-rekord.js`, docs/MATCHDAGEN.md §16.2 |
| `summa` | map | `matcher, v, o, f, gjorda, inslappta, fragor, ratt, spelminuter, perKalla: { [källnyckel]: { fragor, ratt, namn? } }` (≤ 150 källor; träningslägrets frågor under `traning`, #871) |
| `senaste` | array ≤ 20 | De 20 senaste matcherna `{ id, datum, mot, oss, dem, ratt, fragor, sasong, omg?, typ?, straffar? }` – Statistik utan att läsa `matcher` (`typ` "kval" och `straffar` [vi, de] för kvalet, #870) |
| `sasonger` | array ≤ 200 | `{ sasong, div, plac, lag, kval? }` per avslutad säsong – `kval` "upp" \| "kvar" efter ett spelat kval (#870) |
| `dagar` | map ≤ 70 | `"ÅÅÅÅ-MM-DD" → { m, sek, fragor, ratt }` – lärarens speltid 7 dagar och veckolinje |
| `senast` | timestamp | Serverns tid vid varje skrivning |
| `mastarcup` | string \| null | #873: Mästarcupen, `"säsong-spelade"` – `"13-0"` = inbjudna säsong 13 (sätts när Superligan vinns säsongen före), `"13-2"` = två rundor vunna, `"-u"` efter = utslagna i den rundan, `"säsong-3"` = vunnen. `null` i en legendklubb; saknas, `null` eller en annan säsong = inte inbjudna (docs/MATCHDAGEN.md §17.2) |
| `klubbhistorik` | array ≤ 50 | #873: de gamla klubbarna, en rad per legendklubb `"namn\|#färg\|från-till\|liga.kval.cup.superliga.mastarcup"` (`"Blixtarna IF\|#2f6fe8\|1-13\|2.3.1.1.1"` – säsongerna och antalet pokaler av varje sort), högst 4 000 tecken. Växer bara med exakt en rad, när en legendklubb startar (`md-legend.js`, docs/MATCHDAGEN.md §17.3). Saknas tills första legendklubben |
| `inbordes` | map | #874: de inbördes vänskapsmötena `{ [motståndarUid]: { v, o, f, namn } }` (vinster, oavgjorda, förluster sett från eleven, motståndarlagets namn ≤ 24 tecken). **Bara servern skriver** (`FieldValue.increment` när en vänskapsmatch slutar, samtidigt som `kassa` ökar); reglerna nekar en ändring från klienten, appen skickar fältet oförändrat när hela dokumentet skrivs. Saknas tills första vänskapsmatchen |

Läraren med `hasStudent(uid)` läser och får bara sätta `klubb.namn` = "Pluggporten FC"
(Återställ lagnamn). Typisk storlek: ~2 kB för en ny klubb; med alla tak fyllda ~61 kB
(+ ~1 kB med 5 reserver och 6 till salu, #871; spec: ≤ 200 kB – reglerna håller det inte för strängarna i
ligans lag, `senaste` och `sasonger`, där ett dokument skrivet förbi appen kan nå 1 MiB; `pokaler`, `cup` och `rekord`
prövas med reguljära uttryck sedan #872; `mastarcup` och `klubbhistorik` likaså sedan #873; MATCHDAGEN.md §10). ⚠️ rules-deploy.

### `matchdagen/{uid}/matcher/{matchId}` – en spelad match (#869)

`matchId` = `s{säsong}-d{div}-o{omgång}-{tid i bas 36}`, för kvalet `s{säsong}-d{div}-kval-{tid}` (#870), Silverpokalen `…-cup{runda}-{tid}` (#872), Mästarcupen `…-mc{runda}-{tid}` (#873). Skapas EN gång (bara `create`) i
samma batch som karriären; ingen ändring, radering bara av admin.

| Fält | Typ | Beskrivning |
| --- | --- | --- |
| `datum` | timestamp | Serverns tid |
| `sasong`, `div`, `omg` | int | Var i karriären |
| `typ` | `"liga"` \| `"kval"` (#870) \| `"cup"` (#872) \| `"mastarcup"` (#873) \| `"vanskap"` | Kvalet har ingen `omg`; `div` är divisionen det spelades från. En cupmatch har `omg` = rundan 1–4, en match i Mästarcupen `omg` = rundan 1–3 |
| `mot`, `oss`, `dem` | string, int, int | Motståndarens namn och resultatet |
| `mal` | array ≤ 80 | `{ min, lag }` |
| `stat` | map ≤ 20 | Matchens statistik (spec §3.6, utan `perKalla`) |
| `fragor`, `ratt`, `sekunder` | int | Frågor, rätt svar (`ratt ≤ fragor`), speltid |
| `perKalla` | map ≤ 70 | `{ [källnyckel]: { fragor, ratt } }` |
| `straffar` | array, 2 | #870: `[vi, de]` efter en straffläggning (oavgjort kval eller cupmatch, #872) – två heltal 0–40 |

Läses av eleven (Statistik → klick på en match: EN läsning) och av läraren (historiken:
de 20 senaste, läses först vid klick på eleven).

En vänskapsmatch (#874, `typ: "vanskap"`, id = matchens `mdVanskap`-id) skrivs av **servern** i båda elevernas
`matcher` när den slutar – samma fält (utan `sasong`-omgång och straffar); den räknas inte in i `summa`, `senaste` eller
`dagar` (ligan påverkas inte).

### Vänskapsmatcherna (#874) – `mdLobby`, `mdVanskap`, `mdVanskapElev`

**Allt skrivs av Cloud Functions** (`mdUtmana`, `mdSvara`, `mdFraga`, `mdSvar`, `mdTick`, `mdGeUpp`); ingen klient skriver
(reglerna nekar). Tider i epoch-ms ur serverns klocka. Hela beskrivningen: [`MATCHDAGEN.md`](MATCHDAGEN.md) §18.

| Dokument | Fält | Läses av |
| --- | --- | --- |
| `mdLobby/{classId}` | `utmaningar: { [id]: { fran, franNamn, franLag, till, sedan } }` (2 minuter), `matcher: { [matchId]: { a, b, aNamn, bNamn, aLag, bLag, start } }` (pågående) | klassens elever med Matchdagen (`onSnapshot` medan fliken Vänskap är öppen), läraren med klassen |
| `mdVanskap/{matchId}` | `classId`, `a`, `b`, `spelare`, `namn: { a, b }`, `tid: { a, b }` (sekunder per läge), `status` (`pagar`/`slut`/`avbruten`), `V` (motorns tillstånd, `md-vanskap.js`), `h` (senaste händelsen), `fas: { nr, start }`, `halvtid: { start, redo: { a, b } } \| null`, `resultat: { vinnare, walkover, stallning, kassa } \| null`, `skapad`, `uppdaterad` | de två spelarna (`onSnapshot`), läraren |
| `mdVanskap/{id}/privat/{uid}` | `classId`, `sida`, `fas`, `roll` (`anf`/`forsv`), `val`, `fraga` (utan facit), `kalla`, `svar: { ratt, facit, tidenUte? } \| null`, `aktiv` | eleven själv, läraren |
| `mdVanskap/{id}/facit/{uid}` | `classId`, `sida`, `bank: [{ pub, kalla, r }]` (36 frågor med rättningen) | läraren |
| `mdVanskapElev/{uid}` | `aktiv` (matchId \| null – en vänskapsmatch åt gången), `dag` (`"ÅÅÅÅ-MM-DD"`, Stockholm), `antal` (spelade i dag – de 3 första ger pengar) | eleven själv, läraren |

Ingen städning: en avslutad match ligger kvar (~10–20 kB med banken). ⚠️ DEPLOY: rules → functions → webben.

### `mdTopplista/skolan` – topplistan per årskurs (#880)

Skrivs bara av Cloud Functions (`mdTopplista`, schemalagd varje timme – docs/MATCHDAGEN.md §21); lärare läser.

| Fält | Typ | Beskrivning |
| --- | --- | --- |
| `version` | int | 1 |
| `byggd` | timestamp | när listan byggdes |
| `arskurser` | map | `"3"`, `"4"` … `"ovriga"` → lista ≤ 8 rader `{ uid, n (namn ≤ 40), lag (≤ 24), f (#rrggbb), k (klass ≤ 20), d (bästa division 0–7), ls (legendstjärnor), v (vinster), gm, im (mål), m (matcher), plats (1–5) }` |
| `antal` | map | årskurs → antal elever med (rimlig) karriär på listan |

---

## Schack – elev mot elev (#779, epic #773)

Spec `docs/UTVECKLINGSUPPDRAG_SCHACK.md` §6; hela beskrivningen med callables, felkoder,
klient-API och kvotbudget i [`docs/SCHACK.md`](SCHACK.md) §12. **Allt skrivs av Cloud
Functions** (`schackVanta`, `schackGaMed`, `schackDrag` …); ingen klient skriver i någon
av samlingarna (reglerna nekar även admin). Alla tider är **epoch-ms från serverns klocka**.

### `schackKlass/{classId}` – lobbyn, pågående partier och topplistan

EN doc per klass som klassens elever (`isClassMember`) och läraren med klassen
(`hasClass`) lyssnar på (en `onSnapshot`, bara på schacksidan). Skapas av första anropet.

| Fält | Typ | Beskrivning |
| --- | --- | --- |
| `vantar` | map | `{ [uid]: { namn, klocka: null\|5\|10\|15, sedan } }` – elever som väntar på motståndare. Utgången efter 10 min (`sedan`); servern filtrerar vid varje skrivning, klienten vid visning. |
| `utmaningar` | map | `{ [utmaningId]: { fran, franNamn, till, klocka, sedan } }` – utgången efter 2 min. En utmaning per utmanare. |
| `partier` | map | `{ [partiId]: { vit, svart, vitNamn, svartNamn, klocka, start } }` – **bara pågående**; posten tas bort i samma transaktion som partiet avslutas. En elev finns i högst en post – och i högst ett parti över alla klasser (`studentData.schack.aktivtParti`). |
| `tabell` | map | `{ [uid]: { poang, vinster, forluster, remier, partier } }` – topplistan (§8): start 1000, Elo-lik med låg K, golv 800. Bara kompispartier; avbrutna partier räknas inte. Läraren nollställer via `schackLarareTopplista`. Eleven ser bara topp 5 plus en egen rad (poäng och plats) när hen står utanför (#816, filtreras i klienten); läraren ser hela. |
| `dold` | bool | `true` = läraren har dolt topplistan för eleverna (2B visar den inte). |

### `schackPartier/{partiId}` – ett parti

Läses av de två spelarna och läraren med klassen (`hasClass(classId)`; lärarens fråga
filtrerar på `classId`). Andra elever i klassen läser det **inte**. Ett saknat dokument får
varje riktigt konto hämta (tomt svar – lyssnaren ger `null`).

| Fält | Typ | Beskrivning |
| --- | --- | --- |
| `classId`, `vit`, `svart`, `vitNamn`, `svartNamn` | string | klassen och spelarna (uid + namn ur `classProjections`) |
| `fen` | string | ställningen efter senaste draget |
| `drag` | array\<string\> | draglistan i SAN (`["e4", "e5", "Nf3", …]`); servern spelar upp hela listan med chess.js för varje nytt drag (trefaldig upprepning) |
| `tur` | `"w"\|"b"` | vems tur |
| `status` | `"pagar"\|"slut"` | |
| `resultat` | `null\|"1-0"\|"0-1"\|"½-½"` | `null` medan partiet pågår och vid `avbrutet` |
| `orsak` | `null\|"matt"\|"patt"\|"remi"\|"gav-upp"\|"tid"\|"lamnade"\|"avbrutet"` | `remi` = trefaldig/50 drag/för lite material eller accepterat erbjudande; `lamnade` = motståndaren krävde vinst efter 5 min utan drag (utan klocka); `avbrutet` = läraren eller 24 h utan drag |
| `klocka` | map/null | `{ minuter, vitMs, svartMs, senastDragAt }` – tiden kvar **efter senaste draget**; den på tur har dessutom förbrukat `nu − senastDragAt`. Fryses vid slutet. `null` = ingen klocka. |
| `remiErbjudenAv` | uid/null | väntande remierbjudande; tas bort av nästa drag |
| `senastDragAt` | number | ms, senaste draget (eller starten) – även utan klocka (5-minutersregeln §7.3, 24 h-städningen) |
| `skapad`, `uppdaterad` | number | ms |

### `schackMynt/{uid}` – kvittot för schackets pluggmynt (#798)

Bara Cloud Functions skriver (`schackDatorVinst`, `schackLektionMynt`, `schackPusselMynt` – `functions/schack-mynt.js`):
EN transaktion läser kvittot och betalar bara om nyckeln saknas – nyckeln, `total`, `studentData.coins`
(+ pokalen) skrivs tillsammans. Eleven läser sitt eget (EN läsning per besök på schacksidan, bockarna), läraren
med eleven läser det; ingen klient skriver (`allow write: if false`).

| Fält | Typ | Beskrivning |
| --- | --- | --- |
| `dator` | map | `{ bonden, springaren, tornet, damen: ms }` – nivåer där första vinsten betalats (200/400/500/500) |
| `lektioner` | map | `{ "1".."12": ms }` – lektioner i "Lär dig schack" som betalats (5 var) |
| `pussel` | map | `{ "<sort>-<Lichess-id>": ms }` – t.ex. `"tva-HiVCC"`; pussel som betalats (5 var) |
| `pokaler` | map | `{ damen: ms }` – samma tid som `studentData.schack.pokaler` |
| `total` | int | summan som betalats ut (`increment`) |
| `uppdaterad` | number | ms |
| `senastFel` | number | ms – senaste NEKADE datorpartiet; nästa `schackDatorVinst` inom 30 s nekas (`resource-exhausted`) |

## Mattematchen & Live (#456/#457)

Spec: [spec-mattematchen-live.md](spec-mattematchen-live.md). Två produkter med
**separata tävlingsresultat** som delar samma multiplikationsmotor:

| Lager | Modul |
| ----- | ----- |
| Frågegenerator 0–10 (shuffle-bag, ingen direkt upprepning/spegel) | `src/mult/generator.js` |
| Snabb svarskomponent (ENTER-flöde, autofokus, rätt/fel) | `src/mult/fast-answer.js` + `.css` |
| Unikt försöks-id per visad fråga | `src/mult/attempt-id.js` |
| Live gameMode-registry + inbyggda lägen | `src/live/game-modes.js`, `src/live/modes/` |
| Svar → exakt batch som reglerna godtar | `src/tavling/answer-writes.js` |
| MM elevlogik: period-läge, Topp 25, Klasskamp, egen statistik (ren) | `src/tavling/mm-core.js` |
| MM elevsida `#/elev/mattematchen` (#458) – dynamisk, menylänk bara under aktiv period | `src/tavling/page-mattematchen.js`, `mm-watch.js`, `mm-data.js`, `mm-panels.js` |
| MM lärarflik `#/larare/mattematchen` (#459) – skapa/styr/följ/historik/nollställ, `?id=` = detaljvy | `src/tavling/teacher-mattematchen.js`, `teacher-mm-detail.js`, `teacher-mm-form.js`, `teacher-mm-results.js` |
| MM lärarlogik (ren): formulär, kontroller per läge, historik-`result`, klasstabell | `src/tavling/mm-teacher-core.js` |
| MM lärarens Firestore-lager (skriv + nollställ + klass-statistik + träningstotal) | `src/tavling/mm-teacher-data.js` |
| Statistik → Mattematchen (klass × period → tabell → elevdetalj per tabell 0–10) | `src/tavling/teacher-mm-stats.js` (+ `mm-larare.css`) |

Demo: `preview/preview-mult-snabb.html`. Tester: `test/mult-generator.test.js`,
`test/live-game-modes.test.js`, `test/firestore-rules-mattematchen-live.test.js`,
`test/mm-core.test.js`, `test/firestore-rules-mattematchen-elev.test.js`,
`test/mm-teacher-core.test.js`, `test/firestore-rules-mattematchen-larare.test.js`.
Elevsidan mot emulatorn: `admin/qa-mattematchen-seed.mjs` + `admin/qa-emulator-proxy.mjs`;
lärarsidan: kör därefter `admin/qa-mattematchen-larare-seed.mjs` (qalarare / lilla123 – endast emulator).

**Lärarsidan (#459):** "Avsluta" (och första öppningen av en tävling vars tid
tagit slut av sig själv, `archiveIfEnded`) skriver `status: "finished"` +
`result` = `{ savedAt, winner, winnerClass, winnerClasses[], top, classes, students
[{uid,name,classId,correct,incorrect}], totals, tables[0–10] }` (≤ 2000 elever).
`winnerClasses` (#495) = alla klasser på delad förstaplats (samma poäng/elev,
> 0 rätt); `winnerClass` = den första av dem (visningen). Efter skrivningen
delar samma lärarklient ut Klasscentrets pokal `mm-klasskamp` (se Pokaler).
Underdokumenten ligger kvar → elevdetaljen per tabell går att öppna i efterhand.
Klasstabellen läser `studentStats where documentId() in [klassens elever]` (30 per
fråga). "Totalt i multiplikation" = två `count()` på `collectionGroup("answers")`
(uid, uid+isCorrect) – **kräver index-deploy** (`firestore.indexes.json`:
collection-group-fält `answers.uid` + sammansatt `uid,isCorrect`); utan index
visar elevdetaljen bara "inte tillgänglig".

**Elevens synlighet (#458):** `mm-watch.js` håller EN onSnapshot-fråga på klassernas
egna kopior, `mattematchKlass where classId in [elevens klasser] and status in
["active", "stopped"]` (enkelfälts-index) + timer till nästa `startAt`/`endAt` →
menylänken 🧮 visas/döljs automatiskt. En avslutad tävling försvinner ur svaret.
Eleven läser aldrig `mathCompetitions/{cid}`: dokumentet bär alla klassers id och,
efter avslut, `result`. Listan 🏆 är klassens Topp 25 ("Din klass"); Topp 25 för alla
klasser och Klasskampen visas när `MELLAN_KLASSER` (`src/gamemode-visibility.js`)
är på.

```
mathCompetitions/{cid}                               ← MathCompetition (lärare)
mathCompetitions/{cid}/answers/{attemptId}           ← ett svar (create-only)
mathCompetitions/{cid}/liveAnswers/{attemptId}       ← ett Live-svar som räknats in (#847, create-only)
mathCompetitions/{cid}/studentStats/{uid}            ← PRIVAT elevstatistik (cache)
mathCompetitions/{cid}/scores/{uid}                  ← klassens topplistepost (Topp 25)
mathCompetitions/{cid}/classCounters/{classId}_{n}   ← shardad klassräknare (Klasskamp)
studentData/{uid}/mmMynt/{dag}                       ← MM-sidans pluggmynt: dagsräknare (#846)
mattematchKlass/{cid}_{classId}                      ← klassens kopia av tävlingen: namn, tider, läge (#1011)
liveSessions/{sid}                                   ← LiveSession (lärare)
liveSessions/{sid}/answers/{attemptId}               ← ett Live-svar (create-only)
liveSessions/{sid}/players/{uid}                     ← närvaro/"redo" + elevens matchresultat
liveSessions/{sid}/counters/{classId}_{n}            ← shardad klassräknare (projektorn)
liveSessions/{sid}/coinReceipts/{uid}                ← Pluggmynt-kvitto (nya format, #557)
liveSessions/{sid}/sbPrivate/snapshot                ← Snilleblixten: frågor + facit (bara lärare)
liveSessions/{sid}/sbAnswers/{i}_{uid}               ← Snilleblixten: elevens svar på fråga i
liveSessions/{sid}/sbScores/{i}                      ← Snilleblixten: frågans poäng
liveSessions/{sid}/grPublic/questions                ← Guldrushen (quiz): frågor utan facit
liveSessions/{sid}/grPrivate/snapshot                ← Guldrushen (quiz): facit (bara lärare + servern)
liveSessions/{sid}/grPlayers/{uid}                   ← Guldrushen: elevens guld (bara servern skriver)
liveSessions/{sid}/grEvents/{id}                     ← Guldrushen: händelseflödet (bara servern skriver)
liveSessions/{sid}/grMeta/leader                     ← Guldrushen: vem som leder (bara servern skriver)
liveSessions/{sid}/dkPublic/questions                ← Datakuppen (quiz): frågor utan facit
liveSessions/{sid}/dkPrivate/snapshot                ← Datakuppen (quiz): facit (bara lärare + servern)
liveSessions/{sid}/dkPlayers/{uid}                   ← Datakuppen: data, skydd, hackförsök – INGA koder (bara servern skriver)
liveSessions/{sid}/dkEvents/{id}                     ← Datakuppen: händelseflödet (bara servern skriver)
liveSessions/{sid}/dkMeta/leader                     ← Datakuppen: vem som leder (bara servern skriver)
liveSessions/{sid}/dkSelf/{uid}                      ← Datakuppen: elevens EGEN kod + förslag (bara eleven själv läser)
liveSessions/{sid}/dkSecret/{uid}                    ← Datakuppen: koder, lockkoder, strukna (INGEN klient läser)
liveSessions/{sid}/msEvents/{uid}_{nr}               ← Meteorstormen: handlingsloggen, en per rätt svar (bara servern skriver, elever läser aldrig)
liveSessions/{sid}/msPlayers/{uid}                   ← Meteorstormen: felbufferten + totaler efter matchen (bara servern skriver)
liveSessions/{sid}/msPublic/status|questions         ← Meteorstormen: stationernas status (servern) / quizets frågor
liveSessions/{sid}/msPrivate/snapshot                ← Meteorstormen (quiz): facit (bara lärare + servern)
liveSessions/{sid}/msLas/{classId}                   ← Meteorstormen: stationens senaste dragstråle (INGEN klient)
```

Meteorstormens fält, anrop och kvot: **[docs/METEORSTORMEN.md](METEORSTORMEN.md)** §7–§10.

Hur ett nytt Live-format läggs till (filer, regelgren, tester, vyer,
demoläge): **[docs/LIVE-FORMAT.md](LIVE-FORMAT.md)**.

### Grundprincip: poäng uppstår bara ur verifierade svarsdokument

Ingen backend finns – `firestore.rules` är servervalideringen. Varje svar blir
**en writeBatch** (planeras av `src/tavling/answer-writes.js`):

| | MM rätt | MM fel | Live rätt | Live fel |
|-|-|-|-|-|
| `answers/{attemptId}` (create) | ✓ | ✓ | ✓ | ✓ |
| `studentStats/{uid}` / `players/{uid}` (+1 rätt/fel) | ✓ | ✓ | ✓ | ✓ |
| `scores/{uid}` (+1) | ✓ | – | – | – |
| klassräknare `{classId}_{shard}` (+1) | ✓ | – | ✓ | – |
| `studentData/{uid}/mmMynt/{dag}` (+1) + `studentData/{uid}.coins` (+1) (#846, bara MM-sidan, under dagstaket) | ✓ | – | – | – |

- **Dubbla svar:** `attemptId` skapas när frågan visas och är dokument-id. Svaret
  får bara skapas, aldrig uppdateras → dubbel-ENTER/retry/offline-kö räknas aldrig två gånger.
- **Facit på servern:** reglerna kräver `correctAnswer == factorA·factorB`,
  `isCorrect == (answer == correctAnswer)`, faktorer 0–10, `at == request.time`.
- **Räknare bara +1 i samma batch:** varje räknar-dok bär `lastAttemptId`; reglerna
  kräver att det svaret INTE fanns före batchen (`exists`) men finns efter
  (`existsAfter`), är elevens eget, och att räknaren ökat exakt +1 enligt svaret.
  Svaret kräver omvänt (`getAfter`) att räknarna uppdaterats i samma batch.
  Klassräknaren måste vara svarets egen shard (`{classId}_{answer.shard}`) → ett
  svar kan inte öka två shards.
- **Tid:** svar nekas utanför `[startAt, endAt)` (MM) resp. efter
  `startedAt + countdownSeconds + durationSeconds` (Live) mot `request.time`.
- **Klass:** `classId` måste vara deltagande och eleven finnas i `classes/{classId}.studentIds`.
- **Namn** i `scores`/`players` måste vara `students/{uid}.namn` (ingen påhittad text på projektorn).
- **Separata system:** MM-poäng (`mathCompetitions/…`) och Live-poäng
  (`liveSessions/…`) kan aldrig korsas – varje räknare valideras mot ett svar
  i SIN egen tävling.
- **Pluggmynt på MM-sidan (#846, spec "PLUGGMYNT"):** 1 mynt per rätt svar,
  högst 50 per elev och dag (`src/tavling/mm-config.js`). Dagsräknaren
  `studentData/{uid}/mmMynt/{dag}` = `{ dag, cid, mynt, lastAttemptId, lastAt }`
  skrivs i SAMMA batch som svaret (`planMathAnswerWrites` med `mynt: { dag }`)
  tillsammans med `studentData/{uid}.coins +1`. Reglerna (`mmMyntOk`) kräver:
  elevens eget, svaret `mathCompetitions/{cid}/answers/{lastAttemptId}` nytt i
  batchen och rätt, `mynt` +1 och ≤ 50, saldot exakt +1 i samma batch, bara
  räknarfälten, ingen radering (admin undantaget) → inga mynt utan svar, aldrig
  två per svar eller per `attemptId`, aldrig över 50, aldrig nollställt.
  `dag` = svenskt datum ÅÅÅÅ-MM-DD ur `request.time` (UTC + 1 h, + 2 h under
  sommartid = sista söndagen i mars 01:00 UTC → sista söndagen i oktober
  01:00 UTC); klienten räknar samma via `Intl` Europe/Stockholm (`myntDag`),
  `test/mm-mynt.test.js` bevisar likheten. Svar nr 51+ (och Live-svar som
  räknas in i MM, issue C) skrivs UTAN myntskrivningarna. Nekas en batch med
  mynt (annan flik nådde taket, midnatt) skickar klienten om svaret utan mynt.

**Kvarvarande begränsningar (ärligt):**
1. Eleven väljer själv vilken fråga hen svarar på – reglerna kan inte se vilken
   fråga klienten visade. En elev som skriptar kan samla poäng på `0×0`.
2. Ingen takt-begränsning (en minsta tid mellan svar skulle tappa riktiga svar
   när offline-kön töms). Skriptade "orimliga" takter syns i statistiken.
3. Lärare (teacher-claim) styr tävlingar/sessioner och får RADERA (nollställa) svar och räknare – men inte skriva poäng direkt.

**⚠️ DEPLOY KRÄVS:** `firebase deploy --only firestore:rules` – inget är deployat
(inkl. #460:s matchslut-regel och `liveClock`).
Index: Topp 25 för alla klasser (`scores` orderBy `correct` desc) och lärarens Live-lista
klarar sig med automatiska enkelfälts-index. Klassens Topp 25 (`scores`: `classId`,
`correct` desc) och elevens Live-lista (`liveSessions`: `participatingClassIds`, `status`)
har sammansatta index i `firestore.indexes.json`.

### `mathCompetitions/{cid}` – MathCompetition

| Fält | Typ | Beskrivning |
| ---- | --- | ----------- |
| `name` | string ≤ 80 | "Mattematchen oktober 2026" |
| `participatingClassIds` | array\<string\> (1–50) | deltagande klasser |
| `startAt` / `endAt` | timestamp | period; `endAt > startAt` |
| `status` | `"active"` \| `"stopped"` \| `"finished"` | lärarens styrning (se nedan) |
| `counterShards` | int 1–50 | antal klassräknar-shards (förslag 5) |
| `createdBy` / `createdAt` | string / timestamp | |
| `result` | map (valfri) | historik-ögonblicksbild vid avslut: vinnare, klassresultat, elevresultat |

**Visad status** (beräknas, lagras inte): `kommande` = `active` och nu < `startAt`;
`aktiv` = `active` och `startAt` ≤ nu < `endAt`; `pausad` = `stopped`;
`avslutad` = `finished` eller nu ≥ `endAt`. Svar godtas bara i läget *aktiv*.
"Starta nu" = sätt `startAt` till nu; "Avsluta" = `status: "finished"` (+ ev. `endAt` = nu).
**Nollställning** (med tydlig bekräftelse) = läraren raderar `answers`,
`liveAnswers`, `studentStats`, `scores`, `classCounters` under tävlingen. Avslutade tävlingar
ligger kvar = **historik** (`result` + alla underdokument).

### `mattematchKlass/{cid}_{classId}` – klassens kopia (#1011)

`{ tavlingId, classId, name, startAt, endAt, status, counterShards }` – alltid alla sju
fälten, aldrig `result` eller vilka andra klasser som är med. Det är den här eleven
läser. Lärarens klient skriver hela kopian för varje klass i **samma** skrivning som
tävlingen (`mm-teacher-data.js`, formen i `mm-klasskopia.js`) och tar bort kopian för en
klass som inte längre är med. `admin/backfill-mattematch-klass.mjs` jämför kopiorna med
tävlingarna och rättar dem.

### `mathCompetitions/{cid}/answers/{attemptId}` – MathAnswer (även Live-svar)

| Fält | Typ | Beskrivning |
| ---- | --- | ----------- |
| `uid` | string | eleven (== `request.auth.uid`) |
| `classId` | string | klassen svaret räknas till |
| `mode` | string | `"multiplication_0_10"` |
| `factorA` / `factorB` | int 0–10 | frågan (statistik per tabell = båda faktorerna) |
| `answer` | int 0–9999 | elevens svar |
| `correctAnswer` | int | `factorA·factorB` |
| `isCorrect` | bool | `answer == correctAnswer` |
| `shard` | int | vilken klassräknar-shard (0..counterShards-1) |
| `at` | timestamp | `serverTimestamp()` |

Läsning: eleven själv + lärare. **Gemensam träningsstatistik** (MM + Live
tillsammans) = `collectionGroup("answers").where("uid","==",uid)` – inga extra
skrivningar, tävlingspoängen förblir separata.

### `mathCompetitions/{cid}/liveAnswers/{attemptId}` – Live-svar som räknats in (#847)

Samma fält och samma regler som `answers` ovan. Ett multiplikationssvar i ett
KLIENTFORMAT (Klassmatchen, Snilleblixten) som räknas i elevens aktiva
Mattematch får sitt MM-svar här, i samma batch som Live-svaret
(`src/tavling/mm-live.js`); räknarna nedan godtar ankaret i `answers` eller
`liveAnswers` (`mmAnkare` i reglerna). Egen samling så att MM-mynten
(`mmMyntOk` → bara `answers`) aldrig betalas för ett Live-svar och
träningstotalen (`collectionGroup("answers")`) inte räknar svaret två gånger.
Samma id kan aldrig vara både `answers/{id}` och `liveAnswers/{id}` (reglerna
nekar `answers` när ankaret skapas i batchen).
Serverformaten (Guldrushen, Datakuppen, Meteorstormen, Kurragömma) skriver
räknarna direkt i sin egen transaktion utan ankare
(`functions/mattematchen-live.js`). Plan och kvot:
`docs/spec-mattematchen-live.md` "LIVE RÄKNAS IN I MATTEMATCHEN".

### `mathCompetitions/{cid}/studentStats/{uid}` – CompetitionStudentStats (privat)

`{ uid, classId, correct, incorrect, c0…c10, w0…w10, lastAttemptId, lastAt }` –
`c{t}`/`w{t}` = rätt/fel i `t`:ans tabell (7×8 räknas i både 7:an och 8:an,
7×7 en gång). Totalt = `correct + incorrect`; procent räknas i klienten.
Läses av eleven själv (📊) och lärare (klassöversikt/elevdetalj). Saknade fält = 0.

### `mathCompetitions/{cid}/scores/{uid}` – topplistepost (klassen)

`{ uid, classId, name, correct, lastAttemptId, lastAt }` – bara det Topp 25
behöver. Elever läser och **listar högst 25** (`classId ==`, `limit(25)`) ur sina
egna klasser, läraren allt. Skapas vid elevens första rätta svar.

### `mathCompetitions/{cid}/classCounters/{classId}_{shard}` – Klasskamp

`{ classId, shard, correct, lastAttemptId, lastAt }`. Klassens rätt = summan av
klassens shards; **Klasskamp = rätt / `classes/{classId}.studentIds.length`**
(1 decimal). Läsbar för klassen och lärare.

### `liveSessions/{sid}` – LiveSession

| Fält | Typ | Beskrivning |
| ---- | --- | ----------- |
| `name` | string ≤ 80 | "4B mot 5E" |
| `classNames` | map `{ classId: string }` | klassnamnen denormaliserade vid skapandet (#460) – elev/projektor slipper läsa `classes` |
| `createdByName` | string (valfri) | lärarens användarnamn ("skapad av rasmus" i Aktiva Live-sessioner) |
| `format` | string (valfri) | **#547** spelformat – HUR matchen spelas (id i formatregistret `src/live/formats/`). Skrivs av `buildSessionDoc`. **Saknas = `"klassmatch"`** (alla sessioner före #547, ingen migrering). Klassmatchens regelgren godtar frånvarande eller `"klassmatch"`; `"snilleblixt"`, `"guldrush"` och `"datakuppen"` har egna grenar (se Snilleblixten/Guldrushen/Datakuppen nedan). Varje byte nekas |
| `gameMode` | string | id i gameMode-registret, t.ex. `"multiplication_0_10"` |
| `answerKind` | `"free"` \| `"choice"` (valfri) | **#551** svarssätt: skriv själv / flerval. Skrivs av `buildSessionDoc` – lärarens val bland svarssätten som BÅDE formatet och spelläget stöder (förval `"free"`). **Saknas = `"free"`** (alla sessioner före #551, ingen migrering). Får ändras i lobbyn, låst efter start (reglerna). Svaren valideras mot det |
| `quiz` | map (valfri) | **#553** bara spelläget `plugga_quiz`: `{ subjectId, areaId, subjectName, areaName, passagePolicy: "skip" }` – lärarens ämne + arbetsområde (`buildSessionFields`). Frågornas ögonblicksbild (elevsynligt + lärarskyddat facit, §4.4) skrivs av formatet som spelar quizet (Snilleblixten/Guldrushen) – inte här. Låst efter skapandet i Snilleblixtens och Guldrushens regelgrenar (Klassmatchen spelar inte quiz) |
| `participatingClassIds` | array\<string\> (1–8) | klasserna |
| `classDivisors` | map `{ classId: int }` | lärarens nämnare (förifylls med klassens elevantal). Får ändras i lobbyn och under matchen (#543: heltal 1–999, exakt deltagarklasserna; under match rör ändringen bara detta fält) – **låst efter slut** |
| `durationSeconds` | int 30–3600 | matchlängd (UI: 300–1800 i 5-min-steg; kortare för QA) |
| `countdownSeconds` | int 0–10 | 3–2–1–KÖR innan svar godtas (förslag 4) |
| `counterShards` | int 1–50 | klassräknar-shards (förslag 10) |
| `status` | `"lobby"` → `"live"` → `"finished"` | aldrig bakåt; `lobby` → `finished` = avbruten |
| `createdBy` / `createdAt` | string / timestamp (`serverTimestamp`) | |
| `startedAt` | timestamp | sätts vid STARTA, MÅSTE vara `serverTimestamp()`; oföränderlig därefter |
| `endsAt` | timestamp | skrivs direkt efter start och MÅSTE vara `startedAt + countdownSeconds + durationSeconds` |
| `finishedAt` | timestamp | när matchen markerades klar |
| `result` | map (valfri) | historik: `{ perClass: { classId: { correct, divisor, score } }, winner \| "draw", winnerClasses[] }` – skrivs aldrig om när det väl finns (#526) |
| `coinPrize` | int 0–100 000 (valfri) | **#526** mynt-pris till vinnarklassens klasskassa; sätts bara vid skapandet, reglerna nekar varje ändring därefter. Saknas/0 = inget pris |
| `wizards` | map (valfri) | **#536** Trollkarlsduellen: `{ classId: "rasmus" \| "elias" \| "emre" }` (registret `TROLLKARLAR`, #818) – bara i tvåklassmatcher, exakt de två klasserna, aldrig samma på båda. Skrivs av `buildSessionDoc` (default klass 1 = Rasmus), kan bytas i lobbyn, låst efter start (reglerna). Saknas → samma default i vyn |

**Radera (#543):** bara en session med `status == 'lobby'` (aldrig startad). `deleteLiveSession` tar bort lobbyns `players` + sessionen i en batch (svar/räknare finns inte före start). Ett spelardokument som skapas samtidigt kan bli kvar – ofarligt (bara eleven + lärare läser det; nya svar/spelare nekas när sessionen saknas). Eleven i lobbyn ser "Matchen har ställts in".

- Bara lärare skapar/ändrar, och **alla lärare** får styra alla sessioner.
  `gameMode`, `answerKind`, klasser, längd, nedräkning och shards låses när matchen startat.
- Eleven läser matcherna där någon av hens klasser är med och hittar sin lobby med
  `where("status","in",["lobby","live"])` + `where("participatingClassIds",
  "array-contains-any",[egna klasser])` + onSnapshot (`watchMyActiveSessions`). Läraren
  läser alla. En avslutad match mellan klasser läses av eleven i en timme: `result` bär
  namn ur alla klasser i matchen. Samma gräns gäller formatens gemensamma dokument
  (`sbScores`, `gr*`, `dk*`, `msPublic`; `liveDeltagare` i reglerna) och Meteorstormens
  funktioner för läget och resultatet (`assertVisas`). Utan `finishedAt` räknas matchen
  som utgången. En match med en klass har ingen gräns. För dokumenten krävs också att
  eleven går i någon av matchens klasser (`students.classIds`), i funktionerna när matchen
  är avslutad. `grPublic` och `dkPublic` (bara
  frågetexter) följer klassen.
- **En klass per ny match (#1011):** reglerna kräver exakt en klass vid skapandet, och
  formuläret följer `MELLAN_KLASSER.live` (`src/gamemode-visibility.js`). En match med
  flera klasser som redan finns kan startas, styras och avslutas.
- **Timer:** alla klienter räknar `endsAt` (eller `startedAt + …`) mot sin
  server-korrigerade klocka – aldrig en lokal lärartimer. Reglerna räknar slutet
  ur `startedAt`, så ett saknat `endsAt` stoppar aldrig matchen.
- Vyval på projektorn (Raketrace/Statistik/Dragkamp) är **lokalt** och lagras inte här.
- Avslutade sessioner ligger kvar = **Live-historik**.
- **Matchslut (#460):** vid 00:00 får VILKET riktigt konto som helst markera
  `live → finished` (bara `status` + `finishedAt = serverTimestamp()`), och reglerna
  kräver `request.time ≥ startedAt + countdownSeconds + durationSeconds`. Läraren
  kan dessutom avsluta i förtid / avbryta en lobby.
- **`result`** skrivs EN gång (transaktion) av en lärarklient (projektorn, eller
  historikvyn om ingen projektor var öppen) ~2,5 s efter slut:
  `{ perClass: { classId: { correct, divisor, score, players } }, winner: classId|"draw", totalCorrect, players, computedAt }`
  + i KOOPERATIVA lägen (`GameMode.cooperative`, #495) `cooperative: true,
  goalReached: bool` (lägets `goalReached(standings, session)`). Klienten vars
  transaktion skrev `result` delar sedan ut Live-bonusar och pokaler.
  `winnerClasses` (#526) = mynt-prisets mottagare: ledarna (vid oavgjort alla
  som delar 1:a), men tom om ingen klass fick poäng; kooperativt = alla klasser
  med spelare om `goalReached`, annars tom. Samma klient betalar sedan ut
  `coinPrize` till klasskassorna (se Klasscentret → Klasskassan); historikvyn
  försöker igen om projektorn stängdes innan (idempotent).

### Live-kärnan i klienten (#460)

| Lager | Modul |
| ----- | ----- |
| Ren logik: faser (lobby/countdown/live/ended/finished), 3-2-1, tid kvar, topplista, formulär, sessionsdokument | `src/live/live-core.js` |
| Formatregistret (#547) – `formatOf(session)` = `session.format ?? "klassmatch"` | `src/live/live-formats.js` + `src/live/formats/index.js` |
| Klassmatchen: poäng (rätt ÷ nämnare), vinnare, `result`, mynt-pris, trollkarlar; latt laddade projektor-/elev-/historikdelar | `src/live/formats/klassmatch/` |
| Server-korrigerad klocka (liveClock-rundtur + färska serverstämplar) | `src/live/live-clock.js` |
| Firestore-lagret (skapa/starta/avsluta, prenumerationer, gå med, svar) | `src/live/live-data.js` |
| **Realtids-datalagret för projektorvyer** – `subscribeLiveSession(sid, cb)` | `src/live/live-feed.js` |
| Elevens meny-synlighet (onSnapshot på status lobby\|live) | `src/live/live-watch.js` |
| Elevsidan `#/elev/live` | `src/live/page-elev-live.js` |
| Lärarfliken `#/larare/live` (skapa, aktiva, historik), projektorskalet `?id=` (#461); formatets lobby/vyer/vinnare (Klassmatchen: Raketrace, Statistik, Dragkamp, Trollkarlsduellen) | `src/live/teacher-live*.js`, `src/live/projector.js` + `formats/klassmatch/klassmatch-projector.js` → `src/live/proj-*.js`, `src/live/trollkarl/` |
| Statistik → Live per klass | `renderClassLiveStats` i `src/live/teacher-live-history.js` |

Start = transaktion `lobby → live` med `startedAt = serverTimestamp()`, sedan
`endsAt = new Timestamp(startedAt.seconds + nedräkning + längd, startedAt.nanoseconds)`.
Elev-/lärarlistorna frågar `where("status","in",["lobby","live"])` (enkelfälts-index,
filtreras på klass i klienten); historik `where("status","==","finished")`.
QA mot emulatorn: `admin/qa-live-seed.mjs` + `admin/qa-emulator-proxy.mjs`.

### `liveClock/{uid}` – klocksynk (#460)

`{ t: serverTimestamp() }` – den inloggade skriver bara sitt eget dokument och läser
tillbaka det → klientens avvikelse mot serverns klocka (fel ≤ halva rundturen).

### `liveSessions/{sid}/players/{uid}` – närvaro + elevens matchresultat

`{ uid, classId, name, joinedAt, lastSeenAt, correct, incorrect, lastAttemptId?, lastAt? }`.
"Gå med" skapar dokumentet (lobby eller pågående match = sen anslutning) med
`correct/incorrect = 0`, server-tid och elevens riktiga namn. "Redo per klass"
på projektorn = antal spelare per `classId` (ev. filtrerat på färsk `lastSeenAt`;
eleven får uppdatera **bara** `lastSeenAt` som puls). Finns dokumentet redan
(omladdning) ska klienten INTE skapa om det. Läses av lärare + eleven själv.

### `liveSessions/{sid}/answers/{attemptId}` – LiveAnswer

Samma form som MathAnswer; `mode` måste vara sessionens `gameMode`, och
fälten valideras PER mode och svarssätt i reglerna (`liveModeAnswerOk`).
Svarssätt (#551, `liveAnswerKindOk`): sessionens `answerKind` `"free"` (eller
saknas) = dokumentet utan `answerKind`/`choiceIndex`, som före #551;
`"choice"` = dessutom `answerKind: "choice"` + `choiceIndex` (heltal 0–3) –
för multiplikation är `answer` det valda alternativets tal och facit räknas
ändå om. Ett svar i fel form för sessionen nekas. Godtas bara när
`status == "live"` och `startedAt + countdown ≤ request.time < startedAt + countdown + duration`.

### `liveSessions/{sid}/counters/{classId}_{shard}` – shardad Live-klassräknare

Som `classCounters` ovan. Firestore klarar ~1 skrivning/s per dokument; 40–60
elever kan ge 20–30 rätt/s per klass → 10 shards ≈ 2–3 skrivningar/s/dok med
`increment()`. Projektorn lyssnar (`onSnapshot`) på `counters` och summerar per
klass; **matchpoäng = rätt / `classDivisors[classId]`**. Läses bara av lärare.

### gameMode-interfacet (Live)

Se API-kommentaren i `src/live/game-modes.js`: `id`, `displayName`, `icon`,
`inputMode`, `pointsPerCorrect`, `createSource()`, `checkAnswer()`,
`answerRecord()`, `statKeys()`, `statCategories`, valfritt `answerKinds`
(saknas = `["free"]`; kontraktet för `"choice"` – `options`, `choiceIndex` –
står i samma kommentar). Elevsidan väljer svarskomponent ur sessionens
`answerKind` via `src/live/answer-kinds.js`. Nytt läge = ny fil i
`src/live/modes/` + en rad i `src/live/modes/index.js` + en gren i
`liveModeAnswerOk` i `firestore.rules` (annars nekas lägets svar).

Valfritt även `setupFields` / `validateSetup(input, { format })` /
`buildSessionFields(input)` (#553) – lägets egna lärarinställningar, ritade
under spellägesvalet. `plugga_quiz` (`src/live/modes/plugga-quiz.js`, ren
logik i `plugga-quiz-core.js`): bara `answerKinds: ["choice"]`, ämne +
område, passage-frågor hoppas över, alternativ unika efter
whitespace-normalisering, varning under formatets `minQuestions` (saknas = 5).
Ingen regelgren ännu – formatet lägger den ihop med sitt facit-dokument.

### Format-interfacet (Live, #547)

Tredje axeln bredvid gameMode (VAD eleverna svarar på) och projektorvy: formatet
= HUR matchen spelas. Se API-kommentaren i `src/live/live-formats.js`: `id`,
`displayName`, `icon`, `description`, `scope` (`"mellan-klasser"`/`"inom-klass"`),
`minClasses`/`maxClasses`, `answerKinds` (`"free"`/`"choice"`; spelläge utan
`answerKinds` = `["free"]`), `pacing` (`"tid"`/`"lärarstyrd"`),
`compatibleGameModes()`, `setupFields`, `validateSetup()`, `buildSessionFields()`,
`sessionTitle()`, `computeStandings()`, `buildResult()` och de LATT laddade
DOM-delarna `projectorViews()`, `studentView()`, `historyRenderer()`; valfria
flaggor `classCounters` (shardade klassräknare) och `classDivisors` (nämnare),
samt (#556) `prepareCreate()` (underdokument i samma batch som sessionen),
`privateDocs` (raderas med en lobby) och `resultInputs()` (extra data till
`buildResult`). `durationSeconds` skrivs bara vid `pacing: "tid"`.
Nytt format = mapp `src/live/formats/<id>/` + en rad i `src/live/formats/index.js`
+ en EGEN regelgren i `firestore.rules` (create/update routas på `format` i
`match /liveSessions/{sid}`, som Snilleblixten) och regeltester.
Kärnan (session, lobby-/spelfaser, klocka, 3-2-1-KÖR!, närvaro/puls, sen
anslutning, återanslutning, elevskärm, ljud, fullskärm) är gemensam.

### Snilleblixten (`format: "snilleblixt"`, #556, epic #555)

Hela klassen (1–3 klasser, alla individuellt) får samma fråga; läraren styr.
Logik: `src/live/formats/snilleblixt/` (`snilleblixt-core.js` datamodell +
ögonblicksbild, `-poang.js` poäng/ställning, `-flode.js` övergångar,
`-data.js` Firestore). Regler: `firestore.rules` "Snilleblixten", tester
`test/firestore-rules-live-snilleblixt.test.js` + `test/live-snilleblixt.test.js`.

**`liveSessions/{sid}`** – kärnans fält (`name`, `format`, `gameMode`,
`answerKind` (krävs), `participatingClassIds` 1–3, `classNames`,
`countdownSeconds`, `status`, `createdBy`, `createdByName?`, `createdAt`,
`quiz?`, `startedAt`, `finishedAt`, `result`) – INGA `classDivisors`,
`counterShards`, `durationSeconds`, `endsAt`, `coinPrize`, `wizards`
(reglerna har `hasOnly`). Plus:

| Fält | Typ | Beskrivning |
| --- | --- | --- |
| `questionSeconds` | 10\|20\|30\|60 | tid per fråga (förval 20 s skriv själv, 10 s flerval) |
| `questionCount` | int 1–100 | ögonblicksbildens längd (valt antal, eller färre/alla i quiz-området) |
| `shuffleQuestions` | bool | slumpa ordningen när ögonblicksbilden tas |
| `showQuestionOnStudent` | bool | visa frågetexten på elevskärmen (standard på; enda inställningen som får ändras efter start) |
| `q` | map | PÅGÅENDE fråga: `{ index, phase: "open"\|"closed"\|"revealed"\|"skipped", openedAt (server), closedAt? (server), question, facit? }`. `question` = ögonblicksbildens post, publiceras när läraren öppnar frågan; `facit` = ögonblicksbildens facit, först vid avslöjandet |

Inställningarna låses vid skapandet (i lobbyn får bara `name` ändras).
Övergångar (alla lärare, transaktion ur aktuellt läge, regeln tillåter bara
ett steg): STARTA (`status` live + `startedAt`) → öppna 0 → stäng
(`closedAt`) → avslöja (`facit`) → öppna index + 1 …; öppen/stängd → hoppa
över (`skipped`); avsluta (`status: finished`). Ingen auto-avslutning på tid
(Klassmatchens `liveAutoFinishOk` gäller inte). `result` skrivs en gång.

**`liveSessions/{sid}/sbPrivate/snapshot`** – `{ questions[], facit[] }`,
index-parallella, skapas i SAMMA batch som sessionen (sessionen kräver den).
`questions[i]`: `{ key|id, text, options? (flerval), statKeys, category? }`;
`facit[i]`: `{ answerIndex? (flerval), correctAnswer, explanation? }`.
Tidslinjefråga (#600, bara quiz med `quiz.timeline`): `questions[i]` =
`{ key, id, kind: "timeline", text, event, description?, span: { min, max }, statKeys }`,
`facit[i]` = `{ year, correctAnswer: "1523", explanation }` – årtalet bara i facit.
Bara lärare läser – eleven kan aldrig läsa kommande frågor eller facit.

**`liveSessions/{sid}/sbAnswers/{i}_{uid}`** – elevens ENDA svar på fråga i
(bara create): `{ uid, classId, q, answerKind, choiceIndex (0–antal alternativ)
| answer (sträng 1–40) | year (tidslinjefråga), at = request.time }`.
`answerKind` = FRÅGANS svarssätt: `"timeline"` när `q.question.kind == "timeline"`
(då BARA `year`, ett heltal inom `q.question.span`), annars sessionens (#600). Godtas bara när `q.phase == "open"`,
`q.index == i`, `openedAt ≤ request.time < openedAt + questionSeconds`, rätt
svarssätt, klassmedlem i deltagande klass och spelaren anslöt FÖRE frågan
öppnades (sen anslutning = från nästa fråga). Inget `isCorrect`/poäng – eleven
får inte veta facit före avslöjandet. Eleven läser bara sitt eget (även
"saknas"), läraren alla. Egen samling (inte `answers`) så att
`collectionGroup("answers")`-statistiken inte blandas.

**`liveSessions/{sid}/sbScores/{i}`** – frågans poäng, skrivs EN gång av
läraren i avslöjande-/hoppa över-transaktionen (create-only, ingen kan ändra):
`{ index, skipped, answered, correctCount, points{uid}, correct{uid},
choiceCounts? [4], topWrong? [{ answer, n }], guesses? [år…] }` – `guesses`
(tidslinjefråga, #600) = alla gissade år sorterade, utan namn (projektorns spridning). Läses av lärare och
deltagare (spelardokument finns).

**Poäng** = `round(1000 − 500 × t / questionSeconds)` för rätt, t = `at − openedAt`
(båda serverstämplar, bara svar inom `[openedAt, min(closedAt, openedAt +
frågetid))`), fel/inget = 0. Räknas av lärarklienten (`scoreQuestion`): reglerna
kan inte räkna själva – eleven vet inte `request.time` när svaret skrivs och
får inte se facit – och en Cloud Function skulle ge deploy-beroende och
fördröjning för samma uträkning. Läraren är betrodd (custom claim), uträkningen
använder bara serverstämplar och kan göras om ur svarsdokumenten. Ställning =
summan av `sbScores`; lika poäng = delad placering (1, 1, 3).
**"x av y har svarat"** = lärarens realtidsfråga på `sbAnswers where q == i`
(varje svar är ett eget dokument – ingen het skrivning, och projektorn vet
exakt VEM som svarat för auto-stängningen när alla anslutna svarat).

`result` (`buildResult`): `{ format, winner: null, ranking[{ uid, name,
classId, points, correct, answered, rank }], perQuestion[{ index, skipped,
answered, correct, text?, statKeys?, byClass{classId: { answered, correct }} }],
questionsPlayed, totalCorrect, players, computedAt }` (`text`/`statKeys` ur
ögonblicksbilden, #560 – "vilka frågor hade klassen svårast för") – inget `perClass`/
`winnerClasses` → inga klasspokaler/klassbonus/mynt-pris via kc-koppling.
Plus `rewards` (Pluggmynt, nedan) när sessionen har belöningar.

### Guldrushen (`format: "guldrush"`, #563, epic #562)

Varje elev svarar i egen takt under speltiden (kärnans matchklocka, pacing
"tid"); rätt svar → tre kistor; mest guld vinner. **Servern avgör allt guld**
(funktionsspec §6.6): tre anropbara Cloud Functions (`functions/index.js`,
europe-west1, logik i `functions/guldrush-core.js`) – eleven skriver aldrig
guld, kistor, skydd eller händelser (reglerna nekar alla klientskrivningar).
Klientlogik: `src/live/formats/guldrush/` (`guldrush-core.js` format/ställning,
`guldrush-data.js` Firestore + anrop). Regler: `firestore.rules` "Guldrushen".
Tester: `test/live-guldrush*.test.js`, `test/firestore-rules-live-guldrush.test.js`,
`test/functions-guldrush*.test.mjs` (`npm run test:functions`).

**Kisttabellen = EN konfig:** `src/live/formats/guldrush/delat/chests-config.js`
(id, effekt, vikt + utseende/ljud/händelsetext per kista, trygghetsrattarna
`GR_RULES`) och spelreglerna `delat/guldrush-regler.js`. `functions/guldrush/`
är en GENERERAD kopia (`npm run sync:guldrush`; `firebase deploy` kör den som
predeploy; `test/live-guldrush-delat.test.js` fäller en kopia som glidit isär).
Servern läser bara id/vikt/effekt.

**`liveSessions/{sid}`** – kärnans fält (`name`, `format`, `gameMode`
(`multiplication_0_10` | `plugga_quiz`), `answerKind` (quiz = `choice`),
`participatingClassIds` 1–3, `classNames`, `durationSeconds` 300/600/900/1200,
`countdownSeconds`, `status`, `createdBy`, `createdByName?`, `createdAt`,
`quiz?`, `startedAt`, `endsAt`, `finishedAt`, `result`, `rewards?`) – inga
Klassmatchen-fält (`hasOnly`). Plus `stealSwap` (bool, standard på – av = bara
guld i kistorna), `showNames` (bool, namn i projektorns händelseflöde – enda
inställningen som får ändras efter skapandet) och `questionCount` (quiz:
antal frågor i ögonblicksbilden). Övergångar: STARTA, `endsAt`, avsluta,
auto-avslut efter 00:00 (`liveAutoFinishOk`), `result` en gång.

**Quiz:** `grPublic/questions` `{ questions[{ id, key, text, options,
statKeys, category? }] }` (matchens klasser läser – inget facit) och
`grPrivate/snapshot` `{ facit[{ answerIndex }] }` (BARA lärare + servern)
skapas i SAMMA batch som sessionen (lobby), sedan aldrig ändrade. Servern
väljer elevens nästa fråga (`grPlayers.nextQ`, aldrig samma två gånger i rad)
och godtar bara svar på den – ingen kan pröva alternativen på samma fråga.
**Tidslinjefrågor (#601, epic #595):** med `quiz.timeline: true` blandas
områdets händelser in – `questions[i]` `{ id: "tl-<id>", key, kind: "timeline",
text, event, description?, span: { min, max }, statKeys }` och
`facit[i]` `{ year }`. Svaret `{ q, year }` (bara ett heltalsår inom frågans
`span` ur grPublic – inget `choiceIndex`/`answer`) rättas av servern
(`functions/kistspel-rattning.js`): exakt år = rätt → kistor som vanligt;
fel → eleven ser rätt år (`correctYear` i svaret). Samma `attemptId` med ett
annat år efter lås nekas (`already-exists`); regelgrenen är oförändrad.

**`liveSessions/{sid}/answers/{attemptId}`** – Guldrushens svar skapas BARA av
servern (`guldrushAnswer`; `liveAnswerCreate` nekar formatet): `{ uid, classId,
format: "guldrush", mode, isCorrect, at (server), answerKind?/choiceIndex?, …
}` – multiplikation med Klassmatchens fält (`factorA`, `factorB`, `answer`,
`correctAnswer`), quiz med `q`, `questionId`, `answer`, `correctAnswer`,
`statKeys` (tidslinjefråga, #601: `answerKind: "timeline"`, `year`,
`correctYear`, `answer`/`correctAnswer` = "1523" / "44 f.Kr."). Samma samling som Klassmatchen (uid + isCorrect) → räknas i
`collectionGroup("answers")`-träningsstatistiken. När kistan öppnats: `chest`
(kistans id), `chestIndex` (0–2), `chestAt` – samma transaktion, så ett svar
ger EN kista.

**`liveSessions/{sid}/grPlayers/{uid}`** – elevens guld (bara servern skriver,
deltagare och lärare läser): `{ uid, classId, name, gold, correct, incorrect,
chests, protectedUntil, lastVictimUid, pending, lastHit, nextQ?,
joinedAt, lastAnswerAt, lastChestAt }`. Skapas vid första svaret (sen
anslutning = 0 guld). `pending` = väntande stöld/byte `{ kind, chest,
attemptId, at, expiresAt }` (eleven väljer offer inom ~10 s, annars slumpar
servern); `lastHit` = senaste stöld/byte MOT eleven (elevens notis) `{ kind,
byUid, byName, amount, at }`. `protectedUntil` (Timestamp | null) = ETT
tidsbegränsat skydd (#588): Sköld-kistan sätter nu + 60 s (förlänger till 60 s
från nu), bestulen/bytt nu + 30 s (`GR_RULES.shieldMs`/`protectionMs`). Det
gamla fältet `shield` (före #588) skrivs inte längre och läses inte – finns det
kvar i en gammal match betyder det ingenting.

**`liveSessions/{sid}/grEvents/{id}`** – händelseflödet (designspec §9): `{ type:
"chest"|"steal"|"swap"|"lead", chest?, uid, name, classId,
victimUid?, victimName?, victimClassId?, amount, gold, victimGold?, auto?,
fallbackFrom?, previousUid?, at (server) }`. Skrivs i SAMMA transaktion som
guldet; dokument-id:t är stabilt. Vyn tar första läsningen som baslinje
(`createEventCursor`) – inget gammalt spelas upp efter omladdning. Texten
byggs ur kistans mall (`eventText`, utan namn när `showNames` är av);
projektorns flöde visar den korta raden (`feedText`, t.ex. "💎 Alma +50", #591). Sköld-
kistan = `chest` med `chest: "skold"` ("🛡️ Alma är skyddad!"). Typen
`shieldBlock` (före #588) skrivs inte längre; gamla sådana visas inte.
**`grMeta/leader`** `{ uid, gold, at }` – vem som ensam leder; ett byte ger en
`lead`-händelse (delad etta = ingen ny ledare).

**Trygghet (§6.5, servern):** skyddad elev (`protectedUntil` > nu – Sköld 60 s,
bestulen/bytt 30 s) går inte att välja, prövat i ÖGONBLICKET valet görs (hann
offret skaffa en sköld under väljartiden nekas valet: "🛡️ Alma hann skaffa en
sköld!"), inte samma offer två gånger i rad, byte bara med någon som har MER
guld (och bara med eget guld), stöld ≤ 15 %, hål i fickan ≤ 10 %, inget
nollställer. Ett nekat/manipulerat val ligger kvar (tjuven väljer om på tiden
som är kvar); tiden ute → servern slumpar bland oskyddade; ingen möjlig →
vanlig guldkista. Högst en kista per sekund och elev. Inga heta
dokument: ett svar/en kista rör bara elevens egna dokument, en stöld två.

`result` (`buildResult`): `{ format, winner: null, ranking[{ uid, name,
classId, gold, correct, answered, chests, rank }], totalGold, classGold{classId},
totalCorrect, players, computedAt, perQuestion? }` + `rewards` (Pluggmynt,
placering ur guldet). `perQuestion` (#566, `gr-historik-data.js`
`questionStats`, högst 150 poster) = `[{ index, key, text, answered, correct,
statKeys, byClass{classId: { answered, correct }} }]` – multiplikation per
faktorpar (7 × 8 = 8 × 7), quiz per fråga. Saknas i matcher före #566 –
historiken räknar då om ur svaren när matchen öppnas (sparas inte).

### Datakuppen (`format: "datakuppen"`, #652–#655, epic Datakuppen)

Guldrushens kistmotor (`src/live/kistspel/`, `functions/kistspel-core.js`)
med **filer** i stället för kistor, **data (MB)** i stället för guld och ett
**hack** i två steg mot en klasskamrats hemliga **kod**. Regler,
konfiguration, koder och filtyper: **[docs/DATAKUPPEN.md](DATAKUPPEN.md)**.
Klientlogik `src/live/formats/datakuppen/` (`datakuppen-core.js` format/
ställning/resultat, `datakuppen-data.js` Firestore + anrop). Servern:
`functions/datakuppen-{core,server,koder,hack}.js`, fem anropbara funktioner
(europe-west1): `datakuppAnswer`, `datakuppOpenFile`, `datakuppPickCode`,
`datakuppChooseTarget`, `datakuppGuessCode`. Regler: `firestore.rules`
"Datakuppen". Filtabellen + kodlistan: `delat/files-config.js`,
`delat/koder.json` (`functions/datakuppen/` = GENERERAD kopia,
`npm run sync:kistspel`).

**`liveSessions/{sid}`** – som Guldrushens (kärnans fält, `durationSeconds`
hela minuter 60–3600, `questionCount?`, `rewards?`; `hasOnly`), men
`hacking` (bool, standard på – av = inga Hack-filer) i stället för
`stealSwap`. `showNames` är enda inställningen som får ändras efter skapandet.

**Vem får läsa och skriva vad** (koderna är hemliga – spec §1.2, §2):

| Dokument | Innehåll | Läser | Skriver |
| --- | --- | --- | --- |
| `dkPublic/questions` | quiz: `{ questions[] }` utan facit | matchens klasser, lärare | läraren, i sessionens batch (sedan aldrig) |
| `dkPrivate/snapshot` | quiz: `{ facit[] }` | **bara läraren** (+ servern) | läraren, i sessionens batch |
| `dkPrivate/stats` | `{ superservrar, virus, avbrutnaHack, kodlackor }` – klassens räknare (#832), aldrig per elev | **bara läraren** (+ servern) | **bara servern** |
| `answers/{attemptId}` | svaret, rättat; `chest`/`chestIndex`/`chestAt` när filen öppnats | deltagare + lärare (som Live) | **bara servern** |
| `dkPlayers/{uid}` | `{ uid, classId, name, gold (= MB), correct, incorrect, chests, protectedUntil, lastVictimUid, pending, lastHit, hackAttempts, hackSuccess, nextQ?, joinedAt, lastAnswerAt, lastChestAt }` – **inga koder** | deltagare + lärare (`liveDeltagare`) | **bara servern** |
| `dkEvents/{id}` | händelsen (som `grEvents`; lyckat hack = `type: "steal"`, `chest: "hack"`). Misslyckade hack skriver **ingen** händelse | deltagare + lärare | **bara servern** |
| `dkMeta/leader` | `{ uid, gold, at }` | deltagare + lärare | **bara servern** |
| `dkSelf/{uid}` | `{ code, codeVersion, offers[4] \| null (lobbyn, och "Välj ny kod" efter hack/kodläcka – #832), offersExpiresAt, kodbyte { orsak: "hack" \| "lacka", at } \| null, hack { targetUid, targetName, options[3], expiresAt } \| null }` | **bara eleven själv** – inte andra elever, inte läraren | **bara servern** |
| `dkSecret/{uid}` | `{ code, codeVersion (+1 vid varje kodbyte), offers, offersExpiresAt, tidigareKoder[], kodKannsAv[uid] (kodläckan), felIRad, virusFor (attemptId \| null), hacks { [mål]: { codeVersion, decoys, struck, shown } }, hack }` | **ingen klient** (bara servern, Admin SDK) | **bara servern** |

Läraren får radera alla underdokument (lobbyn raderas med `privateDocs`).

- `pending` (väntande hack): `{ kind: "steal", chest: "hack", attemptId, at,
  expiresAt, stage?: "guess", targetUid?, targetName?, guessExpiresAt? }` –
  steg 1 (välj mål) eller, med `stage: "guess"`, steg 2 (koderna ligger i
  elevens `dkSelf.hack`). Klienten ser aldrig vilken kod som är rätt.
- `lastHit` (hackad, elevens notis): `{ kind: "steal", chest: "hack", byUid,
  byName, amount, at }`.
- `hackAttempts` / `hackSuccess`: servern räknar ett försök när målet väljs
  (koderna visas) och ett lyckat när koden knäckts –
  projektorns statistik och historiken visar dem bara för **hela klassen**.
- **Minnesmomentet**: `dkSecret/{hackare}.hacks[mål]` – samma lockkoder vid
  varje försök mot samma mål, minus `struck`, i ny ordning. Byter målet kod
  (`codeVersion` ökar) börjar det om.
- Koden väljs **lat** (ingen timer på servern): `pickCode(null)` från
  klienten, eller `ensureCode` när någon försöker hacka eleven.

`result` (`buildResult`, `datakuppen-core.js`): Guldrushens form (`ranking[{
uid, name, classId, gold, correct, answered, chests, rank }]`, `totalGold`,
`classGold`, `totalCorrect`, `players`, `perQuestion?`, `rewards`) +
`hacks: { attempts, success }` (hela matchen) + `hacksByClass: { [classId]:
{ attempts, success } }` (#655, Statistik → Live). Historiken:
`datakuppen-history.js` (gemensamma `src/live/kistspel/ks-historik.js`).

### Pluggmynt efter matchen (#557, nya format – Snilleblixten, Guldrushen, Datakuppen)

Gemensam motor: `src/live/live-rewards.js` (ren logik), ekonomins rattar i
`src/live/rewards-config.js` (block 20, trappa 1/.8/.6/.4/.2, förval 5 per
rätt + tak 300, max förstapris 1000), utbetalning `live-rewards-pay.js`
(SDK injiceras) via `live-rewards-data.js`. Klassmatchens mynt-pris till
klasskassan (#526) är orört. Spelvalutan (poäng/guld) avgör placeringen;
Pluggmynt (`studentData.coins`) delas ut först efter slut och rör sig aldrig
mellan elever.

| Fält | Var | Beskrivning |
| --- | --- | --- |
| `rewards` | `liveSessions/{sid}` | `{ firstPrize 0–1000 (0 = av), perCorrect 0–50 (0 = av), cap 1–1000 }` – lärarens val, låst efter skapandet (reglerna `liveRewardsOk`) |
| `result.rewards` | `liveSessions/{sid}` | `{ [uid]: { rank, correct, prize, correctCoins, total } }` – bara deltagare (≥ 1 räknat svar). `prize = round(first × 0,85^(rank−1))`, golv 1; delad placering = samma pris, nästa placering hoppar över. `correctCoins` = trappa per block om 20 rätt, uppåt avrundat, max `cap` |
| `coinReceipts/{uid}` | `liveSessions/{sid}/…` | `{ uid, prize, correctCoins, total, at, by }` – kvittot. Bara create (aldrig ändra/radera), bara lärare, efter `status: finished`, aldrig `demo: true`; beloppen = `result.rewards[uid]` och elevens `coins` måste öka med exakt `total` i SAMMA skrivning. Eleven läser sitt eget, läraren alla |

**Exakt en gång:** kvitto + saldo i en transaktion (addCoins-mönstret). Den
lärarklient vars transaktion skrev `result` betalar (`writeResultIfMissing`),
historikvyn försöker igen. Två lärarflikar / omladdning / avbrott → kvittot
finns → "redan" (reglerna nekar ett andra). Ingen Cloud Function: allt som
behövs är verifierat i `result`, kvittot ger idempotensen och Snilleblixten
slipper ett deploy-beroende. Demo-/testläge (`demo: true`) betalar aldrig.
Inga klasspokaler för nya format (§7.2.6) – `winner: null`; vill man lägga
till senare räcker ett `winnerClasses` i result + en kalla i kc-pokal-typer.

### Bakåtkompatibilitet i Live (#547–#566)

Inga migreringar – gamla sessioner läses som de är:

| Fält | Saknas betyder | Läses med |
| --- | --- | --- |
| `liveSessions.format` | `"klassmatch"` (alla sessioner före #547) | `formatIdOf(s)` / `formatOf(s)` (`src/live/formats/index.js`) – läs aldrig `s.format` direkt |
| `liveSessions.answerKind` | `"free"` (skriv själv, alla före #551) | `answerKindOf(s)` (`src/live/live-formats.js`) |
| `answers.answerKind` / `choiceIndex` | skriv själv – exakt dokumentet före #551 | reglerna `liveAnswerKindOk` |
| `liveSessions.rewards` / `result.rewards` | inga Pluggmynt | `sessionRewards(s)` / `myReward(result, uid)` |
| `result.perQuestion` (Guldrushen) | räknas ur svaren när historiken öppnas | `guldrush-history.js` |
| `result.hacksByClass` (Datakuppen, #655) | Statistik → Live visar "–" i Hack-kolumnen (`result.hacks` för hela matchen finns sedan #652) | `datakuppen-history.js` |
| `result.perQuestion[].text` (Snilleblixten) | "Fråga n" | `snilleblixt-history.js` |

Regler som håller det bakåtkompatibelt:

- **Klassmatchens gren** godtar både saknat och `"klassmatch"`, och att skriva
  ut eller ta bort fältet räknas inte som ett formatbyte
  (`get('format', 'klassmatch')`). Varje annat byte nekas – formatet är
  oföränderligt efter skapandet.
- **Okänt format** (session skapad av en nyare klient) → `formatOf` ger `null`;
  elevsidan, projektorn och historiken visar "ladda om" i stället för att krascha.
  Samma för ett okänt svarssätt (`hasAnswerComponent`).
- **Nya fält är alltid valfria** eller bara tillåtna i det nya formatets egen
  regelgren (`hasOnly`) – Klassmatchens dokumentform är oförändrad sedan före #547.
- Gamla klienter som läser en session med ett nytt format ser den i listor
  (samma `liveSessions`-fråga) men kan inte spela den – därför ska
  rules-deploy och sajtdeploy ske innan lärare skapar sessioner i nya format.
- `id`:n för format, spellägen och svarssätt lagras i data och får **aldrig**
  bytas namn.

---

## Klasscentret (#476–, epic 1–4)

Spec: [`docs/spec-klasscentret.md`](spec-klasscentret.md), analys:
[`docs/klasscentret-analys.md`](klasscentret-analys.md). Allt bor under
`classCenters/{classId}` – en klass är helt oberoende av andra (100 klasser =
100 separata träd). Specens §8 (ClassProfile / ClassCenterShopItems /
ClassCenterLayout) är anpassad så här:

| Spec §8 | Här | Epic |
| --- | --- | --- |
| `classTotalExp` | summan av `expShards/{0..4}.exp` (shardad) | **1 (klar, #477)** |
| `currentCenterLevel` | **härleds** – `nivaFor(classTotalExp, classes/{id}.studentIds.length)`, lagras inte | **1 (klar, #477)** |
| "3 första gångerna"-räknare | `expMembers/{uid}.counts` (per elev och klass) | **1 (klar, #477)** |
| `trophies[]` | underkollektion `classCenters/{classId}/trophies/{typ}-{kallaId}` | **3 (kärna klar, #494)** |
| statistiktavlan (EXP, lösta uppgifter, progress) | **inget nytt dokument** – `expShards` + `classProjections/{classId}.members.*.plays` | **3 (klar, #498)** |
| ClassCenterShopItems | katalog i kod + `fund/{itemId}` + `donations/{id}` | 2/3 |
| ClassCenterLayout | `layout/current` + `layoutHistory/{0..9}` | **2 (klar, #489)** |
| lärarens "får ej inreda" | `classCenters/{classId}.inredningSparr` | **2 (klar, #489)** |

### Normalisering och nivåer (epic 1, `src/klasscenter/kc-niva.js`)

Nivå *n* kräver `ceil(TROSKLAR_PER_ELEV[n-1] × antalElever)` klass-EXP, där
`TROSKLAR_PER_ELEV = [0, 7, 17, 32, 55, 90, 141, 219, 335, 509]` (exponentiellt,
steg × 1,5, beslut 2026-10-07; motivering i filhuvudet: Nivå 10 ≈ 509
övningar/elev, med ~8/vecka hela läsåret och mer – aktiva klasser når toppen,
mindre aktiva stannar runt Nivå 7–8). Trösklarna skalas alltså med elevantalet – samma
sak som att jämföra EXP/elev, men mätaren kan visa hela klassens tal
("50 / 175 övningar till Nivå 2"). Nivån härleds alltid ur NUVARANDE elevantal:
läggs elever till kan nivån i teorin sjunka. Vill epic 1 C/D undvika det kan
ett golv `classCenters/{classId}.hogstaNiva` lagras (visa `max(härledd, golv)`).

**Så lägger du till en nivå (11, 12 …).** `NIVAER` i `src/klasscenter/kc-niva.js`
är enda sanningskällan (`KLASSCENTER_NIVAER` i `art-klasscenter.js` härleds ur
den). Det krävs bara (1) en ny post sist i `NIVAER` och (2) en ny rit-funktion
i art-modulen (MARKUP). Trösklarna räknas med formeln per index och förlängs
automatiskt; nivaFor/mätare/"Maxnivå"/preview-knappar följer listans längd.
`test/art-klasscenter.test.js` failar om en nivå saknar rit-funktion.
firestore.rules har ingen nivågräns – nivån härleds i klienten.

### `classCenters/{classId}/expShards/{0..4}` – Klass-EXP (epic 1)

| Fält | Typ | Beskrivning |
| --- | --- | --- |
| `exp` | number | shardens del av klassens EXP (bara uppåt) |
| `lastUid` | string | senaste skribent (elev-uid eller lärarens uid) |
| `lastAt` | timestamp | serverns tid för senaste ökningen |
| `lastKalla` | string ≤ 40 | regelmodul/bonuskälla ("quiz", "live" …) |
| `lasresan` | number (valfri, #528) | godkända Läsresan-texter i sharden; +1 bara i en elevs EXP-skrivning med `lastKalla == "lasresan"` (läraren rör den aldrig) → Läsresan-milstolparna |

Läses av klassen och lärare. Skrivs bara via
`increment`: elev (klassmedlem) +1..+3 i samma batch som den egna
`expMembers`-posten, lärare +1..+1000 (klassbonus). Radera = lärare (nollställ).

### `classCenters/{classId}/expMembers/{uid}` – elevens bidrag (epic 1)

| Fält | Typ | Beskrivning |
| --- | --- | --- |
| `uid` | string | elevens uid (= dok-id) |
| `exp` | number | elevens totala bidrag till klassen |
| `counts` | map | regelräknare, t.ex. `{"memory\|vikingar": 3, "rakna\|ratt": 7}` |
| `lastAt` | timestamp | serverns tid för senaste utdelningen (takt-spärr 15 s) |
| `lastAmount` | number | senaste ökningen (1–3) – måste = shardens ökning |
| `lastShard` | number | vilken shard senaste ökningen gick till |
| `lastKalla` | string | senaste regelmodul |

Läses bara av eleven själv och lärare (ingen topplista mellan elever). Elevens
egna framsteg (`studentData.progress/xp/coins`) rörs **inte** av Klass-EXP.

**Regler (firestore.rules "KLASSCENTRET")**: shard +n kräver att samma batch
ökar `expMembers/{egen uid}.exp` med `lastAmount == n` och `lastShard ==
shard` (getAfter), 1 ≤ n ≤ 3, `lastAt == request.time` och minst 15 s sedan
förra utdelningen. `counts` får sparas separat (utan EXP). Kvarvarande
begränsning: spelresultaten räknas i klienten (som coins/framsteg i dag), så en
skriptande elev kan ge ≤ 3 EXP/15 s – spårbart per elev i `expMembers`.

**Regelregistret** (`src/klasscenter/kc-exp-regler.js`): quiz/läsförståelse
≥ 50 % rätt = 1 varje omgång; para/memory/kunskapsjakt/sanningsjakt/
äventyr/havshoppet = 1 de 3 första gångerna per område; Läsresan ≥ 5/7 = 1; Mattematchen
var 20:e rätt = 1; Räkna 10 rätt = 1 (rest sparas i `counts`); Live/klass-
utmaningar = lärarbonus `klassBonusFor(kalla, elevantal)` (t.ex. Live 3/elev).
En elev i flera klasser ger EXP till varje klass (räknas i varje klass elevantal).

### `classCenters/{classId}` – klassprofil (epic 2–4)

| Fält | Typ | Epic | Beskrivning |
| --- | --- | --- | --- |
| `inredningSparr` | array | **2 (klar, #489)** | uid:n som läraren bockat ur – får titta/donera men inte spara layout (≤ 200, `setInredningSparr`) |
| `kassorer` | array | **#526** | klasskassörer (≤ 50, `setKassorer`) – får lägga från klasskassan |
| `hogstaNiva` | number | 1 C/D (valfri) | golv så nivån inte sjunker när elevantalet växer |

Läses av klassens elever och lärare (#500 – spärrlistan visar vilka elever
som bockats ur; gästläget behöver den inte). Skrivs bara av lärare.
**Regler (#489, #526):** bara `inredningSparr` och `kassorer` får skrivas (lärare, listor ≤ 200 resp. ≤ 50; skrivs med `merge`, så de rör inte varandra).
Pokalerna bor INTE här utan i underkollektionen `trophies/` (#494, nedan) –
profilens `changedOnly`-lista är oförändrad. Elever kan inte skriva dokumentet
alls (inte ens ta bort sig själva ur spärren).

### Pokaler (epic 3, #494)

Register (rent): `src/klasscenter/kc-pokal-typer.js`; Firestore (bara
dynamiskt): `src/klasscenter/kc-pokal-data.js` – `delaUtPokal(classId, typ,
kallaId, detalj?)`, `delaUtPokalerFor(kalla, kallaId, kallaDoc)`,
`hamtaPokaler(classId)` (EN query), `bevakaPokaler(classId, cb)`,
`pokalTooltip(pokal)`.

**Typer** (`registreraPokaltyp({ id, kalla, titel, text, art, tooltip?,
vinnare(kallaDoc), detaljFran? })`):

| `typ` | Källa (`kallaId`) | Delas ut till | Tooltip |
| --- | --- | --- | --- |
| `mm-klasskamp` | `mathCompetitions/{cid}` | `result.winnerClass` + alla i `result.winnerClasses` när `status == "finished"` | "Vinnare av Mattematchen! Klassen kämpade stenhårt tillsammans." |
| `live-vinst` | `liveSessions/{sid}` | TÄVLINGSLÄGE: `result.winner` (inte `"draw"`, inte `result.cooperative`) med ≥ 1 spelare | "Klassen vann Live-matchen! …" |
| `live-avklarat` | `liveSessions/{sid}` | KOOPERATIVT läge med `result.goalReached == true`: varje deltagande klass med `result.perClass[klass].players > 0` | "Klassen klarade ett Liveläge tillsammans!" |
| `mm-silver` / `mm-brons` (#528) | `mathCompetitions/{cid}` | `result.silverClasses` / `result.bronzeClasses` (plats 2/3 i Klasskampen, delad plats → alla, minst 1 rätt) – bara när **minst 3 klasser deltog** | "Andra/Tredje plats i Mattematchens klasskamp! …" |
| `lasresan-milstolpe` (#528) | milstolpen `100`/`250`/`500`/`1000` | klassen vars `expShards/*.lasresan` summerar till minst milstolpen | "Klassen har läst så många texter på Läsresan – tillsammans! …" |
| `larare` (#528) | slumpat id (`planLararPokal`) | lärarens val – egen `titel`, `detalj` = egen text, `motiv` | lärarens egen text |

**Beslut (#495):**
- **Oavgjort i Klasskampen = alla delade vinnare får pokalen** (samma
  poäng/elev på förstaplatsen, `winnerClasses`). Äldre `result` utan fältet →
  bara `winnerClass`. Ingen klass med rätt svar → ingen pokal.
- **Oavgjort i Live (`"draw"`) = ingen `live-vinst`** (oförändrat från #494).
- **`live-avklarat` bara i kooperativa lägen** där målet nåddes – ett vanligt
  tävlingsläge ger bara vinnaren en pokal (inte en "deltagarpokal" per match).
  I dag finns bara tävlingsläget `multiplication_0_10` → `live-avklarat` delas
  inte ut förrän ett läge med `cooperative: true` + `goalReached()` registreras
  (`src/live/game-modes.js`). Klassbonusen `"live"` (EXP) är oförändrad.

**Beslut (#528):**
- **Silver/brons kräver minst 3 deltagande klasser** (issue: "minst 3 resp. 2
  klasser"; tolkat så att en tvåklassmatch inte ger förloraren "silver";
  brons kräver i praktiken 3:e plats = minst 3). `buildResult` sparar
  `silverClasses`/`bronzeClasses`; äldre `result` saknar dem → ingen
  silver/brons i efterhand.
- **Läsresan-milstolpar räknas i absoluta tal (100/250/500/1000 godkända
  texter tillsammans), inte per elev**: reglerna kan inte räkna klassens
  elever, och "tillsammans" ska kännas gemensamt. En godkänd text = samma
  regel som klass-EXP:en (≥ 5/7 rätt): EXP-skrivningen från Läsresan ökar
  även shardens `lasresan` med 1. Räkningen startar vid rules-deploy (texter
  lästa före dess räknas inte). En liten klass tar längre tid – vill Elias
  normalisera kan trösklarna ändras på ett ställe (`LASRESAN_MILSTOLPAR` +
  listan i `kcPokalLasresan`).
- **Milstolparna delas ut av LÄRARKLIENTEN** (elever får aldrig skapa
  pokaler): när läraren öppnar klassen på lärarsidan (högst var 5:e minut per
  klass och flik), öppnar Klasscentret-sektionen eller går in i rummet.
  Pokalen kommer alltså nästa gång en lärare är inne – inte samma sekund som
  texten blir godkänd.
- **Ingen pokal för ny Klasscenter-nivå** (Elias: byggnaden räcker).
- **Lärarens pokal** (`delaUtLararPokal`, lärarsidan → klassen →
  Klasscentret → Pokaler): motiv `guld`/`stjarna`/`hjarta`/`medalj`, titel
  1–80, text ≤ 120. Bara den typen kan läraren ta bort (`taBortLararPokal`).
- **Troféhyllan = hedershyllan**: står shoppens Troféhylla (`trofehylla`) i
  rummets layout ritas klassens 6 finaste pokaler (typens `varde`, sedan
  nyast) IN I den (`hedersPokaler`), automatiskt – flyttade pokaler stannar
  där de flyttats. Den gratis pokalhyllan rymmer bara 3 (finast först);
  resten auto-placeras på väggen.

**Utdelningen (#495)** görs av lärarklienten som skrev källans `result`,
EFTER skrivningen (reglerna verifierar med `getAfter`), via dynamisk import
`kc-koppling.js pokalerEfterAvslut(kalla, kallaId, kallaDoc)` → fire-and-
forget, aldrig kastande (ett pokalfel stör aldrig avslutet):
- Mattematchen: `mm-teacher-data.js` `finishCompetition` + `archiveIfEnded`.
- Live: `live-data.js` `writeResultIfMissing` (bara klienten vars transaktion
  skrev `result`, samma ställe som `liveKlassBonus`).
Misslyckas utdelningen (nät/regler) görs inget nytt försök automatiskt –
`archiveIfEnded` gör inget när `result` redan finns.

#### `classCenters/{classId}/trophies/{typ}-{kallaId}`

| Fält | Typ | Beskrivning |
| --- | --- | --- |
| `typ` | string | pokaltypens id (se tabellen) |
| `kallaId` | string | källans dokument-id (tävling/session), `[A-Za-z0-9_-]{1,100}` |
| `titel` | string 1–80 | typens rubrik vid utdelningen ("Mattematchens mästare") |
| `detalj` | string ≤ 120 (valfri) | källans namn ("Mattematchen oktober 2026"); lärarens pokal: lärarens text |
| `motiv` | string (bara `larare`, #528) | `guld` \| `stjarna` \| `hjarta` \| `medalj` – konsten |
| `wonAt` | timestamp | serverns tid vid utdelningen |
| `awardedBy` | string | lärarens uid |

**Idempotent:** dokument-id = `"<typ>-<kallaId>"` (t.ex. `mm-klasskamp-<cid>`,
`live-vinst-<sid>`) → samma vinst ger alltid samma dokument. `delaUtPokal` är
EN transaktion: finns dokumentet → `ny: false`, inget skrivs; annars create.
Flera lärarklienter samtidigt (projektor + historikvy) ger en enda pokal.

**Regler (firestore.rules "Pokaler")**: läses av klassen och lärare. Create bara
av lärare (teacher-claim), aldrig update; delete bara typ `larare` av lärare
(#528). Fälten exakt enligt tabellen,
`wonAt == request.time`, `awardedBy == auth.uid`, id == `typ + "-" + kallaId`,
`typ` i `kcPokalTyper()`, och källan verifieras med `getAfter` (även när
pokalen skrivs i samma batch som `result`): status `finished` + vinnaren/
deltagandet enligt tabellen ovan. Elever kan inte skapa/ändra pokaler alls.
⚠️ Ny typ = `registreraPokaltyp` + typen i `kcPokalTyper()` + en gren i
`kcPokalVerifierad` (`test/kc-pokal-typer.test.js` failar om de glider isär)
+ rules-deploy. Tester: `test/kc-pokal-typer.test.js`, `test/kc-pokal-528.test.js`,
`test/firestore-rules-klasscenter-pokal.test.js`,
`test/firestore-rules-klasscenter-pokal-528.test.js`.
⚠️ DEPLOY KRÄVS: `firebase deploy --only firestore:rules` innan pokaler kan
delas ut live.

### Statistiktavlan (epic 3, #498)

En **fast möbel** i rummet (som pokalhyllan): inte köpbar, inte flyttbar, finns
i varje klass rum (även för gäster). Klick/tryck/Enter öppnar panelen
"Klassens statistik" (✕/Escape stänger, fokus tillbaka till tavlan). Siffrorna
står även direkt på tavlan. Kod: `src/klasscenter/kc-statistik.js` (rent),
`kc-statistik-data.js` + `kc-rum-statistik.js` (bara dynamiskt).

| Visas | Källa | Läsning |
| --- | --- | --- |
| Klassens totala EXP | summan av `expShards/{0..4}.exp` (`subscribeClassExp`, realtid) | ≤ 5 dok |
| Lösta uppgifter tillsammans | summan av `classProjections/{classId}.members.{uid}.plays` för klassens nuvarande `studentIds` | 1 dok (+ cachad `classes`) |
| Progress till nästa nivå | `progressTillNasta(exp, antalElever)` – nivå X → X+1, stapel + "50 / 175 EXP · 125 kvar"; högsta nivån → full stapel + "högsta nivån är nådd" | – |

**Varför ingen ny räknare (val b i #498):** elevernas `progress[area][mode].plays`
(höjs av `awardExercise` vid varje avklarad omgång) speglas redan in i klass-
projektionen vid varje belöning (`awardProjectionPatch` → `plays`, och self-heal
via `projectionEntryFrom`). Alltså: noll nya skrivningar, inga regeländringar och
O(1) läsning per klass. **Historiken finns från start:** en projektions-entry
skriven före #498 saknar `plays` → `completed` (antal avklarade övningar) räknas
som golv tills eleven spelar nästa gång. "Lösta uppgifter" = avklarade omgångar i
övningslägena (quiz, memory, para, räkna, äventyr …) – Läsresan, Mattematchen och
Live räknas inte där (de har egna aggregat) men ger klass-EXP. Projektionen är
klassmedlems-skrivbar som förut (#231) – samma förtroendenivå som byns
"övningar klarade"; `plays` ger ingen EXP och ingen nivå.

### Crowdfunding (epic 2, #486)

**Katalogen** ligger i kod: `src/klasscenter/kc-shop-items.js` (dynamisk –
`shop-items.js` är 400/400 rader och i bootgrafen). Åtta föremål `{ id, namn,
emoji, targetPrice, zon, storlek, art }`: klassfana 2000, troféhylla 2500,
lounge 3000, akvarium 4000, guldstaty 5000, flygel 6000, fontän 8000,
kristallkrona 10000. `zon` = `"golv"` | `"vagg"` (upphängt), `storlek` =
`{ w, h }` i procent av scenen, `art` = rit-nyckel (konsten: sub-issue B).
⚠️ `firestore.rules` (`kcPris`) har en kopia av id → pris; nytt föremål =
rad i båda + rules-deploy (`test/kc-fund-plan.test.js` failar om de glider isär).
Ändra aldrig priset på ett befintligt id (fund-dokumentet låser priset).

#### `classCenters/{classId}/fund/{itemId}`

| Fält | Typ | Beskrivning |
| --- | --- | --- |
| `targetPrice` | int | = katalogpriset, låst från första donationen |
| `fundedAmount` | int | insamlat, 0 < … ≤ `targetPrice` |
| `isUnlocked` | bool | `fundedAmount == targetPrice` (köpt) |
| `unlockedAt` | timestamp | serverns tid när målet nåddes (bara när köpt) |
| `lastDonationId` | string | donationsposten som skrevs i samma batch |

Läses av klassen och lärare (realtid "150 / 5000"). Dokumentet skapas vid första
donationen – saknat dokument = 0 insamlat (`normaliseraFunds`).

#### `classCenters/{classId}/donations/{autoId}`

| Fält | Typ | Beskrivning |
| --- | --- | --- |
| `uid` | string | donerande elev (= `auth.uid`) |
| `itemId` | string | föremålet |
| `amount` | int ≥ 1 | det faktiskt dragna (cappade) beloppet |
| `at` | timestamp | serverns tid |
| `kassa` | `true` (valfri) | **#526** betalt ur klasskassan (uid = kassören/läraren) i stället för elevens mynt |

Create-only (ingen ändring/radering, inte ens lärare → insamlat == summan
av posterna). **Läses bara av lärare** – för klassen är donationerna anonyma
(BESLUT, bara totalsumman syns). Återanvänd INTE `classProjects` (#331): dess
`contributions.{uid}` är läsbart för hela klassen.

**Donationen** (`korDonation` i `src/klasscenter/kc-fund-plan.js`, via
`donate(classId, itemId, amount)` i den dynamiska `kc-fund-data.js`): läs
`fund` + `studentData.coins` från servern → `planDonation` cappar beloppet
till min(begärt, det som saknas, saldot) (heltal ≥ 1; överskottet dras aldrig)
→ EN atomär batch: `coins` = `increment(−n)` + `kcDonation` =
`"<classId>/<donationId>"` (#500), ny donationspost, `fund` med
`fundedAmount` = `increment(+n)` (#493). Ingen transaktion: med en hel klass
samma sekund köade transaktionerna på `fund`-låset och gav upp. Relativa
värden räknas av reglerna mot det AKTUELLA läget → samtidiga givare under
målet går alla igenom direkt. Hann någon före så att cappningen/`isUnlocked`
inte längre stämmer nekar reglerna (`permission-denied`), och
`kc-omforsok.js` läser om och cappar om (upp till 10 försök, exponentiell
backoff med jitter; målet nått → `redan-kopt`, inget dras). Nekas ett
försök och nästa läser exakt samma läge är det ett verkligt nej (t.ex. ej
klassmedlem) → slutar direkt. Fel: `redan-kopt`, `for-lite-mynt`,
`ogiltigt-belopp`, `okant-foremal`, `nekad`.

**Regler (firestore.rules "KLASSCENTRET")**: `fund` skrivs bara av
klassmedlem och bara ihop med en NY donationspost (`lastDonationId` byts,
`!exists` före + `getAfter` efter): `fundedAmount` ökar exakt postens
`amount`, aldrig över `targetPrice` (== `kcPris`, oförändrat),
`isUnlocked == (fundedAmount == targetPrice)`, `unlockedAt == request.time`
när köpt, och ingenting alls när `isUnlocked` redan är sant. Donationsposten:
egen uid, klassmedlem, `amount` heltal ≥ 1, `at == request.time`, fundens
`lastDonationId` pekar på posten och samma skrivning sänker
`studentData/{uid}.coins` med exakt `amount` (≥ 0 kvar) och sätter
`studentData/{uid}.kcDonation == "<classId>/<donationId>"` – ett avdrag kan
bara betala EN donation (#500: utan markören delade flera donationer i samma
batch på ett avdrag). Annan klass/icke-medlem nekas (`isClassMember`).
Säkerhetsgranskningen: `docs/SAKERHET-klasscentret.md`.
**Kvarvarande begränsning:** `studentData.coins` är klient-skrivbart
(`isSelf`, utan fältvalidering) → reglerna garanterar *insamlat == summan av
donationerna* och att saldot sjunker lika mycket i samma skrivning, inte att
eleven "förtjänat" mynten.

**Klassens möbellåda** härleds: `unlockedItems(funds)` = katalogföremålen vars
`fund` har `isUnlocked` (inget eget dokument).

**Shoppens flik "🏛️ Klasscentrum"** (#488): `pages-shop.js` har bara fliken +
`import("./klasscenter/kc-shop-vy.js")`; vyn (+ `kc-shop-kort.js`, `kc-shop-vy.css`)
prenumererar med `subscribeFunds` och stänger den vid flik-/sidbyte. "Du har
bidragit med X" räknas lokalt i `localStorage` (`pp:kc:bidrag:<uid>:<classId>`,
per enhet) – inga andras uid läses. QA: `admin/qa-klasscentrum-shop.mjs`.
⚠️ DEPLOY KRÄVS: `firebase deploy --only firestore:rules` innan donationer
fungerar live.

### Klasskassan (#526)

Klassens gemensamma mynt. Fylls av Live-matchernas mynt-pris (`liveSessions.coinPrize`)
och läggs av klasskassörer/lärare på Klasscentrum-föremål – samma `fund`-mätare,
samma cap och samma "Köpt → möbellådan" som elevernas donationer. Elevernas egna
mynt påverkas aldrig. Logik + skrivplaner: `src/klasscenter/kc-kassa-plan.js`;
SDK: `kc-kassa-data.js` (dynamisk).

#### `classCenters/{classId}/kassa/saldo`

| Fält | Typ | Beskrivning |
| --- | --- | --- |
| `saldo` | int ≥ 0 | kassans saldo (ändras med `increment`) |
| `lastTxId` | string | historikposten som just ändrade saldot |

#### `classCenters/{classId}/kassaHistorik/{txId}` (create-only)

| `typ` | Fält | Id |
| --- | --- | --- |
| `"in"` | `kalla: "live"`, `sessionId`, `titel` (matchnamn ≤ 80), `belopp`, `at`, `av` (lärarens uid) | `live-<sessionId>` → en gång per match och klass |
| `"ut"` | `itemId`, `belopp`, `uid` (kassör/lärare), `at` | = donationspostens id |

**Insättning** (`korLivePris`, lärarklienten som skrev `result`): per klass i
`result.winnerClasses` EN batch: `kassa/saldo` `increment(+andel)` +
historik `in`, andel = `floor(coinPrize / antal vinnare)`. Finns posten redan
(annan projektor hann före) hoppas klassen över.

**Uttag** (`korKassaUt` via `laggFranKassan`): läs `fund` + saldot från servern,
cappa till min(begärt, det som saknas, saldot) → EN batch: saldo
`increment(−n)`, historik `ut`, donationspost `{…, kassa: true}`, `fund`
`increment(+n)`. Samtidiga skrivare körs om (`kc-omforsok.js`, 8 försök).

**Regler:** läses bara av klassen + lärare (gäster ser ingenting). Saldot ändras
bara ihop med en NY historikpost och exakt ±dess belopp, aldrig under 0. `in`:
bara lärare, sessionen `finished` med `startedAt`, klassen i `result.winnerClasses`,
`belopp == math.floor(coinPrize / antal)`, id `live-<sessionId>`. `ut`: lärare
eller kassör (klassmedlem i profilens `kassorer`), i samma batch som en
`kassa:true`-donation med samma id/belopp/föremål. Historiken kan inte ändras
eller raderas (inte ens av lärare). Tester: `test/firestore-rules-klasscenter-kassa.test.js`.
UI: kassarad överst i shoppens Klasscentrum-flik (`kc-kassa-vy.js`), lärarens
block "Klasskassan" under klassen (`teacher-class-kassa.js`). QA-seed:
`admin/qa-kassa-seed.mjs`. ⚠️ DEPLOY KRÄVS: `firebase deploy --only firestore:rules`.

### Gemensam layout + historik (epic 2, #489)

Ren logik + skrivplan: `src/klasscenter/kc-layout-plan.js`; Firestore (bara
dynamiskt): `src/klasscenter/kc-layout-data.js` – `subscribeLayout`,
`getLayout`, `saveLayout`, `listHistory`, `restoreLayout`, `kanInreda`,
`getInredningSparr`, `setInredningSparr`.

#### `classCenters/{classId}/layout/current`

| Fält | Typ | Beskrivning |
| --- | --- | --- |
| `placedItems` | map | `{ "<itemId>" \| "pokal-<trophyId>": { x, y, z } }` – x/y tal 0–100 (procent av scenen, som `studentData.room.placements`), `z` heltal 0–999 (ritordning, högre = framför). Högst 16 poster: 8 katalogföremål + högst 8 **flyttade** pokaler (#497). Pokaler som ingen flyttat sparas inte – de auto-placeras på pokalhyllan (äldst först) av `kc-pokal-placering.js`. |
| `version` | int | 1, 2, 3 … (+1 per sparning; saknat dokument = version 0) |
| `updatedBy` | string | den som sparade (= `auth.uid`, elev eller lärare) |
| `updatedAt` | timestamp | serverns tid |

#### `classCenters/{classId}/layoutHistory/{0..9}`

| Fält | Typ | Beskrivning |
| --- | --- | --- |
| `placedItems` | map | samma layout som `current` fick i den sparningen |
| `version` | int | versionen; dokument-id = `version % 10` |
| `savedBy` | string | den som sparade |
| `savedAt` | timestamp | serverns tid |

**Ringbuffert:** varje "Spara" = EN transaktion (`korSparning`) som läser
`current` och skriver `current` (version + 1) och slot `version % 10` – alltid
de 10 senaste, inga raderingar (version 11 skriver över slot 1, version 20
slot 0). **"Återställ"** (`restoreLayout(classId, slot, { historikVersion })`)
läser sloten i samma transaktion och skriver den som en NY version
(`historikVersion` = versionen som listan visade; har ringbufferten skrivit
över sloten sedan dess → `historik-andrad`, inget skrivs, listan laddas om –
#493) → återställningen hamnar
själv i historiken och kan ångras. Föremål som inte finns i möbellådan tas
bort vid återställning. Båda skrivningarna är `set` UTAN merge – annars
slår Firestore ihop den nästlade `placedItems`-kartan med den gamla.

**Samtidighet (BESLUT: senaste vinner, med historik):** sparar två samtidigt
körs den ena transaktionen om med färska värden (även när reglerna svarar
`permission-denied` i stället för en vanlig krock – upp till 8 försök via
`kc-omforsok.js`; oförändrad version + nekad = verkligt nej, slutar direkt) → två
hela versioner i följd, båda i historiken, den senaste syns. Aldrig en
blandad layout (hela kartan ersätts, reglerna kräver version = gammal + 1).
Vill rum-UI:t (sub-issue E) hellre varna skickas `{ forvantadVersion }` (den
version som visades) → `kod: "krock"` ("Någon annan sparade nyss – laddar
om rummet.") och ingenting skrivs.

**Möbellådan:** klienten (`validatePlacedItems`) godtar bara nycklar som finns
i `unlockedItems(getFunds(classId))`; okänd/ej upplåst/fel form → Fel med
`kod` (`okant-foremal`, `ej-i-ladan`, `ogiltig-position`, `for-manga`,
`ogiltig-form`), positionen klamras. `"<itemId>#<n>"` (extra exemplar, som
rummet) stöds i planmodulen, men crowdfunding ger ett exemplar per föremål
och reglerna godtar bara katalog-id:n – flera exemplar kräver regeländring.

**Regler (firestore.rules "KLASSCENTRET" → layout):** läses av klassen och lärare.
 Skrivs av lärare (`isTeacher`, som övriga lärarregler – det
finns ingen lärare↔klass-koppling i dag), eller klassmedlem
(`isClassMember`) som inte står i `inredningSparr`. `current`: bara de fyra
fälten, `version == gammal + 1` (create: 1), `updatedBy == auth.uid`,
`updatedAt == request.time`, och `getAfter(layoutHistory/{version % 10})` har
samma `version`/`placedItems`/skribent/tid. Historikslot: id ∈ 0..9 ==
`version % 10`, och `getAfter(current)` har just den versionen skriven nu
(`updatedAt == request.time`) → en slot kan aldrig skrivas ensam.
`placedItems`: nycklar ⊆ `kcKatalog` (samma karta som `kcPris`) plus högst 8
`pokal-<typ>-<kallaId>` (typ ∈ `kcPokalTyper`, EN regex över de joinade
nycklarna; att pokalen finns kontrolleras inte – budget), ≤ 16 poster, varje
post exakt `{x, y, z}` med intervallen ovan (`kcPosOk` per index i
`values()` – `test/kc-layout-plan.test.js` failar om taket och raderna glider
isär). 🔴 Reglernas tak är 1000 uttryck per skrivning: den gamla kontrollen
nekade redan ett rum med alla 8 föremål (#497 fixade, mätt i emulatorn). Att föremålet är
*upplåst* kollas bara i klienten (reglerna kan inte loopa över `fund`) – en
fuskande elev kan som mest ställa en ej köpt möbel i rummet. Radera = lärare.
Tester: `test/kc-layout-plan.test.js`, `test/firestore-rules-klasscenter-layout.test.js`.
⚠️ DEPLOY KRÄVS: `firebase deploy --only firestore:rules` (layout + klassprofilen).

---

## Prov (#738–, epic #737)

Spec: [`docs/UTVECKLINGSUPPDRAG_PROV.md`](UTVECKLINGSUPPDRAG_PROV.md) §3. API,
statusflöde och frågetypsregistret: [`docs/PROV.md`](PROV.md). Logiken bor i
`src/prov/` (laddas bara med `import()`).

| Dokument | Fält | Skriver |
| --- | --- | --- |
| `prov/{provId}` | `namn` (1–80), `beskrivning?`, `amne?`, `arskurs?` (`"ak1".."ak9"`), `fragor` (≤ 60, **med facit**), `installningar` `{ poang, visaPoangForElev, nivaer, visaFacit, visaKriterier, stavningskontroll, stavfel, tidsgransMin, granser: { gul, gron }, mynt }` (#762: `visaPoangForElev` (standard true) = "(4 p)" per fråga och "Provet ger högst 32 poäng" för eleven, `visaKriterier` (standard false) = fritextens poängkriterier i elevens resultat; frågornas `poang` 0,5–20 i steg om 0,5, typen `avsnitt` `{ id, typ, titel, instruktion? }` utan poäng, fritextens `kriterier?: ["1 p: …"]`; #759: `stavfel` = `"auto"` (standard – ett stavfel ger halva poängen som förslag) / `"sjalv"` (inget förslag, läraren rättar); #764: `felKortsvarFel` (standard true) = "Rätta alla" rättar kortsvar som inte stämmer som fel (false = lämnas åt läraren); `granser` = färggränserna i hela procent, `0 < gul < gron ≤ 100`, standard `{ gul: 60, gron: 85 }`; saknade fält = standarden; #746: `mynt` = `{ typ: "inga" }` (standard) / `{ typ: "fast", antal: 1–200 }` / `{ typ: "poang", antal: 1–20 }`), `createdBy`, `createdByName`, `skapad`, `uppdaterad` | ägaren (admin: alla) |
| `provTillfallen/{t}` | `provId`, `provNamn`, `classId`, `createdBy`, `createdByName`, `status` (`forberett`/`oppet`/`stangt`), `fragor` (**utan facit**, `utanFacit`), `installningar` (kopia av provets – #759: `stavfel` och `granser` valideras som på provet; `granser` ändras också av Översiktens reglage), `tidsgransMin` (null eller 5–240), `oppnad?`, `stangd?`, `skapad` (#740), `fokus: { pa, doljOvrigt }` (#740: lås klassen när provet öppnas), `rattStatus?: { antal, rattade, tillbaka }` (#741: räkneverket "18 av 24 rättade" för listan Provtillfällen, skrivs med rättningens sparningar; #807: `antal` = inlämnade, skrivs även vid Stäng och Öppna igen), `attRatta?` (#807: `antal > rattade` – märket "Prov 18" och "Att rätta" frågar `where classId in … + attRatta == true`), `extraTid?: { [elevUid]: minuter }` (#748: 1–240, elevens egen tidsgräns = `tidsgransMin` + extra), `elevIds?` (#748: omprov – 1–100 elever, byts aldrig; bara de startar och skriver), `omprovAv?` (#748: det ursprungliga tillfället – samma prov och klass, självt inget omprov, byts aldrig; pluggmynten delar dess kvitto), `helskarm?` (#810: helskärmsläget, saknas = på), `helskarmUndantag?: [uid]` (#810: eleverna som skriver utan helskärm, ≤ 100) | lärare med klassen |
| `provTillfallen/{t}/privat/facit` | `facit: { [fragaId]: … }`, `bedomningsstod: { [fragaId]: "…" }`, `kriterier?: { [fragaId]: ["1 p: …"] }` (#762: fritextens poängkriterier, bara när provet har några). #764: facit i efterhand ("Godkänn även") lägger till i `facit[fråga].godkanda` (lucktext: `luckor[i].godkanda`), högst 30 per lista; reglerna godtar bara de tre fälten | lärare med klassen |
| `provTillfallen/{t}/svar/{elevUid}` | `elevId`, `classId`, `startad` (serverns tid), `uppdaterad` (serverns tid vid varje elevskrivning), `svar: { [fragaId]: … }` (≤ 60), `inlamnad`, `inlamnadAt?`, `inlamnadNar?` (`elev`/`tid`/`stangt`), `flikbyten?` (#748: hur många gånger eleven lämnade provfliken, heltal 0–10 000 – bara information; #810: med helskärmsläget = antalet pauser, en räknare), `pausad?` (#810: true = provet är pausat, reglerna nekar sparning), `pausadAt?` (serverns tid), `pausOrsak?` (`helskarm`/`flik`/`fokus`), `pausLogg?: [{ at: ms, orsak }]` (≤ 200, till rättningen), `slapptInAt?` (serverns tid när läraren släppte in), `helskarmFel?` (true = helskärmen gick inte vid starten) | eleven (läraren: bara inlämnad-fälten vid stängning och `pausad`/`slapptInAt` vid "Släpp in") |
| `provTillfallen/{t}/rattning/{elevUid}` | `elevId`, `classId`, `provNamn`, `fragor: { [fragaId]: { poang?, ratt?, kommentar?, auto, autoRattad? } }`, `totalPoang?`, `maxPoang?`, `niva?` (`EG`/`G`/`MG`/null), `helhetskommentar?` (≤ 4000), `aterlamnad`, `aterlamnadAt?`, `facit?` (kopieras in vid tillbakalämning om visaFacit), `kriterier?` (#762: privat/facit.kriterier, kopieras in vid tillbakalämning om `installningar.visaKriterier`), `provInfo?: { datum, granser: { gul, gron }, andel }` (#742: tillfällets datum i ms, färggränserna och elevens andel 0–1 av de bedömda frågorna, `null` = inget bedömt – för statistikfliken "Prov"), `myntUtbetalt?` (#746: heltal 0–200, spegel av kvittot nedan – bara utbetalningen ändrar det, ångra rör det inte). Inga andra fält. `auto: true` = automatiskt förslag som läraren inte godkänt än; `auto: true, autoRattad: true` = rättat av "Rätta alla automatiska frågor" (#764, räknas som bedömt, etiketten "Auto"). `poang` och `totalPoang`/`maxPoang` i steg om 0,5 (#764: reglerna kräver total ≤ max). `facit`, `kriterier` och `aterlamnadAt` finns **bara** när `aterlamnad == true` (reglerna, #741) | lärare med klassen |

- Svarens form per frågetyp (flerval = index, flerval-flera = lista med index,
  santfalskt = bool, kortsvar/fritext = text, lucktext/para = lista med texter,
  ordna = elevens ordning) står i `src/prov/typer/<typ>.js`.
- Inga listor i listor (Firestore): lucktextens facit är `luckor: [{ godkanda: […] }]`.
- Collection group-frågor på `rattning`: eleven `elevId == uid, aterlamnad == true,
  orderBy aterlamnadAt desc, limit 10` (sammansatt index) och läraren
  `classId == klassen` (fältundantag) – båda i `firestore.indexes.json`.
- **Pluggmynt per prov (#746)**: kvittot `studentData/{elevUid}/provMynt/{t}` =
  `{ total, tillfalleId, classId, at, by }` – den löpande summan som betalats ut för
  tillfället (bara uppåt, högst 200), skrivs av läraren med klassen i samma
  transaktion som `studentData.coins` (+ `lastProvMynt` = tillfället) och
  `rattning.myntUtbetalt` (`src/prov/prov-mynt-pay.js`). Eleven och läraren läser;
  bara admin raderar. Se docs/PROV.md "Pluggmynt". Omprov (#748): `{t}` är alltid
  det URSPRUNGLIGA tillfället (`omprovAv`); ett omprov skriver ursprungets kvitto
  med `senast` = omprovet och betalar bara det som överstiger `total`.
- ⚠️ DEPLOY KRÄVS: `firebase deploy --only firestore:rules,firestore:indexes`.

---

## Läxor (#937–, epic #936)

Spec: [`docs/UTVECKLINGSUPPDRAG_LAXOR.md`](UTVECKLINGSUPPDRAG_LAXOR.md) §3. Beslut,
bilagetypregistret och modulerna: [`docs/LAXOR.md`](LAXOR.md). Logiken bor i
`src/laxor/` (laddas bara med `import()`). Regler: `firestore.rules` (`match /laxor`,
testnyckel LX) och `storage.rules` (filerna, LS).

| Dokument | Fält | Skriver |
| --- | --- | --- |
| `laxor/{laxaId}` | `classId` (en klass – flera klasser = en läxa per klass), `createdBy` (uid), `titel` (1–80), `amne` (null eller ≤ 40 tecken, valfri etikett "Svenska", "Engelska" …), `beskrivning` (0–500), `bilagor` (1–6, se nedan), `synligFran` (tid – eleverna ser läxan från och med den; standard = när den sparas), `klarTill` (tid – slutdatumet, sparas som dagens slut 23:59:59 så att "till fredag" blir försenad först på lördagen), `arkiverad` (bool), `myntPa` (bool, standard true – ger träningen Pluggmynt, E3), `skapad?`, `andrad?` (tider). Inga andra fält. `classId` och `createdBy` byts aldrig | lärare med klassen |
| `laxor/{laxaId}/elev/{elevUid}` | `classId` (= läxans), `klar` (bool), `klarNar?` (tid eller null), `glosor?: { [bilagaId]: { basta: 0–100, forsok, senast } }` (≤ 6), `tabell?: { [bilagaId]: { basta (flest rätt i rad), ratt (totalt), forsok, senast } }` (≤ 6), `bonusar?: ["glosor80:<bilagaId>", "glosor100:<bilagaId>", "tabellmal:<bilagaId>"]` (Pluggmynt-bonusar som getts, #944 – får bara växa, inga dubbletter, ≤ 18, bara den formen; skrivs i samma transaktion som bonusens mynt), `uppdaterad` (= serverns tid vid varje skrivning). Inga andra fält | eleven själv (läraren läser och raderar) |

Bilagorna (`bilagor[i]`, alltid `{ id, typ, …typens fält }`; `id` matchar
`^[A-Za-z0-9_-]{1,40}$` och är nyckel i bockens `glosor`/`tabell` och i bonusarna –
byts aldrig när läxan redigeras):

| `typ` | Fält |
| --- | --- |
| `pdf` | `filId`, `filnamn` (≤ 200), `storlek` (byte, < 15 MB), `mime` (`application/pdf`, `image/jpeg`, `image/png`, `image/webp`), `sokvag` (`laxor/{classId}/{laxaId}/{filId}.{pdf\|jpg\|png\|webp}` – alltid läxans egen mapp, reglerna kontrollerar det) |
| `lank` | `url` (bara `https://`, ≤ 2000), `rubrik` (≤ 100, "" = ingen) |
| `text` | `text` (1–2000, enkel formatering) |
| `glosor` | `fran`, `till` (kolumnrubrikerna ≤ 30, standard "Svenska"/"Engelska"), `par: [{ a, b }]` (2–40 ordpar, ord ≤ 100) |
| `tabell` | `tabeller` (heltal 0–10, 1–11 st, sorterade, unika), `division` (bool), `mal` (rätt i rad, 1–100, standard 20) |
| `plugga` | `subjectId`, `areaId`, `mode` (spelläge eller null) |

- **Filer i Storage:** `laxor/{classId}/{laxaId}/{filId}.{ext}`. En fil hör till
  exakt en läxa i en klass. "Samma PDF till flera klasser" laddas upp en gång per
  klass (docs/LAXOR.md, beslut 2). Läraren raderar filerna och bockarna själv
  (klientbatch) när läxan raderas.
- Typernas fält valideras i klienten (`validateLaxa`, `src/laxor/laxa-validera.js`);
  reglerna kontrollerar läxans gränser, bilagornas `id`/`typ` och pdf-sökvägen.
- Elevens lyssnare måste fråga `classId == …`, `arkiverad == false` och
  `synligFran <= nu` (annars nekar reglerna frågan) – sammansatt index i C.
- ⚠️ DEPLOY: `firebase deploy --only firestore:rules,storage` före webben.

## Fråga klassen (#930–, epic #929)

Spec: [`docs/UTVECKLINGSUPPDRAG_FRAGA_KLASSEN.md`](UTVECKLINGSUPPDRAG_FRAGA_KLASSEN.md) §2–§4.
Logiken bor i `src/fraga/` (laddas bara med `import()`, `test/fraga-grund.test.js`).
Inga Cloud Functions – allt är klientskrivningar som reglerna släpper in (testnyckel FK).

| Dokument | Fält | Skriver |
| --- | --- | --- |
| `fragestunder/{fsId}` | `classId`, `createdBy` (lärarens uid; båda byts aldrig), `titel` (1–80; tom i formuläret = första frågans text), `fragor` (1–10, `[{ id, typ, text, …typens fält }]`, se nedan – ändras bara medan `status == "forberedd"`), `visning` (`live`/`tyst`), `anonym` (bool, standard true – lärar-UI:t visar aldrig namn), `visaForElever` (bool, standard false), `status` (`forberedd` → `oppen` → `stangd`, `stangd` → `oppen`), `skapad`, `oppnad?`, `stangd?` (serverns tid), `resultat?` (sammanställningen `{ antalSvar, fragor: { [fragaId]: … } }` utan uid – skrivs av läraren när frågestunden stängs med `visaForElever`; bara tillåtet när den är stängd och `visaForElever == true`, tas bort vid Öppna igen), `karnaVersion?` (heltal 1–1000, #951: `KARNA_VERSION` i `src/fraga/delat.js` när frågestunden sparades; saknas i äldre = 1) | lärare med klassen |
| `fragestunder/{fsId}/svar/{elevUid}` | `classId` (= frågestundens, för raderingen), `svar: { [fragaId]: typens svarsvärde }` (nycklarna `f1`–`f10`), `uppdaterad` (serverns tid vid varje skrivning). Inga andra fält. Ett dokument per elev = en röst per elev; eleven ändrar sig så länge frågestunden är öppen | eleven själv |

Frågorna och svaren per typ (`src/fraga/typer/<typ>.js`, registret `src/fraga/fragetyper.js`):

| Typ | Frågans fält | Elevens svar | `sammanstall` ger |
| --- | --- | --- | --- |
| `rosta` 🗳️ Rösta | `alternativ: [{ text (≤ 60), emoji? }]` (2–8, unika), `flera` (bool) | `[index, …]` stigande, högst ett utan `flera` (`[]` = inte svarat) | `{ antal, alternativ: [{ index, text, emoji, antal, procent }], vinnare: [index] }` |
| `onska` 💭 Önska | `exempel?` (≤ 80) | `["önskan", …]` högst 3 à 80 tecken, inga dubbletter | `{ antal, totalt, grupper: [{ nyckel, text, antal }] }` – identiska önskningar sammanslagna |
| `skala` ⭐ Tyck till | `minEtikett?`, `maxEtikett?` (≤ 30), `stil` (`stjarnor`/`smileys`) | `1`–`5` eller `null` | `{ antal, fordelning: [n1 … n5], medel }` |

- Frågornas `id` är `f1` … `f10` efter plats; numreringen görs om vid varje sparning
  (frågorna kan bara ändras när det inte finns svar). Reglerna känner igen exakt de nycklarna.
- Formen på varje svar rensas i klienten (`rensaSvar`) och räknas om vid
  sammanställningen, så trasiga värden syns aldrig. Reglerna begränsar bara storleken.
- Radera = klientbatch: alla `svar` först, frågestunden sist (som Prov).
- Inga listor i listor någonstans (Firestore) – inte heller i `resultat`.
- ⚠️ DEPLOY KRÄVS: `firebase deploy --only firestore:rules` före webben.

### API för sidorna (B–E)

Allt importeras med `import()`. DOM-fritt och testat (`test/fraga-typer.test.js`, `test/fraga-ordmoln.test.js`):

- `fragetyper.js`: `FRAGETYPER`, `TYP_IDS`, `fragetyp(id)`. Varje typ: `id, namn, ikon, beskrivning,
  validera(fraga) → { ok, fel: { [fält]: text }, value }, tomtSvar(), rensaSvar(svar, fraga),
  arBesvarad(svar), svarText(svar, fraga) → CSV-cellen ("" = inte svarat), sammanstall(allaSvar, fraga), renderElev(fraga, svar, { onChange }) → element (.fkv-),
  renderResultat(fraga, sammanstallning, { projektor }) → element (.fkl-, projektorn .fkp-)`.
- `fraga-modell.js`: `SAMLING`, `SVAR`, `STATUS`, `VISNING`, `FRAGA_IDS`,
  `validateFragestund(formulär) → { ok, fel, value }` (felen per fält med sökväg: `classId`, `titel`,
  `visning`, `fragor`, `fragor.0.text`, `fragor.1.alternativ.3` …), `statusOvergangOk(före, efter)`,
  `kanAndraFragor(fs)`, `kopiaAv(fs, classId)`, `tomtSvar(fragor)`, `rensaSvar(svar, fragor)`,
  `harSvarat(svar, fragor)`, `besvarade(svar, fragor)`, `sammanstallFragestund(fragor, svarDocs)
  → { antalSvar, fragor: { [id]: … } }`, `autosparare(spara, { vantan: 600, onStatus })
  → { andra(svar), flush(), avbryt() }` (status `sparar`/`sparat`/`fel`).
- `fraga-csv.js` (#933): `resultatCsv({ fragor, svarDocs, anonym, namn }) → text` (en rad per svar,
  semikolon, UTF-8 BOM, CRLF; anonym = ingen namnkolumn och raderna sorterade på innehållet),
  `csvFalt(v)`, `csvFilnamn(titel, klass)`.
- `ordmoln.js`: `normOnskan(text)`, `grupperaOnskningar(texter)`, `byggOrdmoln(grupper, { max })
  → { ord: [{ nyckel, text, antal, niva 1–5, vikt 0–1 }], ovriga }`, `molnOrdning(ord)`.
- `fraga-data.js` (Firestore). Läraren: `skapaFragestund(formulär, uid, { oppna })` → id (kastar
  `err.fel` vid valideringsfel), `sparaFragestund(fs, formulär)` (bara förberedd), `listaFragestunder(classIds)`,
  `hamtaFragestund(id)`, `lyssnaFragestund(id, cb)`, `oppnaFragestund(fs)`, `stangFragestund(fs)`
  (publicerar `resultat` om `visaForElever`), `publiceraResultat(fs)`, `sattVisaForElever(fs, pa)`,
  `sattVal(fs, { anonym, visning })`, `kopieraFragestund(fs, classId, uid)` → id,
  `raderaFragestund(fs)`, `hamtaSvar(fsId)`, `lyssnaSvar(fsId, cb)` (EN lyssnare, §8).
  Eleven: `lyssnaOppnaFragestunder(classIds, cb)` (menyns EN lyssnare), `hamtaMittSvar(fsId, uid)`,
  `sparaSvar(fs, uid, svar)` (via `autosparare`).

### Resultatvyn (#933, §5.4)

- `#/larare/fraga/resultat?id=` (`src/fraga/larare/fkl-resultat.js`, lat via `page-larare-fraga.js`):
  frågestunden + klasslistan läses en gång, sedan EN `lyssnaSvar` som stängs vid hash-byte.
  "14 av 22 har svarat" (klassens `studentIds`), en sektion per fråga med typens `renderResultat`.
  Med namn (`anonym == false`): elevernas namn läses en gång och vyn listar vilka som inte svarat.
  Anonym: namnen läses aldrig – varken i vyn eller i CSV:n. **Exportera** → `resultatCsv`.

### Eleven (#932, §6)

- Menylänken **Fråga klassen** 💬 (`NAV_LANKAR` i `ui.js`, `villkor: "fraga"`) syns bara när
  klassen har en öppen frågestund: `getFragaVisible` laddar `src/fraga/fraga-watch.js` lat
  (`fragaForMe(meId)`, `onFragaChange(fn)`, EN `lyssnaOppnaFragestunder`). Ny öppen → flash.
- Ingen modul i `STUDENT_MODULES` (inte av/på-bar, inte opt-in). `ALLTID_OPPNA` i
  `gamemode-visibility.js` gör att `sparrMal` (routerns grind, samma fil) och menyns lås-filter
  alltid släpper igenom `#/elev/fraga` – fokusläge och veckoschema inräknade (`test/fraga-grind.test.js`).
- Svarssidan `#/elev/fraga[?id=]` (`src/fraga/elev/page-elev-fraga.js`, val i `fkv-logik.js`):
  läser elevens eget svar en gång, sparar med `autosparare`. Stängd: läser frågestunden en gång
  och visar `resultat` om `visaForElever` (aldrig namn). Eleven läser aldrig `svar` från andra.

---

## Datamodulens API (`src/data.js`)

Övriga delar återanvänder dessa funktioner:

**Session / inloggning**
- `login(username, password, remember)` → `{ ok, student }` eller `{ ok:false, error }`
  (`remember=true` sparar sessionen i `localStorage`, annars i `sessionStorage`)
- `logout()`, `isLoggedIn()`, `getSession()`, `currentStudentId()`

**Coins**
- `getCoins()`, `addCoins(n)` → nytt saldo (coins dras vid köp via `butikKop`, se Shop nedan)

**XP / nivå** – Firestore-delen i systermodulen [`src/data-xp.js`](../src/data-xp.js) (som `data-pet.js`)
- `getXp()` → elevens samlade XP; `addXp(n)` → nytt totalt XP (transaktion, samma
  mönster som `addCoins`; migrerar automatiskt elever utan `xp`-fält ur `progress`).
- XP delas ut i `awardExercise()` (`src/game-shared.js`): full pott första gången en
  övning klaras, 80 % vid omspel (medvetet produktbeslut, som coins).
- Nivåkurvan (obegränsad, stigande) + XP-potten per övning ligger i
  [`src/leveling.js`](../src/leveling.js): `xpForLevel(L)`, `levelForXp(xp)`,
  `xpIntoLevel(xp)` → `{ level, intoLevel, neededForNext, progressRatio }`,
  `xpForExercise(stars)`, `XP_BASE`/`XP_PER_STAR` (justerbar balans, kommenterad tabell).

**Framsteg**
- `getProgress()`, `saveProgress(areaId, gamemode, result)`

**Shop / ägda saker**
- Alla köp (varor, ägg, värmelampa, äpple, djur, gårdsdjur, gårdsuppgraderingar,
  mysteryboxar) går via callablen **`butikKop`** (#854): `kop(itemId)` i
  [`src/butik-kop.js`](../src/butik-kop.js) (laddas lazy) → `{ ok, coins, owned?, counts?,
  pets?, animals?, farm?, appleCount?, item?, duplicate?, refund?, error? }`. Priset tas ur
  katalogen och mysterylådan lottas på servern (`kopVara` i [`src/butik-core.js`](../src/butik-core.js),
  en transaktion – ingen täckning → `ok:false`). **Single-saker**: redan ägd = no-op.
  **Multi-saker** (möbler/dekor): varje köp ökar `ownedCounts[id]` med 1. Ägg, vanliga djur
  och gårdsdjur skriver också ägarbeviset `agdaDjur.<uid> = <varu-id>` (läses från B4, epic #851).
- `ownedCount(data, id)` – antal ägda exemplar av en sak (multi-medveten, bakåtkompat: id i `ownedItems` = 1).
- Katalogen (kategorier, priser, emoji) ligger i [`src/shop-items.js`](../src/shop-items.js).
- **Möbelflikens sub-flikar** (#922): Kök · Matplats · Mat (#925) · Vardagsrum · Sovrum · Badrum ·
  Förvaring & övrigt = `MOBLER_UNDERGRUPPER` i `shop-items.js`. Varje möbel (`category:
  "mobler"`, ej samlingsvara) har `undergrupp: "<id>"` (t.ex. `"kok"`). **En ny möbel
  taggas med sin `undergrupp`** – annars faller `test/mobler-undergrupper.test.js` (i
  butiken hamnar en otaggad möbel i "Förvaring & övrigt"). Ren UI-gruppering: inget sparas,
  köp/placering oförändrade; vald sub-flik minns i `localStorage` (`pp:shop:moblerFlik`).
  Säsongsmöbler (`collection`) taggas inte – de visas i sin samlingsflik.
- **Köksmöblerna** (#923): tolv `kok-*` i Kök, katalog i [`src/kok-katalog.js`](../src/kok-katalog.js)
  (lazy: `registreraKok` i `art-furniture-vyer-kok.js` slår in dem via `loadCollectionArt`;
  servern läser filen via `functions/butik/`). Två katalogflaggor: `vagg: true` = hänger
  på väggen (väggskåp, fläkt, hylla) och `rad: "bank"`/`"vagg"` = hör till en rad: i 2D-rummet
  snäppte de kant i kant. Kylskåpet är också `rad: "bank"`. Inget nytt sparas.
- **Matplatsens möbler** (#924): 8 vanliga möbler i sub-fliken Matplats (bordslopare,
  barstol, koksstol, barnstol, matbank, cafebord, rundbord, langbord; 30–180 mynt) i en
  EGEN katalogfil [`src/matplats-katalog.js`](../src/matplats-katalog.js) (shop-items.js är
  vid 400-radersgränsen). Webben slår in dem lazy (`registreraMatplats()` i
  `art-furniture-matplats.js` via `loadCollectionArt()`, bootgrafen orörd); `butikKop` läser
  samma rader (`LAZY_VAROR` i butik-core.js, kopian i functions/butik/). Köksstol, barnstol,
  bänk och långbord har ⟳ fyra riktningar (`art-furniture-vyer-matplats.js`): sidan tittar
  åt höger, så en stol till vänster om bordet vrids till `rot: 1`, till höger `rot: 3`,
  framför `rot: 2`. Ritordningen i rummet är placeringsordningen – det som står bakom ett bord
  ska placeras före bordet (ställ ut bordet ur lådan igen så ritas det överst). Inget nytt sparas: vanliga `ownedItems`/`ownedCounts`/`placements`.
- **Dekormat** (#925): tio rätter man ställer ut och **äter** (mat-kakor, mat-bullar,
  mat-glass, mat-frukt, mat-mackor, mat-pannkakor, mat-soppa, mat-tacos, mat-pizza,
  mat-tarta; 25–70 mynt) i den egna sub-fliken **🍰 Mat** (efter Matplats), katalog i
  [`src/mat-katalog.js`](../src/mat-katalog.js) (lazy: `registreraMat()` i `src/art-mat.js` via
  `loadCollectionArt()`, bootgrafen orörd; `butikKop` läser samma rader via `LAZY_VAROR`).
  Katalogflaggan `mat: true` gör rätten till **single-sak** (`isMultiItem` nej, köps EN gång,
  vanligt `ownedItems`, inget förbrukas) och låter den stå fritt i rummet (på ett bord, en
  bänk eller golvet – inte golvzonen) och ritas ovanpå möblerna. Ingen djurmat: rör aldrig
  `appleCount`, `floorApples`, `data-pet.js` eller djuren.
  - **Tryck på rätten i Mitt rum = en tugga** (`src/rum3d/rum-mat.js`, `tugga` i `rum-andra.js`). Konsten har fyra
    steg: hel → 3/4 → 1/2 → 1/4 (`itemSvg(id, { steg })` och receptet i 3D), med "Nom!"-bubbla och ett kort
    ljud (`sound.nom()` i fx.js, följer ljud av/på). Tuggan efter 1/4 äter upp rätten: den
    försvinner ur rummet och ligger **hel i lådan** igen – kan ställas ut och ätas igen.
  - **Datamodell – billigaste regelsäkra valet:** eftersom rätten köps en gång ÄR id:t dess
    placering, så steget sparas per rätt i top-level-fältet `studentData.matTugg = { <id>:
    1|2|3 }` (saknas = hel) i stället för på placeringen – en tugga är EN fältväg
    (`matTugg.<id>`), rummet skrivs inte om, och reglerna kan pröva just den ändrade
    nyckeln. Fjärde tuggan tar bort `matTugg.<id>` **och** rättens nyckel i `tre.saker` i samma
    `updateDoc` (`src/rum3d/rum-spara.js`), så en omladdning aldrig ser en hel rätt kvar i rummet eller ett
    steg på en rätt i lådan. Läggs en halväten rätt i lådan behåller den sitt steg
    (man kan inte o-äta) och visas så i lådan; `matSteg(sd, id)` läser steget (0–3).
  - **Regler** (`matTuggOk` i firestore.rules, på elevens create/update): bara de tio id:na,
    bara rätter i `ownedItems`, heltal; en ny/ändrad nyckel = exakt gamla steget + 1 (0 = hel)
    och högst 3; en borttagen nyckel bara från 3 (uppäten). Hoppa över, backa, nollställa
    fältet och främmande nycklar nekas. Bara ändrade nycklar prövas (gränsen 1000 uttryck).
    Klasskamrater skriver aldrig studentData – **kamratbesöket** (`rum3d/besok-sida.js`)
    visar rätten i sitt steg men har ingen tugga. Listan i reglerna = `MAT_VAROR`
    (`test/dekormat.test.js`). Placeringen själv valideras inte (som alla placeringar).
  - **Deploy:** rules → functions (`butikKop` säljer rätterna) → webb. De gamla reglerna
    prövar inte `matTugg` alls, så reglerna ska ut först; utan functions-deployen säger
    butiken att varan inte finns.

**Avatar-påklädnad**
- `getAvatarItems()`, `saveAvatarItems(itemIds)` – vilka klädsaker som bärs på avataren.
  Rendera avataren med `avatarMarkup(avatarId, itemIds)` från `src/avatars.js`.

**Rum**
- `getRoom()`, `saveRoom(room)` – **grundrummet (rum 0)**. `room = { placements: { [key]: { x, y } }, paletteId, window }` (`key` = sak-id eller `"<id>#<n>"` för extra exemplar),
  där `x`/`y` är procent (0–100) så rummet ser likadant ut på alla skärmar.
  `saveRoom` skriver varje angivet fält med dot-path (`room.placements` osv.) –
  utelämnade fält (t.ex. `paletteId`) lämnas orörda. Paletterna för hus & väggar
  ligger i `src/room-palettes.js`; golvet färgas aldrig om.
- **Fler rum** (husuppgradering): `getRoomCount(sd)` = `1 + roomUpgradeCount(sd.ownedItems)`;
  `getRooms(sd)` → 0-indexerad lista `[rum0, rum1, …]` (rena hjälpare, ingen Firestore).
  `saveRoomAt(index, partial)` skriver rum `index`: `index 0` → `room.*` (som `saveRoom`),
  `index ≥ 1` → `extraRooms.<index-1>.*`. Bakåtkompatibelt: enrums-hus (bara `room`,
  inga rums-uppgraderingar) ger `getRoomCount = 1` och fungerar oförändrat.
  Husdjur/mat hör bara till rum 0; extra rum = möbler + väggfärg + fönster.
- **Små rum** (#926): tre billigare rums-uppgraderingar i Hus – **Litet rum** (`rum-litet-1`,
  100), **Kammare** (`rum-litet-2`, 150) och **Pentry** (`rum-litet-3`, 200), `roomUpgrade: true,
  litet: true` i `src/shop-items.js` (`ROOM_UPGRADE_IDS` = de tre stora + de tre små; köps via
  `butikKop` som vanliga single-saker). De ger ett extra rum precis som `rum-2..rum-4` men med
  **halva golvet**.
  - **Storleken är härledd, inget nytt fält:** extra rum `i` (≥ 1) hör till den `i`:te ägda
    rums-uppgraderingen i `ownedItems`-ordning (`roomUpgradeOrder` – köpordningen; `butikKop`
    lägger alltid till sist). `getRoomSize(sd, i)` = `"litet"` om det köpet har `litet: true`,
    annars `"normal"`; `getRooms(sd)[i].storlek` bär samma värde (rum 0 alltid `"normal"`).
    Saknad storlek = normal, så alla gamla elever (bara `rum-2..rum-4`) är oförändrade, och ett
    nytt köp lägger alltid till ett rum SIST – befintliga rum byter aldrig index eller storlek.
    Rummens innehåll ligger kvar i `extraRooms.<i-1>` som förut; inga regler ändrade.
  - **Måtten:** i 3D är ett litet rum hälften så brett (`src/rum3d/rum-tal.js`). 2D-platserna räknas i procent av scenen, och
    ett litet rum är scenens mittenhalva: `rumRam("litet")` = `{ l: 25, r: 75 }` i `src/rum-promenad-golv.js`. Den används för mat
    som lades ut i 2D (`rum3d/djur-matbitar.js`). Klassprojektionen (`classProjections`) innehåller inga rum och påverkas inte.
  - **Butiken** visar på rumskortet vilket rum köpet blir/är (`roomUpgradeLabel`: "Blir rum 3
    · litet rum" / "Ditt rum 2"), så upplåsningsordningen syns.
- **Rummet i 3D** (#1009, `src/rum3d/`): varje rum kan bära **`tre`**, bredvid 2D-fälten – `room.tre` för
  rum 1 och `extraRooms.<n>.tre` för de andra. Saknas `tre` är 3D-rummet tomt och allt eleven äger ligger i lådan.
  ```
  tre: {
    v: 1,                                   // version; en sida med äldre kod vägrar skriva över en nyare
    saker: { "<nyckel>": { x, z, r }                    // står på golvet
                       | { vagg, u, y }                 // hänger på en vägg
                       | { pa: "<möbelns nyckel>", x, z, r } },  // står på en möbel
    djur:  { "<djur-id>": { x, z } },       // högst 5 per rum, Bråkdraken räknas
    golv:  "tragolv",                       // tragolv (förval) | ljust-tra | rutigt | mjuk-matta
    fonster: { vagg, u, y } | { borta: true }           // saknas = följer rummets `window`
  }
  ```
  - **Mått i meter** (en enhet = en meter). Origo mitt på golvet, `x` åt höger (±4, i ett litet rum ±2), `z` mot tittaren (±3), `y` uppåt
    (0–3). `r` = kvartsvarv 0–3 (`rotation.y = r · 90°`). `vagg`: 0 bakre, 1 vänster, 2 främre, 3 höger; `u` = längs
    väggen från mitten, `y` = höjden. Talen finns i `src/rum3d/rum-tal.js`.
  - **Nyckeln** är sak-id:t eller `"<id>#<n>"`, som i `placements`, men unik i **hela huset** och oförändrad när
    saken flyttar till ett annat rum. Pokaler: `hrpokal-…`. `djur-id` = `pets[].id`, `roomAnimals[].uid`,
    `farm.animals[].uid` (alla gårdsdjur, också de som bor i hagen eller ladan, #1018) eller `brakdraken`.
  - **Liten sak på en möbel:** `x`, `z` och `r` räknas från möbelns mitt, i möbelns egen riktning. Flyttas eller
    vrids möbeln skrivs därför bara möbelns nyckel, och saken följer med. Bara en nivå: inget står på en sak som
    själv står på en möbel. Läggs möbeln i lådan följer det som står på den med.
  - **Lådan sparas inte.** Den räknas ut: det eleven äger (`ownedItems`, `ownedCounts`, djuren, pokalerna) minus det som
    står framme i `tre` i något rum (`ladan` i `rum-lada.js`). Därför kan inget tappas bort.
  - **Läsning** (`lasRum3d` i `rum-data.js`) tål trasig data: fler framme än eleven äger, samma djur på två ställen,
    okända värden, en möbel som är borta. Det första rummet och den första nyckeln gäller, resten ligger i lådan.
    Städningen skrivs med elevens nästa ändring, aldrig av att bara titta.
  - **Skrivning** (`rum-andra.js` räknar, `rum-spara.js` sparar): dot-path på enskilda nycklar i **en** `updateDoc`,
    800 ms efter sista ändringen. En flytt mellan två rum är alltså en enda skrivning. Skrivs till eleven som var
    inloggad när rummet öppnades.
    Det servern inte har bekräftat ligger i webbläsaren, `pp:rum3d:kvar:<uid>` i localStorage, och görs om (`rum-kvar.js`,
    #1011). Hur sparningen fungerar: `docs/RUM-3D.md`.
  - **2D-fälten ändras aldrig** av 3D (`placements`, `window`, `doors`, `pos`, `stowed`, `placedAnimals`); `skrivPatch`
    kastar fel om någon försöker. Två saker är gemensamma: väggfärgen `paletteId` (`saveRoomAt`) och tuggsteget `matTugg`.
    Sista tuggan i 3D tar bort `matTugg.<id>` och nyckeln i `tre.saker`, men låter rätten stå i 2D:s `placements`.
  - **Reglerna** är oförändrade: eleven skriver sitt eget dokument (`test/firestore-rules-rum3d.test.js`). Äldre kod
    skriver andra dot-paths och låter `tre` vara.
  - **2D-fälten finns kvar hos eleven** fast 2D-rummet är borta ur appen (#1021): `placements`, `window` och `doors` i varje rum, `pos` och
    `stowed` på djuren och på `brakdrake`. Inget skriver dem, och de får inte raderas: de behövs för att gå tillbaka
    (`docs/RUM-3D.md`, "Vägen tillbaka"). Ett nytt djur eller ägg får fortfarande en `pos` av servern när det köps.
  - Vad 2D-rummet gjorde och vilka delar som bygger det i 3D: `docs/rum-3d/INVENTERING.md`.

**Trädgård (utomhussaker)**
- `getGardenFrom(sd)` – ren hjälpare: `{ placements: { [key]: { x, y } } }` ur `sd.garden`
  (saknas fältet → tom trädgård). `getGarden()` = async läsning.
  `saveGarden(partial)` skriver varje fält med dot-path (`garden.placements`) precis
  som `saveRoom`. Placering/rendering i `src/varld-tradgard.js` (ute-scenen); ägande
  via `ownedItems`/`ownedCounts` (kategori `tradgard`, flera exemplar tillåtna).

**Avatar**
- `getAvatar()`, `setAvatar(avatarId)`, `hasChosenAvatar()`

**Karaktärs-evolution (Pokémon-stil) – vilande**
- Ingen evolution persisteras eller renderas i dag: avataren ritas alltid i sitt
  basutseende (steg 1). Det tidigare `evolution`-fältet i `studentData` och
  funktionerna `getEvolution`/`setEvolutionChoice` är **borttagna** (var död kod –
  se issue #49); den planerade `src/evolution.js` skapades aldrig.
- Konsten per steg finns dock kvar som vilande kapacitet: `characterSvg(id, { stage, branch })`
  kan rita högre steg, registret `EVOLUTIONS` i `src/art-characters.js` och robotens
  stegkonst i `src/art-characters-robot.js`. Utan `evo`-argument (som i dag) blir det steg 1.
**Husdjur (mystery eggs, flera per elev)** – ligger i systermodulen [`src/data-pet.js`](../src/data-pet.js)
- Köp av ägg och värmelampa: `butikKop` (se Shop ovan) – ägget blir ett **nytt** ägg i
  `pets[]` (hamnar inte i `ownedItems`), lampan läggs i `ownedItems` och sätter `hasHeatLamp`
  på alla okläckta ägg
- `getPets()` → `pets[]` (migrerar ett ev. äldre `studentData.pet` först)
- `hatchReadyPets()` → `{ pets, justHatchedIds }` – kläcker alla ägg vars kläcktid passerats
- `placeApple(x, y)` → `{ ok, appleCount, floorApples, apple }` – lägg ett äpple på golvet
- `eatApple(petId, appleId)` → `{ ok, pet, pets, floorApples, stageUp }` – djur äter äpple, `feedCount++`
- `setPetName(petId, name)` / `savePetPositions({ [petId]: { x, y } })`
- Hjälpare: `hatchTimeFor(pet, hasLamp)`, `isHungry(pet)`, `isFullGrown(pet)`, `stageForFeeds(n)`, `feedsToNextStage(n)`, `cleanPetName(s)`

**Gården** – Firestore-delen i systermodulen [`src/data-farm.js`](../src/data-farm.js), ren kärna i [`src/farm-core.js`](../src/farm-core.js) (se `studentData.farm` ovan)
- `getFarm()` → komplett `farm`-objekt (gamla dokument utan fältet → default)
- `plantCrop(slotIndex, cropId)` / `advanceCropGrowth(slotIndex, steps?)` /
  `harvestCrop(slotIndex)` → `{ ok, farm, ... }` – så/väx/skörda (transaktioner)
- `adjustHarvestInventory(cropId, delta)` → `{ ok, farm, count }` – förbruka/justera skörd
- `setAnimalPlacement(petId, "room"|"paddock"|"barn")` – flytta ett djur
- `plantSeed(slotIndex, cropId)` – så ett köpt frö (`ownedCounts[cropId]` −1) och sätter markören `lastFro: cropId` (#854)
- Nivåerna (`barnLevel`/`gardenTier`) skrivs bara av köpet (`butikKop`); klienten har ingen nivå-skrivning
- Rena hjälpare/konstanter (re-exporterade via `data.js`): `farmFromData(sd)`, `slotCountForTier(tier)`, `cropInSlot(farm, i)`, `placementFor(farm, petId)`, `FARM_MAX_GROWTH_STAGE` m.fl.

**Statistik (profil)**
- `getStats()` → `{ coins, playedExercises, completed, stars, areas }`

**Innehåll**
- `getSubjects()`, `getAreas(subjectId)`, `getArea(subjectId, areaId)`

**Elevkonton (lärarsida)**
- `getStudents()`, `upsertStudent(id, {namn, username, password, avatarId})`

**Klasser (lärarsida)**
- `getClasses()`, `upsertClass(id, {name, order})`, `deleteClass(id)`,
  `setClassStudents(id, studentIds)` – `upsertClass` skriver med merge så
  `studentIds` bevaras vid namnbyte; `setClassStudents` ersätter hela listan
  **och** synkar medlemmarnas `students/{id}.classIds` (arrayUnion/arrayRemove)
  i samma batch; `deleteClass` städar bort klass-id:t ur medlemmarnas `classIds`.
- `getStudent(id)` (ett elevkonto), `getStudentsByIds(ids)` (flera per dokument –
  klassbyn läser sig själv + kamrater, aldrig hela kollektionen).

**Tilldelade arbetsområden per klass**
- `setClassAssignments(id, assignments)` – ersätter `assignedAreas`
  (`assignments = [{ subjectId, areaId }]`; tom lista = eleverna ser allt).
- `getClassAssignments(id)` → `[{ subjectId, areaId }]`.
- `getClassForStudent(studentId?)` → klassdokumentet eleven tillhör (eller `null`),
  hittas via klassernas `studentIds`. Används av elevens Plugga-vy för att
  filtrera på `assignedAreas`.

**Gemensamma klassprojekt (#331, scaffold – ingen UI ännu)** – se
`classProjects/{classId}` ovan; Firestore-delen i `src/data-classes.js`
- `getClassProjects(classId)` → map byggnads-id → normaliserat projekt (tom map om inga).
- `getClassProject(classId, buildingId)` → projektet eller `null`.
- `startClassProject(classId, buildingId, goalAmount)` → `{ ok, project }` – startar
  (eller justerar målet för) ett projekt; skriver bara det egna projektets fält.
- (Donationen `donateToClassProject` togs bort som död kod i #854 – klasscentrets
  donationer går via `kcDonation`, se klasscentret.)

De flesta funktioner använder den inloggade eleven automatiskt, men tar ett
valfritt sista `studentId`-argument.

---

## Säkerhetsregler

Se [`firestore.rules`](../firestore.rules) och tabellen per samling och roll i
[`docs/BEHORIGHETER.md`](BEHORIGHETER.md). Allt som inte uttryckligen tillåts
nekas.
