# UTVECKLINGSUPPDRAG: HAVSHOPPET – HOPPA PÅ RÄTT SVAR

Spara som `docs/UTVECKLINGSUPPDRAG_HAVSHOPPET.md` och gör en epic med sub-issues (A–G, §10).
Kontrollerat mot grenen `epic/ventyren-i-3d-etapp-1-gruvan-94257b`, commit `b9bc89c`.
"Havshoppet" är ett arbetsnamn.

---

# 0. LÄS FÖRST

**Målet i en mening:** Eleven står på ett isflak i havet med sin egen avatar, ser en fråga
(`3 × 7`) och fyra isblock med var sitt svar, och hoppar till det rätta. Rätt svar tar eleven
vidare utåt havet. Fel block sjunker, plask, och eleven börjar om från början av biomet.
Efter tio rätt byter världen utseende. Spelet tar aldrig slut.

**Viktigast är multiplikationsträningen.** Spelet ska gå att öppna direkt från en läxa med
gångertabeller, till exempel "3:ans tabell den här veckan", och eleven ska kunna nöta där så
länge hen vill. Samma spel ska också fungera med quizfrågorna i ett område i Plugga.

**Tre principer som avgör när något är oklart:**
1. **Det är svaret som prövas, inte fingerfärdigheten.** Ett hopp landar alltid på det block
   eleven valt. Man kan aldrig missa ett block, ramla av eller hoppa för kort.
2. **Ingen tidspress.** Blocken ligger kvar tills eleven hoppar. Ingen klocka, och inget block
   åker någonsin ut ur bild.
3. **Enkel grafik som håller.** Hellre få, tydliga former som flyter på elevernas datorer än
   detaljer. Se §7.

**Solo, inte Live.** Ingen server, ingen synk, inga ändringar i `firestore.rules` och inga nya
fält i Firestore.

**Beror på 3D-Gruvan.** Koden som återanvänds finns bara i Gruvans epic, inte i `main`. Är
den epicen inte mergad när ni börjar: **vänta inte**, utan utgå från dess gren. Kopiera inte filerna.

**Bygg klart allt utan att stanna.** Elias sover medan ni arbetar och kan inte svara. Gör A–G i
ett svep.
- Är något oklart: välj det som passar de tre principerna bäst, bygg vidare och skriv valet i
  QA-rapporten under **"Val vi gjorde åt dig"**. Han ändrar i efterhand.
- Fastnar en del: skriv vad som är kvar, lämna det som fungerar i spelbart skick och gå vidare
  till nästa del som inte beror på den.
- Efter varje sub-issue ska epicgrenen fungera och testerna vara gröna, så att det alltid finns
  något att spela på morgonen.
- Samla allt på epicgrenen med en PR som är redo. **Merga inte till `main`** och deploya inte.
  Det gör Elias när han har provspelat.

---

# 1. Utgå från det ni redan har byggt och lärt er

**Börja med att läsa** `docs/QA-RAPPORT-aventyr-3d.md` och koden i tabellen. Bygg inte en andra
version av något som redan finns.

| Finns redan | Används till |
| --- | --- |
| `src/tre/tre-ladda.js` | Enda vägen till three.js, och `harWebGL()` |
| `src/tre/niva.js`, `src/adventure/tre/vakt.js` | Låg/Mellan/Hög och automatiskt byte till 2D |
| `src/tre/avatar-bild.js`, `src/adventure/tre/figur-bild.js`, `figur.js` | Elevens avatar med kläder, fram och bak, skugga och hopp |
| `src/adventure/tre/geometri.js` | `slaIhop` och `instanser` (få ritanrop), `slappAllt` (städning) |
| `ytfaktor` i `src/adventure/tre/scen-tre.js` | Lika många bildpunkter i helskärm som i fönster |
| `src/helskarm.js`, `src/adventure/helskarmsram.js` | Helskärm som överlever omspel och byte till 2D |
| `src/adventure/nytt-tryck.js` | Mönstret för att en hållen tangent inte ska svara på nästa fråga |
| `src/mult/generator.js` | Multiplikationsfrågor (`opts.tabeller`) och fyra alternativ (`multChoices`) |
| `src/laxor/elev/lxe-tabell-logik.js` | `tabellKalla` (missade tal kommer tillbaka) och räknaren för rätt i rad |
| `src/laxor/elev/lxe-tabell.js`, `lxe-mynt.js`, `lxe-bock.js` | Läxans sparning och Pluggmynt |

