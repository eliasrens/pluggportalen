# UTVECKLINGSUPPDRAG: ÄVENTYREN I 3D – BÖRJA MED GRUVAN

Spara som `docs/UTVECKLINGSUPPDRAG_AVENTYR_3D.md` och gör en epic med sub-issues
(A–G, §8). Den här versionen är kontrollerad mot koden (commit `1914522`) och ersätter
alla tidigare versioner.

Skissen `gruvan-3d-skiss.html` sparas som `docs/aventyr-3d/skiss.html`. Den visar känslan
(kamera, styrning, genomskinligt berg). Använd den som bild av målet, **inte** som kod att
kopiera. Där skissen och den här texten skiljer sig gäller texten.

---

# 0. LÄS FÖRST

**Målet i en mening:** Eleven väljer Gruvan, ser **sin egen avatar med sina kläder
bakifrån**, går runt i samma grotta som i dag fast i 3D, och får samma frågor, stjärnor och
mynt. Klarar datorn inte 3D startar den vanliga 2D-Gruvan av sig själv.

**Solo, inte Live.** Ingen server, ingen synk, inga regeländringar, inga nya fält i
Firestore.

**Datorerna:** elevernas HP-bärbara med inbyggd grafik (Windows).

**Pröva innan ni ritar allt.** Etapp 1 är en spelbar 3D-Gruva där de flesta avatarer har en
enkel, automatisk baksida. Elias testar den med elever. **Först när han gett klartecken**
ritas resten av baksidorna (Etapp 2). Det är över hundra teckningar, så vi vill veta att
eleverna gillar 3D först.

**Läs:** `src/adventure/engine.js`, `scene-scroll.js`, `input.js`, `movement.js`,
`themes/README.md`, `themes/gruvan.js`, `themes/gruvan-map.js`, `src/avatars.js`,
`src/tre/tre-ladda.js` och Kurragömmas `scen/`-mapp.

