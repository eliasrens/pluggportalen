# QA-rapport: Havshoppet (epic #965, slut-QA #972)

**Havshoppet går att spela, i läxan och i Plugga. Vi hittade inga allvarliga fel.** Det är inte infört i `main` och inte
utlagt. Du provspelar först. Rapporten gäller version `5ba773d6`, 30 december 2026.

## Sammanfattning till Elias

### Klart

- **I läxan:** alla läxor med gångertabell har två knappar, "Hoppa på isflak" och "Skriv svaren". Läraren gör inget nytt.
- **I Plugga:** Havshoppet är ett eget spelläge för områden med gångertabeller eller quizfrågor.
- **Tre världar:** Ishavet, Sköldpaddslagunen och Näckrosdammen. Sedan börjar varv 2, lite snabbare.
- **Dina tillägg:** plask med 5–9 rätt ger 5 av 10, rekordet sjunker aldrig och klass-EXP ges en gång per omgång.
- **2D-reserv:** hinner datorn inte med 3D (bara simulerat) fortsätter samma fråga i en enklare bild.
- **Hela ytan:** Havshoppet, Gruvan, Skattjakten och Spökjakten fyller hela ytan bredvid menyn.

### Kvar

- **Inte provat på elevdator.** Vi vet inte hur fort spelet går på elevernas HP-datorer. Prova på en innan klassen får det.
- Ingen människa har spelat slutversionen. Testerna skickade nästan alla klick och tangenter med skript.
- Ett litet fel på mobil: vid en lång quizfråga hamnar "✓ Rätt!" nedanför skärmen. Den gröna bocken
  på svaret syns, men bara i ungefär 0,3 sekunder ([§13](#13-kända-fel)).
- På mobil är de bakre blocken små att trycka på. Prova gärna med fingret på en riktig mobil ([§5](#5-styrning)).
- Två frågor väntar på ditt svar:
  1. Ska rekordet vara gemensamt, som nu, eller ett per område?
  2. Får vi rätta pärlhalsbandet och amuletten? Med dem på ritas figuren utan kläder i alla fyra spelen. Felet är äldre än Havshoppet.

### Så provspelar du

Starta i en terminal:

```
cd /home/elias/.barista/worktrees/pluggportalen/epics/965-havshoppet-hoppa-p-r-tt-svar-220839/pluggportalen
PORT=4168 node server.mjs
```

Får du felet `EADDRINUSE` är förhandsvisningen redan igång. Öppna då bara adresserna.

Öppna sedan på samma dator:

| Vad | Adress |
| --- | --- |
| 3:ans tabell | <http://localhost:4168/preview/preview-havshoppet.html?tabell=3> |
| Quiz med långa svar | <http://localhost:4168/preview/preview-havshoppet.html?quiz=lang> |
| 2D-reserven | <http://localhost:4168/preview/preview-havshoppet.html?tabell=3&2d=1> |
| I Plugga, med tabellval och resultat | <http://localhost:4168/preview/preview-havshoppet-plugga.html> |
| Gruvan i 3D | <http://localhost:4168/preview/preview-gruvan-3d.html> |

Läxan kräver en testdatabas och att Java finns på datorn. Hur den startas står i [`HAVSHOPPET.md`](HAVSHOPPET.md#prova-och-mäta).

### Känn efter

1. **Hoppet:** känns det bra, och är 0,6 sekunder lagom?
2. **Svaren:** går de att läsa snabbt, i alla tre världarna och när blocken gungar?
3. **Plasket:** det rätta svaret visas i 2,5 sekunder. Hinner eleven läsa utan att det blir långtråkigt?
4. **Bilden:** blir den skarp inom ett par sekunder? Läs av raden längst ner till vänster ([§7](#7-skärpan-så-läser-du-av-raden)).

### Val vi gjorde åt dig

Säg till om du vill ändra något. De här märks mest:

- **Ett rekord per elev,** gemensamt för tabeller, områden och läxan. Det sparas i webbläsaren, så det följer inte med till en annan dator.
- **Tabellvalet i Plugga** börjar på 2, 5 och 10. Sedan minns spelet elevens eget val.
- **Lämnar eleven Plugga-spelet mitt i** utan att trycka på Sluta blir det inga mynt. I läxan sparas det som är gjort.
- **Farten** ökar 15 % per varv, till högst 1,6 gånger.
- **En missad quizfråga** kommer inte tillbaka direkt. Ett missat tal i en gångertabell gör det.
- **Långa quizsvar** blir A, B, C och D på blocken, med hela svaret i rutor under frågan.
- **Skärpan** (#980): alla datorer börjar med samma lite mjuka bild som förut. Bara en dator med ett känt, starkt
  grafikkort hoppar direkt till full skärpa. På alla andra går det i steg och tar ungefär 14 sekunder, som förut.
- **Orkar datorn ändå inte** går bilden tillbaka. Varje nytt försök väntar längre, så att en dator på gränsen inte pendlar.
- **Kraschar spelet** medan skärpan höjs provas det inte igen förrän i en ny flik.

Alla val står i [§12](#12-alla-val-vi-gjorde).

---

# Detaljer

## 1. Så testades det

**Dator:** Intel Core i5-12450H. Webbläsaren körde **utan grafikkort**, så processorn ritade allt. Bilder per sekund i rapporten gäller
därför bara den uppställningen. De säger inte hur fort spelet går på din dator eller på elevernas.

| Ord | Betyder |
| --- | --- |
| Mätt | Kört i webbläsaren, utan grafikkort |
| Simulerat | Räknat med en påhittad jämn klocka, alltså inte riktig fart |
| Riktig app | Hela appen mot en testdatabas på datorn |
| Minnesapp | Hela appen med en låtsasdatabas i minnet |
| Förhandsvisning | Bara spelet |

**Bilderna:** filer som börjar med `slut-` är från slut-QA. Övriga är **äldre** och togs under bygget.

## 2. Läxan, från start till nått mål

Godkänt. Riktig app, 1366 × 768, läxa med 3:ans tabell och målet 20 rätt i rad.

| Efter | Rätt totalt | Pluggmynt | Läraren ser |
| --- | --- | --- | --- |
| Hoppa på isflak: 38 rätt och 2 plask, från Ishavet in i varv 2, sedan Sluta | 38 | 38 | Bäst 0 i rad · 38 rätt (vanlig text) |
| Skriv svaren: 3 rätt, 1 fel, 20 rätt i rad | 61 | 76 (61 + 15 i bonus) | Bäst 20 i rad · 61 rätt (grönt, målet är nått) |
| Hoppa igen: 3 rätt, lämnar sidan mitt i | 64 | 79 | Inte kontrollerat |
| Sidan laddad om, målet nått en gång till | 84 | 99 (ingen ny bonus) | Inte kontrollerat |

- Varje rätt svar gav exakt ett mynt. Två tryck i följd på Sluta betalade en gång.
- Plask vid 3 rätt gav 0 av 10. Plask vid 7 gav 5 av 10. Rekordet stod kvar vid båda och slutade på 33.
- Kolumnen "Klar" visar "–" hela tiden, för eleven trycker själv på "Klar!".

| Eleven | Läraren |
| --- | --- |
| ![Eleven efter spelet: 38 rätta svar, nytt rekord 33](qa-havshoppet/slut-laxan-efter-sluta.webp) | ![Läraren efter spelet: Bäst 0 i rad, 38 rätt](qa-havshoppet/slut-larare-efter-spelet.webp) |
| ![Eleven har nått målet 20 rätt i rad](qa-havshoppet/slut-laxan-malet-natt.webp) | ![Läraren efter målet: Bäst 20 i rad, 61 rätt, i grönt](qa-havshoppet/slut-larare-efter-malet.webp) |

## 3. Quiz och Plugga

Godkänt, med ett litet fel på mobil ([§13](#13-kända-fel)).

- **Långa svar** (förhandsvisning, 1366 × 768): svaren står hela i A–D-rutor och blocken överlappar inte. Ett plask visar "Rätt svar: C".
- **Två svar** (Sant/Falskt): två block. Tangenten 3 gör inget, och vänster och höger väljer rätt block.
- **Mobil** (minnesapp, emulerad, 390 × 844): 6 rätt av 7 gav 6 mynt, 1 stjärna, rekord 4 och rätt statistik per kategori. Ett omspel
  med 2 rätt gav 2 mynt och texten om 80 %. Sidan gick inte att rulla i sidled.
- **Var läget syns:** för gångertabeller, vikingar och djur. Det syns inte för ett område med bara lästexter, eller när klassen har dolt det.
- Utan ikryssad tabell är Starta spärrad. Sluta utan rätt svar går tillbaka till området utan mynt.

| Långa svar, efter ett plask | Två svar |
| --- | --- |
| ![Rutorna A till D med bock på rätt svar och kryss på fel](qa-havshoppet/slut-quiz-langa-svar-plask.webp) | ![Två block: Sant och Falskt](qa-havshoppet/slut-quiz-tva-svar.webp) |

## 4. Plask, byte till 2D och omspel

| Prov | Resultat |
| --- | --- |
| Plask vid 0, 4, 5 och 9 rätt i varje värld | Godkänt, 12 av 12. 0 och 4 gav 0. 5 och 9 gav 5. Flaggan och texten visar var eleven börjar om |
| Byte till 2D mitt i en fråga | Godkänt. 3D stängdes av på riktigt. Fråga, svar, räknare, värld, rekord och blockens platser var likadana, och tre hopp till gick bra |
| Byte till 2D mitt i ett hopp | Inte provat i webbläsaren i slut-QA. Ett automatiskt test täcker det |
| Tio omspel | Godkänt. Alla tio gånger: 25 geometrier, 4 texturer, 12 ritprogram. Minnet pendlade mellan 15 och 29 MB utan att växa |

## 5. Styrning

- **Hållen tangent:** ettan hölls nere i 9 sekunder, genom ett plask och en ny fråga. Det blev ett enda hopp.
- **Mellanslag utan valt block** gör inget.
- **Tangenter och klick** fungerade, men skickades nästan alltid av skript.
- **Pekskärm:** godkänt, men **emulerat**, inte ett finger på en riktig skärm. Vid 390 × 844 gav 21 tryck av 21 ett hopp till rätt block, i 3D,
  2D och quiz med långa svar. Ett dubbeltryck gav ett enda hopp, utan zoom.
- **Små tryckytor på mobil:** de bakre blocken är bara 70 × 35 bildpunkter att trycka på, och 55 × 29 i quiz med långa svar. Där är
  svarsrutorna mycket större, 161 × 122, och de går också att trycka på.
- **Minskad rörelse:** godkänt i 3D och 2D. Hoppet är en tredjedel så högt. Efter tio rätt tonar bilden till nästa värld, utan ö och utan
  hopp dit. Plasket är en ring utan droppar.

**Klass-EXP i Plugga:** godkänt, avläst i minnesappens databas. Det är inte provat mot de riktiga reglerna.

| Omgång | Klass-EXP efter Sluta |
| --- | --- |
| 1, 2 och 3 i samma område, med plask och omstarter | 1, 2 och 3. Inget delades ut före Sluta |
| 4 i samma område | Kvar på 3 |
| 5 i samma område, utan rätt svar | Kvar på 3, och inga mynt |
| 1 i ett annat område | 4 |

Appen väntar minst 15 sekunder mellan två utdelningar, så poängen kan komma lite efter Sluta. Så är det i alla spellägen.

## 6. Rörelsen och bakgrunden

Godkänt i bildserier: sju hopp i rad per värld i 3D och 2D, sex bilder per hopp, 1366 × 768. Klockan var simulerad men bilderna är spelets egna.

- Isbergen, palmöarna och vassen kommer närmare, växer och glider förbi vid sidan. Inget dyker upp mitt i bild i serierna.
- Havet gled lite i sidled i två av de sex serierna. Det händer när något annars skulle hamna i vägen för blocken.
- **2 000 simulerade hopp** på fem skärmstorlekar: inget bytte plats i bild, dök upp eller täckte block eller figur. Havet gled i högst 14 % av
  hoppen, aldrig längre än hoppet gick i sidled.
- **Ett konstgjort värsta fall,** där frågans höjd ändras hela tiden och datorn hackar: saker vid kanten kom in 25–120 bildpunkter på en
  gång i en liten del av hoppen.

Serierna visar inte hur rörelsen känns. Det behöver du bedöma på skärmen.

| | 3D | 2D |
| --- | --- | --- |
| Ishavet | ![Ishavet i 3D, sju hopp](qa-havshoppet/slut-serie-ishavet-3d.webp) | ![Ishavet i 2D, sju hopp](qa-havshoppet/slut-serie-ishavet-2d.webp) |
| Lagunen | ![Lagunen i 3D, sju hopp](qa-havshoppet/slut-serie-lagunen-3d.webp) | ![Lagunen i 2D, sju hopp](qa-havshoppet/slut-serie-lagunen-2d.webp) |
| Dammen | ![Dammen i 3D, sju hopp](qa-havshoppet/slut-serie-dammen-3d.webp) | ![Dammen i 2D, sju hopp](qa-havshoppet/slut-serie-dammen-2d.webp) |

## 7. Skärpan: så läser du av raden

Längst ner till vänster i förhandsvisningen står till exempel
`60 bilder/s, faktor 1.00, duk 1656 × 953, täthet 1.00, nivå Mellan, skärpan inte låst`.

| Del | Betyder |
| --- | --- |
| bilder/s | Hur jämnt spelet flyter. 60 är bra på en vanlig skärm. Under 24 en stund sänker nivån |
| faktor | Skärpan. Är den **lika hög som tätheten är bilden helt skarp**. Lägre betyder att bilden ritas mindre och förstoras |
| duk | Så många bildpunkter som ritas, bredd × höjd |
| täthet | Skärmens egen. 1.00 på en vanlig skärm, 1.25 eller 1.50 om Windows eller webbläsaren förstorar |
| nivå | Låg, Mellan eller Hög. Spelet börjar på Mellan. På Låg finns ingen bakgrund i 3D, och det är meningen |
| låst | Datorn hann inte med förut, så skärpan höjs inte stegvis i den här fliken |

**Så gör du:** spela i 20 sekunder och ta en bild av raden. I Gruvan syns rätt värde först när du har tryckt på Starta. Raden finns
också i Plugga-förhandsvisningen, men inte i läxan.

### Varför bilden var suddig hos dig (#980)

**Mätt:** din bild från den 30 december är ritad med faktor 0,565 och förstorad. Det är startläget för din skärm (1656 × 953). Din tidigare
bild har faktor 0,669, alltså starten plus ett enda steg. Förstoringen lämnar ett mönster i bilden, och samma scen ritad på ett riktigt grafikkort
med de två faktorerna ger exakt samma mönster.

**Orsaken:** skärpan kunde fastna på det låga läget så länge fliken var öppen. Vi hittade tre sätt, alla provade på ett riktigt grafikkort:

1. Sidan laddades om medan skärpan höjdes.
2. Två hack kom i samma försök.
3. Skärmens takt vandrade mellan 120 och 165 bilder/s.

Det första passar på båda dina bilder. **Vilket som hände hos dig går inte att bevisa.**

**Nu:** starten är densamma, men en dator med ett känt, starkt grafikkort går direkt till full skärpa. Havshoppet, yta 1656 × 953, minst tre körningar per fall:

| Fall | Förut, NVIDIA RTX 4050 | Nu, NVIDIA RTX 4050 |
| --- | --- | --- |
| Ny flik | 14,2 s | 1,3 s |
| Öppnad i bakgrunden | 14,0 s | 0,9 s |
| Dold mitt i spelet | 21,0 s | 1,3 s |
| Omladdad mitt i en höjning | **aldrig** | 0,8 s |
| 165 bilder/s (simulerad skärm) | 14,3 s | 0,6 s |
| 120–165 bilder/s (simulerad skärm) | **aldrig** | 0,6 s |
| Ett hack i starten | 16,5 s | 1,3 s |
| Två hack i samma försök | **aldrig** | skarp igen efter ungefär 6 s |

Efter en ny fönsterstorlek är bilden snart skarp igen. Ändras fönstret hela tiden väntar den tills det är lugnt. "Förut" är en körning per fall.

- **Målet, skarp inom 2 sekunder,** nås bara på kända, starka grafikkort: NVIDIA (GeForce, Quadro, RTX, GTX) och Radeon RX. Bara RTX 4050 är provat.
- **Inbyggda och okända kort** går i vanliga steg, som förut. Det tar ungefär 14 sekunder om datorn orkar. Vårt Intel-kort nådde full skärpa på
  14 sekunder i båda spelen. I Gruvan ligger det på gränsen och stannar ibland på 0,94.
  På en simulerad skärm med 120–165 bilder/s blev Gruvan inte helt skarp på 20 sekunder.
- **Två hack** låser inte längre bilden: Intel-kortet var helt skarpt igen efter 21 sekunder.
- **Ritanrop:** oförändrat. Högst 14 i en bildruta i Havshoppet, där gränsen är 25, och 36–38 i Gruvan, som är godtaget. Talen 9 och 28, som
  stått här förut, var avlästa i en enda bildruta i förhandsvisningen.
- **Mätningen** görs bara på NVIDIA-kort (GeForce, Quadro, RTX, GTX) och Radeon RX, och märks inte där. På Intel-kortet hackade den, så där är den borttagen.
- **Provat och borttaget:** att rita ännu tätare än skärmen (faktor 1,59) för jämnare kanter. Skillnaden var liten, och bytet gav ett kort hack på
  40–56 ms i de flesta körningar även på NVIDIA-kortet. En vanlig bildruta är 17 ms.
- **Förstorad skärm** (1,25 och 1,5): datorn når skärmens egen täthet, och duken ligger nu exakt på skärmens bildpunkter. Förut blev hela rader
  mjuka i en del fönsterstorlekar.
- **Svaga datorer** börjar och slutar där de gjorde förut. Det är simulerat för 12, 20, 27, 30 och 45 bilder/s.
- **En dator som klarar starten men inte mer** provar ett steg till efter 5 sekunder, sedan 20, 80 och så vidare. Det gäller bara om den
  håller 54 bilder/s på startstorleken. Varje försök varar högst ett par sekunder. Förut provade den aldrig igen.
- **Inte provat på elevernas HP-datorer.** Intel-kortet är det närmaste vi har, men kan vara nyare än deras och bevisar inget om dem.

Hur det mättes står i [`qa-skarpa/README.md`](qa-skarpa/README.md).

## 8. Spelytan och helskärm

Godkänt vid 1366 × 768.

- Läxan, Havshoppet i Plugga, Gruvan 3D, Skattjakten och Spökjakten har alla spelytan 1102 × 768 bredvid menyn. Inget behöver rullas.
- Helskärm går in och ut i läxan och i Gruvan 3D. In: ett riktigt klick på knappen. Ut ur Gruvan: bara med skript.
- **Ut ur helskärm i läxan:** både ett riktigt klick på knappen och ett riktigt tryck på Esc fungerade. Frågan och räknaren var kvar, och nästa svar
  räknades. Esc mitt i ett hopp gick också bra. Trycker eleven på Sluta visas resultatet kvar i helskärm.
- **Men** i det fönstret ritades spelet i 2D. Esc ur helskärm i 3D är inte provat.
- Skattjakten och Spökjakten har ingen helskärmsknapp. Så är det i `main` också.

## 9. Farten

**Mätt utan grafikkort,** 24 sekunders spel med tio hopp:

| Fönster | Från start | Efter 3–4 s | Bytte till 2D? |
| --- | --- | --- | --- |
| 900 × 600 | Mellan 1.00, 42–50 bilder/s (33 första sekunden) | Stannar på Mellan | Nej |
| 1366 × 768 | Mellan 0.77, 22–23 bilder/s | Låg 0.46 (510 × 355), 27–30 bilder/s | Nej |
| 1920 × 1080 | Mellan 0.53, 12–18 bilder/s | Låg 0.32 (527 × 343), 20–23 bilder/s | Nej |

**Hur mycket som ritas.** Ett ritanrop är en beställning till grafikkortet, och färre är bättre. Gränsen är 25. Tabellen visar det högsta
värdet under nio rätta hopp på nivå Mellan, 1366 × 768. Med plask inom parentes. "Före" är `59ff0648`, innan bakgrunden gjordes om i #977.

| Bana | Ritanrop före | Ritanrop nu | Trianglar före | Trianglar nu |
| --- | --- | --- | --- | --- |
| Ishavet | 9 (10) | 9 (10) | 2 260 (2 292) | 3 340 (3 372) |
| Sköldpaddslagunen | 11 (12) | 12 (13) | 7 080 (7 144) | 9 056 (9 120) |
| Näckrosdammen | 9 (10) | 10 (11) | 5 720 (5 752) | 9 534 (9 566) |

**Prov med strypt processor,** 1366 × 768, utan grafikkort:

| Strypning | Nivå och skärpa | Bilder/s | Bytte till 2D? |
| --- | --- | --- | --- |
| 4 gånger långsammare | Låg 0.46 | 24–27 i 24 s | Nej |
| 8 gånger långsammare | Låg 0.46 | 24–26 i 22 s | Nej |

**Provet bevisar inget om elevernas HP-datorer.** Strypningen bromsade spelets kod men knappt själva ritandet.

Bytet till 2D för en långsam dator är bara **simulerat**. Vid jämna 12 bilder/s blev det Låg efter 3,2 s och 2D efter 7,5 s, med samma fråga kvar.

**Inte provat på elevdator**

## 10. Bilder av världarna

Slutversionen, i förhandsvisningen utan grafikkort. På datorformaten är skärpan därför sänkt: faktorn är 0.77 på Mellan och 0.46 på Låg.
På Låg är bakgrunden dold, och det är meningen. Bilderna togs i en annan webbläsare än mätningen i [§9](#9-farten).
Där gick spelet i 38–48 bilder/s på Mellan, också under hopp. Vi vet inte varför de skiljer sig.

| | Mellan | Låg |
| --- | --- | --- |
| Ishavet | ![Ishavet på Mellan](qa-havshoppet/slut-ishavet-mellan.webp) | ![Ishavet på Låg](qa-havshoppet/slut-ishavet-lag.webp) |
| Lagunen | ![Lagunen på Mellan](qa-havshoppet/slut-lagunen-mellan.webp) | ![Lagunen på Låg](qa-havshoppet/slut-lagunen-lag.webp) |
| Dammen | ![Dammen på Mellan](qa-havshoppet/slut-dammen-mellan.webp) | ![Dammen på Låg](qa-havshoppet/slut-dammen-lag.webp) |

Mobilformat, 390 × 844, emulerat, nivå Mellan. Mobilbilderna har faktor 1.00–1.18. Den emulerade skärmen klarar 2.00.

| Ishavet | Lagunen | Dammen |
| --- | --- | --- |
| ![Ishavet på mobil](qa-havshoppet/slut-ishavet-mobil.webp) | ![Lagunen på mobil](qa-havshoppet/slut-lagunen-mobil.webp) | ![Dammen på mobil](qa-havshoppet/slut-dammen-mobil.webp) |

Quiz på mobil, från #977 och alltså äldre än slutversionen: [3D](qa-havshoppet/mobil-quiz-390-3d.webp) och [2D](qa-havshoppet/mobil-quiz-390-2d.webp).

## 11. Automatiska tester och utläggning

**Inga nya röda tester jämfört med `main`.**

| Hela sviten | Tester | Gröna | Röda | Överhoppade |
| --- | --- | --- | --- | --- |
| Havshoppet (`5ba773d6`) | 6 181 | 5 978 | 202 | 1 |
| `main` (`f2daf1f0`) | 5 998 | – | 220 | – |

- Varje rött namn finns också på `main`. Skillnaden på 18 är filer som bara kom med i körningen av `main`: två
  `functions-kurragomma-leta`-filer, som hänger sig, och 16 hjälpfiler.
- De röda beror på paket som saknas på testdatorn (`firebase-admin`, `rules-unit-testing` och `firebase`).
- **Sex av de röda filerna gäller läxornas regler.** Sviten har alltså inte provat dem här. Havshoppet ändrar inga regelfiler.
- Bland de röda finns också elva filer för Kurragömma, av samma skäl. Inga av Gruvans testfiler är röda.
- Testerna för uppdragets §9 finns: spelreglerna, svarsalternativen, 1 000 tidpunkter per värld och varv, hållen tangent genom fem frågor,
  30 rätt i läxan utan bonus, och att appens startfiler inte laddar spelet.

**Behövs en functions-deploy? Nej, enligt en läsning av koden.** En fil under `functions/` är ändrad, serverns kopia av spellägena
(`gamemode-visibility.js`). Inget på servern använder det nya i den. Regler och index är oförändrade. Ingen har provat en deploy.

`main` (`f2daf1f0`, med Gruvan i 3D) är införd i grenen.

## 12. Alla val vi gjorde

**Frågorna**
- Divisionssvaren är fyra tal i följd, till exempel 6, 7, 8 och 9, med rätt svar på slumpad plats.
- Lika quizsvar slås ihop. Frågor med färre än två olika svar hoppas över.
- Ett område med både tabeller och quiz får tabellerna.

**Spelet**
- På mobil ligger blocken i sicksack när de annars blir för små.
- Med tre block väljer första piltrycket det yttre åt det hållet.
- "Säkert flak" står kvar tills eleven hoppar vidare. En lång quizfråga gör spelytan högre.
- Med minskad rörelse är hoppet en tredjedel så högt, och bilden tonar till nästa ö.

**Läxan** (mer i [`LAXOR.md`](LAXOR.md))
- "Hoppa igen" ligger efter "Nu kan du testa att skriva svaren".
- Logga ut väntar högst 1,5 sekunder på att svaren sparas.

**Plugga**
- Områden med Havshoppet får tre nya möjliga stjärnor.

**2D-reserven**
- Bytet till 2D visar inget meddelande. Var datorn för långsam fortsätter fliken med 2D. Tar 3D mer än 4,5 sekunder att ladda startar spelet i 2D.

**Skärpan och bakgrunden**
- Skärpan börjar lågt. Ett känt, starkt grafikkort går direkt till full skärpa. På andra höjs den i steg när spelet håller minst 90 % av
  skärmens takt, och aldrig under 28 bilder/s. Fart går före skärpa.
- Starka kort är GeForce, Quadro, RTX, GTX och Radeon RX. De mäts först: en bild i full skärpa får ta högst 40 % av tiden till nästa bild.
  Inbyggda och okända kort mäts aldrig, för där hackade mätningen.
- Efter ett hack som sänkte skärpan provas ett steg till efter 5 sekunder, och sedan allt mer sällan.
- Vågorna driver inte av sig själva. Saker får synas bakom blocken.
- Näckrosdammen har ingen strandlinje längre men tätare vass. I quiz på mobil är havet glesare.
- Vrids mobilen läggs sakerna i havet om.
- Figurens bild är dubbelt så stor, 512 bildpunkter i stället för 256, för att bli skarpare.

**Äventyren**
- På en stående surfplatta är sakerna 22–35 % större i 2D. Mynten syns under räknaren, men inte i helskärm.

## 13. Kända fel

Inga allvarliga. Inget av dem är rättat.

| Fel | Var | Hur allvarligt |
| --- | --- | --- |
| "✓ Rätt!" hamnar helt utanför skärmen vid en lång fråga med fyra långa svar. Den gröna bocken på svaret syns, men bara i ungefär 0,3 sekunder ([bild](qa-havshoppet/slut-quiz-bock-mobil.webp), där spelet är pausat och sidan rullad till toppen). Är nästa fråga kort syns texten sedan i 0,9 s. Vi rättade det inte, för att rulla sidan efter varje rätt svar skulle dra eleven bort från nästa fråga | Mobil 390 × 844 | Litet |
| Andra raden i "Säkert flak!" kapas | Mobil 375 × 667 | Litet |
| Bakgrunden är ofta tom under frågan i quiz: 52–58 % av bilderna med blandade svar, 35–37 % med fyra svar | Mobil | Litet |
| Havet kan läggas om i bild när adressfältet rör sig | Korta mobiler | Litet |
| Gruvan fryser i ungefär 2 sekunder efter 121 sekunder på det inbyggda Intel-kortet. Samma sak finns på `main` (f2daf1f0). Orsaken är okänd | Dator med Intel-kort | Medel |
| Gruvan blev inte helt skarp på 20 sekunder på Intel-kortet med en simulerad skärm på 120–165 bilder/s. Skärpan stod på 0,79 och försökte igen. Det finns ingen äldre körning att jämföra med | Dator med Intel-kort | Litet |
| Skärpan slutar höjas om skärmen går under 54 Hz mitt i spelet | Dator | Litet |
| Svar från den allra sista stunden, ungefär 0,7 sekunder, försvinner om sidan laddas om. Så var det före Havshoppet också | Läxan | Litet |
| En direktlänk till ett område utan användbara frågor öppnar startskärmen, och Starta skickar tillbaka eleven | Plugga | Litet |

**Fel utanför Havshoppet:**
- En utloggad elev som öppnar länken till en läxa får "Läxan finns inte" i stället för inloggningen. Sett en gång i den riktiga appen och inte
  provat på `main`. Koden för den sidan är oförändrad jämfört med `main`, så det bör vara likadant där.
- Pärlhalsbandet och amuletten gör att figuren ritas utan kläder i alla fyra spelen. **Väntar på ditt ja.**
- Julrenen, öronmuffarna, riddarhjälmen och vintermössan har platta, avkapade toppar.
- Skattjakten: webbläsarens bakåtknapp med en fråga öppen lämnar frågan kvar på nästa sida.
- Kurragömma: figuren är mjuk på nivå Hög på en tät skärm vid 1920 × 1080.

## 14. Inte provat

- **Datorer:** elevdator. Skärpan är mätt på två riktiga grafikkort (#980), men i en testwebbläsare utan fönster på en Linux-dator, inte i
  Windows. Du provade tidigare versioner på din stationära dator.
- **Mobil och surfplatta:** riktiga apparater och ett finger på en riktig skärm.
- **Esc ur helskärm i 3D.** Det är bara provat i 2D.
- **Klass-EXP mot de riktiga reglerna.**
- **Ljud, skärmläsare och andra webbläsare.**
- **Skarp databas** (riktiga Firebase).
- **Läxan:** division, flera tabeller i samma läxa i webbläsaren, utloggning mitt i spelet och stängd flik mitt i spelet.
- **Plugga:** lärarens sida. Vi såg bara att ett dolt läge inte syns för eleven.