**Lärdomar från Gruvan som gäller här också:**

- **Hållna tangenter (#963).** Håller eleven mellanslag när en ny fråga kommer får det aldrig
  räknas som ett svar. Det krävs ett nytt tryck.
- **Helskärm (#960).** Rita inte fler bildpunkter i helskärm. Låt nivåvakten börja om efter
  bytet, annars byter en svag dator till 2D i onödan.
- **Skrift i 3D blir suddig på Låg,** eftersom upplösningen är 0,6. Därför är all text i det
  här spelet HTML ovanpå canvasen (§3).
- **Städning.** Tio omspel får inte öka antalet geometrier eller texturer, och WebGL-kontexten
  släpps när spelet stängs.
- **Ladda upp alla texturer före start,** så att första hoppet och första biombytet inte hackar.
- **Saken i handen.** Här finns ingen pickhacka. Skicka inget verktyg till `laddaFigurBilder`,
  så syns elevens egen handsak hela tiden.
- **`prefers-reduced-motion`** respekteras från början, inte i efterhand.

**Skriv en kort rad i epicen om vad ni återanvände, och varför om ni valde bort något ur tabellen.**

**Motorn i `src/adventure/engine.js` ska inte användas eller ändras.** Den är byggd för att gå
fritt mellan stationer och öppna en frågeruta. Här finns ingen gång och ingen frågeruta.
Havshoppet får en egen liten spelslinga i `src/hopp/`.

---

# 2. Så spelas det

1. **Start.** Eleven står på en stor, trygg plattform med ryggen mot kameran. Frågan står stort
   överst: `3 × 7`.
2. **Fyra block flyter in** och lägger sig i en rad framför eleven, på ungefär en sekund. Varje
   block bär ett svar. Sedan gungar de bara lite på vågorna.
3. **Eleven väljer** ett block och hoppar (§4). Avataren tar ett tydligt hopp i en båge, cirka
   0,6 s. Blocket stannar i samma stund som det väljs, så att landningen alltid stämmer.
4. **Rätt:** blocket lyser till, räknaren går upp och de andra tre sjunker lugnt undan. Blocket
   eleven står på **är nu den nya plattformen**. Kameran följer med framåt och fyra nya block
   flyter in. Från landning till att nästa svar går att välja: högst 1,5 s.
5. **Fel:** blocket vickar till, sjunker och plask. Det rätta blocket lyser och texten säger
   `3 × 7 = 21`. Det visas i 2,5 s. Sedan står eleven torr och glad på biomets startplattform
   med räknaren på 0 av 10. Tonen är rolig, aldrig hånfull. Ingen "Game over"-skärm.
6. **Tio rätt:** en större ö dyker upp, eleven hoppar dit av sig själv, och världen tonar över
   till nästa biom på cirka 2 s. Ön är den nya startpunkten.

**Ett liv, men bara biomet står på spel.** Plaskar eleven i biom 2 börjar hen om i biom 2, inte
från början.

**Oändligt:** efter det tredje biomet kommer det första igen, som **varv 2**. Se §5 för vad som
blir svårare.

**Rekordet** är den längsta sträckan i en omgång: 10 per klarat biom plus rätt svar i det
pågående. Ett plask sänker sträckan till biomets början, men aldrig rekordet. Rekordet sparas i
`localStorage` med elevens uid i nyckeln, eftersom flera elever delar dator.

**Sluta:** en tydlig knapp "Sluta" finns alltid. Den visar resultatet (§6).

---

# 3. Texten ska alltid gå att läsa

- **Svaren är riktiga `<button>`-element** ovanpå canvasen, placerade efter blockens plats på
  skärmen i varje bildruta. Då är de skarpa på alla nivåer, går att klicka på och kan läsas
  upp av en skärmläsare.
- Svaren på blocken är minst 28 px, frågan minst 40 px, med mörk text på ljus platta. Testa mot
  alla tre biomens bakgrunder.
- **Kameran ställs så att alla fyra blocken alltid är helt i bild,** också när de glider som
  mest. På en smal skärm backar kameran, eller så läggs blocken två och två. Skriv ett test
  för 1366 × 768, 1920 × 1080, 820 × 1180 och 390 × 844.
- **Långa svar från quizfrågor.** Är något av svaren längre än 12 tecken får blocken stora
  bokstäver, **A B C D**, och svaren står i fyra tydliga rutor under frågan med samma bokstav.
  Rutorna går också att klicka på. Korta aldrig av ett svar med "…".
- Quizfrågor kan ha två, tre, fyra eller fler svar. Finns det fler än fyra används det rätta och
  tre slumpade fel. Finns det färre blir det färre block. Hitta inte på extra svar.
- Rätt och fel visas med text och rörelse, inte bara med färg.

---

# 4. Styrning

| Sätt | Gör |
| --- | --- |
| Klick eller tryck på ett block | Hoppar dit direkt |
| Vänster/höger eller A/D | Flyttar markeringen mellan blocken. Avataren vänder sig dit |
| Mellanslag, Enter eller pil upp | Hoppar till det markerade blocket |
| 1, 2, 3, 4 | Hoppar direkt till blocket, räknat från vänster |

- **Inget block är markerat från början.** Mellanslag utan markering gör ingenting. Annars går det
  att hamra sig fram. Första trycket på vänster/höger markerar det av de två mittersta blocken
  som ligger åt det hållet.
- All inmatning är låst från hoppet tills nästa fråga är framme, och en tangent som hålls kvar
  räknas inte förrän den släppts och tryckts igen.
- Eleven går inte omkring fritt. Plattformen är en lugn plats att läsa och tänka på.
- Mellanslag och pilar får inte skrolla sidan. Esc lämnar bara helskärmen.

---

# 5. Biomen

Varje biom är **data i en egen fil** (`src/hopp/biom/<id>.js`): färger på himmel och vatten,
blockets form, startöns form, lite dekor och ljudet av plasket. All spellogik är gemensam. Ett nytt
biom ska vara en ny fil och en rad i registret.

| Ordning | Biom | Man hoppar på | Utseende |
| --- | --- | --- | --- |
| 1 | **Ishavet** | Isflak | Ljus kall himmel, mörkblått vatten, några isberg långt bort |
| 2 | **Sköldpaddslagunen** | Sköldpaddsryggar | Turkost vatten, sol, en palmö långt bort. Sköldpaddan tittar upp när man landar, och dyker vid fel |
| 3 | **Näckrosdammen** | Näckrosblad | Kväll, grönt vatten, vass och några eldflugor |

**Rörelsen:**

| Var | Blocken |
| --- | --- |
| Biom 1, varv 1 | Gungar bara. Ingen rörelse i sidled |
| Biom 2, varv 1 | Glider sakta lite fram och tillbaka |
| Biom 3, varv 1 | Glider lite mer |
| Varv 2 och framåt | Gungar eller glider lite snabbare för varje varv, upp till ett tak |

- Blocken får aldrig krocka, byta plats, täcka varandra eller lämna bilden.
- Taket: svaren ska gå att läsa lika lätt som i biom 1. Är det tveksamt, sänk farten.
- **Frågorna blir inte svårare av sig själva.** Läraren eller eleven har valt tabellen, och den gäller.
- Vid `prefers-reduced-motion` ligger blocken helt still, hoppet är lågt och biomet byts utan rörelse.

---

# 6. Frågorna, resultatet och Pluggmynten

Spelet får sina frågor från en **källa** med samma form oavsett varifrån de kommer:

`next()` → `{ text, alternativ: [{ text, ratt }], forklaring? }` och `missad(fraga)`.

## 6.1 Gångertabeller
- Använd `tabellKalla({ tabeller, division })` och `multChoices`. Missade tal kommer då tillbaka
  strax efteråt.
- **Obs ordningen:** `missad(q)` förutsätter att nästa fråga redan är dragen, som i
  `fast-answer.js`. Dra alltså nästa fråga först.
- **Obs division:** `multDistractors` räknar fram felsvar med `a × (b ± 1)`. För `14 ÷ 2` blir
  det 14, 26, 30 eller 42, och det rätta svaret 7 syns direkt. Gör en egen funktion i `src/hopp/`
  för division, med felsvar nära kvoten (till exempel 6, 8 och 9). Aldrig negativt och aldrig
  dubbletter. Ändra inte `generator.js`, som också kopieras till `functions/`.

## 6.2 I läxan (den viktigaste ingången)
- En läxa med bilagan **Gångertabell** får två knappar i stället för en: **"Hoppa på isflak"** och
  **"Skriv svaren"** (dagens övning, oförändrad). Läraren gör inget nytt. Alla tabelläxor, också
  de som redan ligger ute, får spelet.
- **Rollerna:** i Havshoppet **nöter** eleven in tabellen genom att välja rätt svar. I "Skriv svaren"
  **visar** eleven att den sitter. Det går inte att skriva svar i Havshoppet, och det ska inte byggas in.
- Läxans tabeller och "även division" gäller i spelet. **Läxans mål** (t.ex. 20 rätt i rad) nås bara
  i "Skriv svaren".
- **Pluggmynt:** 1 per rätt svar, genom läxans befintliga kassa och tak (`tabellMynt.ratt`). Spelet
  anropar aldrig `tabellMynt.malNatt`, så bonusen för målet kommer bara från "Skriv svaren".
- **Bocken:** spelet ökar `ratt` och `forsok` i läxans `tabell[bilagaId]`, så att läraren ser att eleven
  har övat, men ändrar **aldrig** `basta`. Annars skulle målet se klart ut. Använd `skrivBock` och samma
  sparfrekvens som `lxe-tabell.js`. Lyft ut det gemensamma så att det finns på ett ställe.
- När eleven slutar visas rekordet och en knapp: **"Nu kan du testa att skriva svaren"**, som öppnar den
  övningen.
- Spelet öppnas på läxsidan och går att lämna utan att läxan laddas om. Lämnar eleven sidan mitt i
  sparas det som är gjort, som i dag.

## 6.3 I Plugga
- Ett nytt läge, `havshoppet`, bland områdets spellägen. Det syns när området har **quizfrågor**
  eller är ett generatorområde med **multiplikation, tabeller**. Lägg till en flagga i
  `areaContentFlags`. Lärarens val av synliga lägen ska fungera som för de andra lägena.
- **Quizområde:** frågor från `plainQuizPool`, blandade, utan upprepning tills alla har använts.
  Frågor som hör till en lästext tas inte med, eftersom texten inte får plats. Har området
  bara sådana frågor visas inte läget. (`plainQuizPool` ger då alla frågor tillbaka, så kontrollera
  det med `hasPassage`.)
- **Multiplikationsområde:** eleven väljer tabeller på startskärmen, med samma snabbval som läraren
  har (`TABELL_SNABBVAL`) och kryssrutor 0–10. Valet är ihågkommet till nästa gång, per elev.
- **"Sluta"** går genom `showResult`, som Fånga sanningar: 1 Pluggmynt per rätt svar som baspott,
  den vanliga nedtrappningen vid omspel, och kategoristatistik för quizfrågor (`tallyCategory`).
  Rekordet blir `bestScore`. Stjärnor efter längsta sträckan: 30 = tre, 20 = två, annars en. Utan
  ett enda rätt svar går eleven tillbaka utan resultat och mynt.
- `showResult` hör bara till Plugga. I läxan betalas mynten av läxans egen kassa. **Samma svar får
  aldrig ge mynt två gånger.**

---

# 7. Grafik och prestanda

**Datorerna:** elevernas HP-bärbara med inbyggd grafik (Windows). Gruvan höll 57–59 bilder/s på en
liknande krets med högst 35 ritanrop. **Havshoppet ska vara lättare än Gruvan, inte tyngre.**

- Högst **25 ritanrop** per bild och samma tre nivåer.
- **Låg-poly av enkla former** (`slaIhop`), inga modellfiler. Vattnet är en platt yta med enkel
  rörelse. Inga speglingar, ingen genomskinlig simulering, inga skuggkartor, inga efterfilter.
- Plasket är en ring och ett tiotal droppar som återanvänds.
- På **Låg** försvinner dekoren. Block, avatar och text är alltid kvar.
- Konsten följer `src/art-style.js` (kontur `#3B3350`). Allt är egen konst.
- **Kameran:** snett bakifrån och uppifrån. Den följer mjukt framåt vid hoppet och står annars stilla.
  Den gungar aldrig med vattnet.
- Havet är oändligt men världen är liten: högst två rader block finns samtidigt, och figuren och
  blocken flyttas tillbaka mot mitten med jämna mellanrum.

**2D-reserv.** Saknas WebGL, eller är datorn för långsam, visas samma spel platt: en himmel, ett hav,
blocken som SVG och avataren som hoppar med CSS. Samma knappar, frågor och regler. Den ska vara enkel.
Bytet mitt i spelet behåller frågan, räknaren, biomet och rekordet. `?2d=1` tvingar fram den.

---

# 8. Kodens uppdelning

**Flytta det delade till `src/tre/`** (som ni gjorde från Kurragömma i #955), så att Havshoppet inte
importerar från `src/adventure/tre/`: figuren, figurbilderna, geometrin, nivåvakten, `ytfaktor` och
`ritaSken`. Gör helskärmsramen gemensam på samma sätt.

- Lagringsnycklarna i `vakt.js` blir argument, så att spelen inte skriver över varandras val.
- `figur.hoppa()` får valfri tid och höjd. Standardvärdena är Gruvans. Framåtrörelsen sköter
  Havshoppet genom platsen den skickar till `figur.stega`.
- **Gruvan ska bete sig exakt som förut,** och dess tester ska vara gröna.

Förslag på filer i `src/hopp/`:

| Fil | Vad |
| --- | --- |
| `hopp-logik.js` | Ren spellogik: biom, varv, räknare, sträcka, plask. Ingen DOM, ingen three |
| `hopp-kallor.js` | Frågekällorna i §6 och felsvaren för division |
| `hopp-spel.js` | Slingan, inmatningen och HTML-lagret |
| `hopp-scen-tre.js`, `hopp-scen-2d.js` | Två scener bakom samma lilla gränssnitt |
| `biom/` | Ett biom per fil och ett register |

**Husets regler:** allt i `src/hopp/` laddas med `import()` och får inte hamna i bootgrafen (#271),
med test. Filer under 400 rader. Svenska i allt som syns. Skriv `docs/HAVSHOPPET.md`.

---

# 9. Tester och QA

**Node-tester:**
- Logiken: tio rätt byter biom, plask ger 0 av 10 i samma biom, efter biom 3 kommer varv 2, rekordet
  sjunker aldrig.
- Alternativen: exakt ett rätt och inga dubbletter för alla tal i 0–10, även division.
- Rörelsen: 1 000 slumpade tidpunkter per biom på varv 1, 2 och 10. Blocken krockar aldrig och
  är alltid i bild.
- Hållen tangent genom fem frågor ger högst ett svar.
- Läxan: spelet ger mynt per rätt svar och ökar `ratt`, men ändrar aldrig `basta` och ger aldrig
  målbonusen, inte ens efter 30 rätt i rad. "Skriv svaren" fungerar som förut.
- Bootgrafen är oförändrad. Gruvans, Kurragömmas och läxornas tester är gröna.

**QA-rapport** `docs/QA-RAPPORT-havshoppet.md`:
- En läxa med 3:ans tabell från start in i varv 2, sedan "Skriv svaren" till nått mål. Kontrollera vad
  läraren ser i översikten efter varje del.
- Ett quizområde med långa svar, och ett med bara två svar per fråga.
- Plask i varje biom. Byte till 2D mitt i en fråga. Tio omspel med antalet geometrier och texturer.
- Tangentbord, mus och (emulerad) pekskärm. Helskärm av och på.
- Skärmdumpar av alla tre biomen på Låg och Mellan, och i mobilformat.
- Bilder per sekund, med vilken dator det mättes på. Skriv tydligt vad som **inte** är provat.

---

# 10. Sub-issues

- **A – Dela:** flytta det gemensamma till `src/tre/` (§8). Inget syns för eleven.
- **B – Logiken och frågekällorna,** med tester (§2, §6.1).
- **C – Ishavet i 3D:** scenen, hoppet, plasket, texten och styrningen. Spelbart i en
  förhandsvisning med 3:ans tabell.
- **D – I läxan** (§6.2).
- **E – De två andra biomen, varven och 2D-reserven** (§5, §7).
- **F – I Plugga** (§6.3).
- **G – QA-rapport, dokumentation och finputs.**

Ordningen är vald så att det viktigaste blir klart först: ett spelbart isbiom, sedan läxan. Hinner
ni inte allt är det F som får vänta.

**Till Elias på morgonen:** avsluta med en kort sammanfattning på svenska: vad som är klart, vad som
är kvar, hur han provspelar (länk eller kommando), "Val vi gjorde åt dig" och vad han bör känna efter
själv: hoppet, om svaren går att läsa och om plasket är lagom långt.

**Bygg inte nu:** fler biom, topplista, tävling mot kompisar, köpbara block, andra räknesätt än
multiplikation och division, eller en egen plats i sidomenyn.

# Tillägg till UTVECKLINGSUPPDRAG_HAVSHOPPET.md (Elias 2026-12-30). GÄLLER FÖRE uppdraget där de skiljer sig.

Elias ord: "Kör med 5. Rekordet sjunker aldrig, även om man börjar om från 5. … Klass-EXP ska bara ges en gång per omgång, inte för varje plask och omstart. … Merga inte Havshoppet till main och lägg inte ut det. Jag provspelar först."

1. **Säkert flak vid 5** (ändrar §0, §2, §9). Plask med 0–4 rätt i biomet → 0 av 10. Plask med 5–9 rätt → 5 av 10. Det syns för eleven: flaket vid 5 märks ut (t.ex. en flagga) och texten säger var man börjar om. Tio rätt = nästa biom, som är en ny säker startpunkt. Eleven hamnar på startplattformen med räknaren på 0 eller 5.
2. **Rekordet sjunker aldrig.** Sträckan = 10 per klarat biom + räknaren i det pågående. Vid plask sjunker sträckan till biomets början eller till biomets början + 5. Rekordet är det högsta sträckan har varit. Rätt svar som görs om efter ett plask höjer alltså inte rekordet förrän sträckan passerar det.
3. **Klass-EXP** (saknades i uppdraget, gäller §6.3 Plugga): registrera `havshoppet` i `src/klasscenter/kc-exp-regler.js` med samma "3 första gångerna per område"-regel som `sanningsjakt`. Ges EN gång per omgång (start → "Sluta", genom `showResult`), aldrig vid plask eller omstart i spelet. Läxan ger klass-EXP precis som i dag, alltså inget nytt där.
4. **Serverns kopia:** `src/gamemode-visibility.js`, `gamemode-moduler.js` och `exercise-types.js` kopieras till `functions/matchdagen/kallor/` med `admin/sync-matchdagen-functions.mjs`. Kör skriptet om de ändras och kontrollera att testerna för kopian är gröna. INGEN functions-deploy: skriv i QA-rapporten om en sådan behövs.
5. **`forsok` i läxans bock** = en per spelstart med minst ett svar, inte per plask. Fältet `basta` skickas aldrig med från spelet (`attSpara`/`skriv` i `lxe-tabell.js` skickar det alltid i dag).
6. **Flytten i A:** `figur.js` importerar också `vinkelDiff` ur `kamera.js`, `ritaSken` ur `gruvan-yta.js` och `LUFT` ur `figur-bild.js`. `vakt.js` använder `lager`, `markeraLangsam` och nyckeln ur `src/adventure/val.js`. Allt som delas måste med eller bli argument.
7. **Grund:** bygg på grenen `epic/ventyren-i-3d-etapp-1-gruvan-94257b` (PR #961), vänta inte på släppet. #964 (pickhackan på vanliga kartan) landar strax i den och rör `hand-tool.js`, `figur.js` och närliggande filer: för in den innan A ändrar i dem, eller så snart den landat. När #961 är mergad till main: merga in main i epicgrenen.
8. **Datorn:** 15 GB minne, max 4–5 agenter samtidigt och högst 2 med webbläsare eller emulator. Bromsa under 2 GB ledigt.