**Husets regler:**
- three.js nås bara via `src/tre/tre-ladda.js`. Inget nytt får hamna i bootgrafen (#271);
  lägg till ett test som de som finns.
- Spökjakten, Skattjakten, testbanan och 2D-Gruvan ska fungera precis som förut.
- Svenska i allt som syns. Konsten följer `src/art-style.js` (kontur `#3B3350`).

---

# 1. Så är Gruvan byggd i dag

- **Gruvan är inte ett rutnät.** Den kör scroll-läget (`mapImage`) med världspixlar, 2400 ×
  1000. Grottan är cirklar (`CHAMBERS`) och kapslar (`CORRIDORS`) i `gruvan-map.js`, och
  `insideCave(x, y)` avgör var man kan gå. Rörelsen är redan steglös.
- **18 möjliga kristallplatser, 10 slumpas** per omgång. `stationsAt` är en getter som ger
  ett **nytt urval vid varje läsning**, så läs den aldrig en gång till. Använd `space.stations`.
- **Målet är jättekristallen** i slutkammaren. Den dyker upp vid 10 rätt.
- **Gränssnittet mellan motor och scen finns redan.** Motorn pratar med scenen genom ett
  fast antal metoder, och `createGridScene` och `createScrollScene` är två scener bakom det.
  3D blir en **tredje scen**. Bygg inget nytt ritargränssnitt.
- Framstegen (klarade stationer, fel, position) ligger i motorn, inte i scenen.

---

# 2. Motorn: små tillägg

Tre valfria tillägg i `engine.js`. Används de inte är beteendet oförändrat.

1. **Val av scen:** `startAdventure({ …, createScene })`. Saknas `createScene` väljs scen som i
   dag. `index.js` laddar 3D-delen **innan** motorn startar (three, scenen och
   avatarbilderna, med laddningsvy). Går något fel används 2D-scenen.
2. **Styrning:** har scenen metoden `styr(dir, dt)` skickas `input.dir()` genom den, och
   svaret (en riktning i världen) går till `moveStep`. Annars används `input.dir()` direkt.
3. **Byta scen under spelet:** `bytTill2d()` stänger 3D-scenen, skapar scroll-scenen på
   **samma `space`**, kopplar `input` till den nya spelytan och återställer räknaren,
   klarade kristaller, position och jättekristallen om den är framme. Används när datorn är för
   långsam (§6) och när WebGL tappas (`webglcontextlost`).

3D-scenen (`src/adventure/tre/scen-tre.js`) har samma metoder som `createScrollScene`.
Räknare, prompt och kompass är vanlig HTML ovanpå canvasen och återanvänds. Metoderna för
flyende spöken behövs inte för Gruvan.

**Belöningsläget är samma `aventyr:gruvan`**, så stjärnor, mynt, grindar och lärarens
synlighetsval gäller både 2D och 3D.

---

# 3. Delat ur Kurragömma

Kurragömma kan komma att tas bort, så äventyret får inte importera något därifrån. Flytta två
moduler till `src/tre/` och låt Kurragömma importera dem därifrån, med oförändrat beteende:
- `kg-avatar-bild.js` → `src/tre/avatar-bild.js` (avatar med kläder ritad till canvas)
- `kg-niva.js` → `src/tre/niva.js` (Låg/Mellan/Hög och automatisk sänkning). Gör
  lagringsnyckeln valbar, så att spelen inte skriver över varandras val.

**Flytta inte kameran.** `kg-kamera.js` räknar med fristående träd och hus och drar in kameran
mot figuren. I en trång grotta blir det för nära. Gruvan får en egen (§5).

---

# 4. Världen

- **Skala:** 40 världspixlar = 1 enhet i 3D. `x` → `x`, `y` → `z`. Omräkningen ligger i en
  liten ren modul med tester. All spellogik fortsätter räkna i världspixlar.
- **Temat** får ett valfritt fält `tre: () => import(…)`. Saknas det finns ingen 3D.
- **Berget byggs ur samma geometri som kollisionen.** Lägg `grottDjup(x, y)` i
  `gruvan-map.js` (avståndet till grottans kant, positivt inne). `insideCave` ska ge samma
  svar som förut.
- **Stenblocken:** enkla kantiga block i ett `InstancedMesh`, med seedad slump så att gruvan
  ser likadan ut varje gång. Tre fel som fanns i skissen, undvik dem:
  - Vrid blocken **bara runt lodrät axel**. Höga block som tippas hamnar tvärs över gången.
  - Lägg dem så långt ut att de inte sticker in över golvet (mitten minst ~38 px utanför kanten).
  - Sätt `frustumCulled = false` eller räkna ut rätt omslutande sfär. Annars kan allt berg
    försvinna från vissa håll.
- **Golvet** är jord med räls i huvudgångarna. Trästöttor, lyktor med varmt ljus och
  några svampar som pynt.
- **Kristallerna** har samma fyra färger som i dag. De pulserar svagt. Vid rätt svar svingar
  figuren pickhackan och kristallen spricker. **Man går inte rakt igenom en kristall** i 3D,
  men det ska alltid gå att ta sig förbi. Pröva alla 18 platserna.
- **Jättekristallen** lyser upp slutkammaren när den dyker upp.
- **Stämning:** mysigt, inte läskigt. Golvet och vägen framåt ska synas tydligt även på en dålig
  skärm.
- **Hitta rätt:** kompasspilen räknas om till kamerans riktning (upp = framåt). En liten karta i
  hörnet visar figuren, kristallerna som är kvar och målet, och går att dölja.

---

# 5. Kameran och styrningen

**Kameran** följer mjukt bakom figuren, ungefär 4,2 enheter bakom och 4,4 upp, och tittar
snett nedåt. Ingen gungning.

**Figuren får aldrig skymmas.** Block, stöttor och kristaller mellan kameran och figuren blir
genomskinliga. Block som är i vägen flyttas från det fasta `InstancedMesh`:et till ett
genomskinligt. Räkna med **blockens verkliga bredd plus figurens halva bredd**, och lägg
ut blocken en gång direkt vid start.

Testet är hårt: placera figuren på minst 100 slumpade platser och riktningar i grottan, skicka
strålar från kameran till sju punkter på figuren, och inget fast block får träffas. Den första
skissen klarade inte det (28 av 120 platser), den rättade klarar det (0 av 120).

**Styrningen** (samma tangenter som i dag, plus pekskärm):

| | |
| --- | --- |
| Pil upp / W | gå framåt, bort från kameran |
| Pil vänster, höger / A, D | sväng |
| Pil ner / S | ~~vänd om och gå åt andra hållet~~ **Ändrat i #960:** backa rakt mot kameran i 65 % av farten. Varken figuren eller kameran vrids, och ryggen syns hela tiden. Vill man vända håller man vänster eller höger |
| E, Enter, mellanslag | bryt kristallen |
| Hålla fingret på skärmen | gå mot fingret, som i dag |

Introtexten beskriver 3D-styrningen när man spelar i 3D. Ingen fri "titta runt"-kamera:
på pekskärm krockar den med att gå mot fingret.

---

# 6. Prestanda och 2D-reserven

- **Mål:** minst 30 bilder per sekund på elevernas datorer på nivån Mellan.
- Nivåerna och gränserna är de som redan finns i `niva.js`: under 24 i 3 sekunder sänker ett
  steg, och under 15 på Låg byter till 2D. Visa då en lugn rad: "Vi byter till den vanliga
  kartan så att det flyter bättre." Eleven behåller sina framsteg.
- Högst ungefär 60 ritanrop per bild. Inga riktiga skuggor, bara en mjuk mörk fläck under
  figuren. Få ljuskällor.
- Städa allt i `teardown()` (geometri, material, texturer, renderaren). Tio omspel i rad får
  inte göra spelet långsammare.
- `prefers-reduced-motion`: ingen studs, inga pulser.
- **Eleven väljer:** Gruvans startskärm har "Starta!" (3D när datorn klarar det) och en mindre
  länk "Spela på vanliga kartan". Valet sparas i webbläsaren. `?2d=1` tvingar 2D.

---

# 7. Avataren bakifrån

Eleven ska känna igen **sin** avatar. All konst är i dag ritad framifrån:
- **42 figurer:** 30 gratis och 12 köpbara (Halloween och jul).
- **70 klädesplagg:** 23 hattar, 13 ansiktssaker, 10 halssaker, 15 handsaker, 9 ryggsaker
  (mantlar, vingar, tomtesäcken), säsongskläderna inräknade.

Avatarer utvecklas inte (bara husdjuren), så det finns inga utvecklingssteg att rita.

## 7.1 Hur det ritas
- Figuren är en platt bild som alltid vänds mot kameran, med **två texturer: fram och bak**.
- Vilken som visas beror på vinkeln mellan figurens riktning och kameran. Byt vid ungefär
  90°, med marginal åt båda hållen så att den aldrig flimrar.
- Baksidorna ligger i en **egen modul** (`src/avatar-bak/`) som laddas med `import()`.
  `avatars.js` och `art-characters.js` ligger i bootgrafen och ska inte växa.
- **Vänta på `avatarKonstKlar()`** innan texturerna ritas. Annars får elever med
  säsongsfigurer eller säsongskläder en grå siluett eller saknade plagg.
- Pickhackan ritas i båda vyerna och svingar när en kristall bryts.

## 7.2 Ordningen på lagren vänds bakifrån
- **Ryggsaker ritas överst.** Framifrån ligger de bakom figuren.
- **Handsaker** speglas till andra sidan.
- **Ansiktssaker** ritas inte.
- **Hattar och halssaker** ritas på samma plats. Många ser likadana ut bakifrån (partyhatt,
  krona) och kan märkas "samma". Rita en egen baksida bara där det behövs, till exempel kepsen.

## 7.3 Etapp 1: automatisk baksida och tre förebilder
- **Automatisk baksida** för alla: figurens form och kontur, fylld med dess huvudfärg, **utan
  ansikte och mage**. Kläderna enligt §7.2.
- **Tre riktiga baksidor** som förebild: räven, en med tydlig svans eller mönster (tigern) och
  roboten, plus baksida på keps, mantel och en halsduk.
- **Granskningsblad** `preview/preview-avatar-bakifran.html`: alla figurer och plagg fram och
  bak, sida vid sida.
- **Stopp:** Elias godkänner stilen på bladet innan fler ritas.

## 7.4 Etapp 2: resten (efter klartecken)
Riktiga baksidor för övriga 39 figurer och de plagg som behöver det. Den automatiska baksidan
finns kvar för figurer som läggs till senare.

---

# 8. Sub-issues

**Etapp 1**
- **A – Motorn:** `createScene`, `styr`, `bytTill2d` (§2). Inget syns för eleven.
- **B – `src/tre/`:** flytta avatarbilden och nivåerna (§3).
- **C – Baksidor, del 1:** modulen, lagerordningen, automatiska baksidan, tre förebilder,
  granskningsbladet (§7.1–7.3).
- **D – Världen:** `grottDjup`, berg, golv, kristaller, jättekristallen, karta (§4).
- **E – Figuren, kameran och styrningen** (§5, §7.1).
- **F – Start, val och 2D-reserv** (§6), slut-QA med rapport.

A, B och C kan göras parallellt. D behöver A, E behöver B, C och D, och F görs sist.

**⏸ Elias testar på elevernas datorer och ger klartecken.**

**Etapp 2**
- **G – Resten av baksidorna** (§7.4), uppdelat i figurer och kläder.

**Senare, egna uppdrag:** Skattjakten och Spökjakten. Motorn, figuren och kameran går att
återanvända, men världarna måste byggas från grunden, och Spökjakten behöver också de
flyende spökena i 3D.

---

# 9. Tester och QA

**Node-tester:**
- Motorn: utan tilläggen är 2D oförändrat. `bytTill2d` behåller klarade kristaller, räknare,
  position, fel och jättekristallen, och slumpar inte om kristallerna.
- Världen: `insideCave` ger samma svar som förut, inget block sticker in över golvet, samma
  gruva varje gång, och alla 18 kristaller och målet går att nå i 3D.
- Styrningen: framåt är alltid bort från kameran, och pil ner backar utan att vända (#960).
- Kameran: skymningstestet i §5.
- Avataren: alla 42 figurer och 70 plagg ger en baksida, ansiktssaker syns inte bakifrån,
  ryggsaker ligger överst, och vyn flimrar inte vid gränsen.
- Bootgrafen är oförändrad, och Kurragömmas tester är gröna.

**QA-rapport** `docs/QA-RAPPORT-aventyr-3d.md`:
- Hela banan i 3D från start till belöning, i ett quizområde **och** ett räkneområde
  (generator).
- Skärmdumpar: start, trång gång, vid en kristall, vänd mot kameran, sidoficka, jättekristallen.
- Tvingat byte till 2D mitt i spelet, med 5 av 10 kristaller klara.
- En avatar med hatt, mantel och handsak, och en köpt säsongsfigur.
- Bilder per sekund. Skriv vilken dator det mättes på. En strypt utvecklardator räknas inte som
  en elevdator, så lämna elevdatorn till Elias test.

**Elias test i klassrummet:** flyter det? Hittar eleverna? Känner de igen sin avatar? Väljer de
3D eller den vanliga kartan andra gången?
