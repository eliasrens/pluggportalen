# QA-rapport: Havshoppet (epic #965, slut-QA #972)

**Havshoppet går att spela, i läxan och i Plugga. Vi hittade inga allvarliga fel.** Det är inte infört i `main` och inte
utlagt. **En elevdator är inte provad.**

**Vilken version gäller?** Hela spelet provades i version `5ba773d6`, 30 december 2026. Efter din provspelning rättades kläderna,
läxlänken och klassvyn. Det som kan ha påverkats provades om i version `a8936160` samma kväll ([§15](#15-slutkontroll-efter-provspelningen)).
Avsnitt 2–10 gäller `5ba773d6`. Skärpan ([§7](#7-skärpan-så-läser-du-av-raden)) kontrollerades för sig i #980, i version `e535a118` på ett NVIDIA RTX 4050 och ett Intel-kort.

## Sammanfattning till Elias

### Klart

- **I läxan:** alla läxor med gångertabell har två knappar, "Hoppa på isflak" och "Skriv svaren". Läraren gör inget nytt.
- **I Plugga:** Havshoppet är ett eget spelläge för områden med gångertabeller eller quizfrågor.
- **Tre världar:** Ishavet, Sköldpaddslagunen och Näckrosdammen. Sedan börjar varv 2, lite snabbare.
- **Dina tillägg:** plask med 5–9 rätt ger 5 av 10, rekordet sjunker aldrig och klass-EXP ges en gång per omgång.
- **2D-reserv:** hinner datorn inte med 3D (bara simulerat) fortsätter samma fråga i en enklare bild.
- **Hela ytan:** Havshoppet, Gruvan, Skattjakten och Spökjakten fyller hela ytan bredvid menyn.
- **Rättat efter din provspelning:** figuren behåller kläderna med pärlhalsband och amulett, hattar och horn är hela, en utloggad elev
  på en läxlänk får logga in och kommer till läxan, och klassvyn visar bästa resultat per område.
- **Kurragömma och Matchdagen** fick samma rättning av kläderna. Vi jämförde dem med `main` och hittade inga nya fel ([§15](#15-slutkontroll-efter-provspelningen)).

### Kvar

- **Inte provat på elevdator.** Vi vet inte hur fort spelet går på elevernas HP-datorer. Prova på en innan klassen får det.
- Ingen människa har spelat versionen med rättningarna. Testerna skickade nästan alla klick och tangenter med skript.
- Ett litet fel på mobil: vid en lång quizfråga hamnar "✓ Rätt!" nedanför skärmen. Den gröna bocken
  på svaret syns, men bara i ungefär 0,3 sekunder ([§13](#13-kända-fel)).
- På mobil är de bakre blocken små att trycka på. Prova gärna med fingret på en riktig mobil ([§5](#5-styrning)).
- Kurragömma är inte provat i en riktig lektion med flera elever efter ändringen, bara i förhandsvisningen.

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
4. **Bilden:** blir den skarp? På ett känt, starkt grafikkort ska det ta ett par sekunder, på andra ungefär 14. Läs av raden längst ner till vänster ([§7](#7-skärpan-så-läser-du-av-raden)).

### Val vi gjorde åt dig

Säg till om du vill ändra något. De här märks mest:

- **Ett rekord per elev i spelet,** gemensamt för tabeller, områden och läxan. Det sparas i webbläsaren, så det följer inte med till en annan dator.
  Klassvyn visar i stället elevens bästa resultat per område. Det har du sagt ja till (#984).
- **Läxlänken sparas i 30 minuter** när en utloggad elev öppnar den. Det är en bedömning, inte uppmätt: tiden räcker för att få hjälp
  med lösenordet, men en kvarglömd länk glöms snart.
- **Enhörningens horn och kaninens öron** är också hela nu, överallt där figuren visas. De var avskurna på samma sätt som de fyra teckningar du sa ja till.
- **Höga hattar är hela i Kurragömma och Matchdagen.** Figuren har samma storlek och plats som förut.
- **Matchdagen väntar inte längre på figuren.** Matchen startar med en ljus silhuett ovanför kaptenen, och figuren kommer strax efter.
- **Tabellvalet i Plugga** börjar på 2, 5 och 10. Sedan minns spelet elevens eget val.
- **Lämnar eleven Plugga-spelet mitt i** utan att trycka på Sluta blir det inga mynt. I läxan sparas det som är gjort.
- **Farten** ökar 15 % per varv, till högst 1,6 gånger.
- **En missad quizfråga** kommer inte tillbaka direkt. Ett missat tal i en gångertabell gör det.
- **Långa quizsvar** blir A, B, C och D på blocken, med hela svaret i rutor under frågan.
- **Skärpan** (#980): alla datorer börjar med samma lite mjuka bild som förut. Bara en dator med ett känt, starkt
  grafikkort hoppar direkt till full skärpa. På alla andra går det i steg och tar ungefär 14 sekunder, som förut.
- **Ännu finare än skärmen** provades och togs bort (#980), för bytet gav ett kort hack också på ett starkt grafikkort.
- **Orkar datorn ändå inte** går bilden tillbaka. Varje nytt försök väntar längre, så att en dator på gränsen inte pendlar.
- **Kraschar spelet** medan skärpan höjs provas det inte igen förrän i en ny flik.

Alla val står i [§12](#12-alla-val-vi-gjorde).

---

# Detaljer

## 1. Så testades det

**Dator:** Intel Core i5-12450H. Webbläsaren körde **utan grafikkort**, så processorn ritade allt. Bilder per sekund i rapporten gäller
därför bara den uppställningen. De säger inte hur fort spelet går på din dator eller på elevernas.
Undantaget är skärpan i [§7](#7-skärpan-så-läser-du-av-raden), som är mätt på två riktiga grafikkort i samma dator.

| Ord | Betyder |
| --- | --- |
| Mätt | Kört i webbläsaren, utan grafikkort |
| Simulerat | Räknat med en påhittad jämn klocka, alltså inte riktig fart |
| Riktig app | Hela appen mot en testdatabas på datorn |
| Minnesapp | Hela appen med en låtsasdatabas i minnet |
| Förhandsvisning | Bara spelet |

**Bilderna:** filer som börjar med `slut-983-` är från slutkontrollen av `a8936160`. Övriga `slut-` är från slut-QA av `5ba773d6`. Resten är **äldre** och togs under bygget.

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
| låst | Datorn hann inte med, eller hackade till. Ett nytt försök kommer efter 5 sekunder, och sedan allt mer sällan |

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

Version `5ba773d6`, i förhandsvisningen utan grafikkort. På datorformaten är skärpan därför sänkt: faktorn är 0.77 på Mellan och 0.46 på Låg.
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

Quiz på mobil, från #977 och alltså äldre än `5ba773d6`: [3D](qa-havshoppet/mobil-quiz-390-3d.webp) och [2D](qa-havshoppet/mobil-quiz-390-2d.webp).

## 11. Automatiska tester och utläggning

**Inga nya röda tester jämfört med `main`.**

| Hela sviten | Tester | Gröna | Röda | Överhoppade |
| --- | --- | --- | --- | --- |
| Havshoppet med rättningarna (`a8936160`) | 6 221 | 6 018 | 202 | 1 |
| Havshoppet före rättningarna (`5ba773d6`) | 6 181 | 5 978 | 202 | 1 |
| `main` (`f2daf1f0`) | 5 998 | – | 220 | – |

- **`a8936160`:** de filer som var röda kördes också på en kopia av `main` (`f2daf1f0`). Där var exakt samma namn röda.
  De två `functions-kurragomma-leta`-filerna var inte med, för de hänger sig.
- **Kurragömmas och Matchdagens testfiler för sig** (`a8936160`): de 50 filer som går att köra här och de fyra nya testfilerna från #981 gav
  763 gröna av 763. Ytterligare 45 filer, om regler och serverfunktioner, är röda för att paket saknas, också på `main`.
- **`5ba773d6`:** varje rött namn finns också på `main`. Skillnaden på 18 är filer som bara kom med i körningen av `main`: två
  `functions-kurragomma-leta`-filer, som hänger sig, och 16 hjälpfiler.
- De röda beror på paket som saknas på testdatorn (`firebase-admin`, `rules-unit-testing` och `firebase`).
- **Sex av de röda filerna gäller läxornas regler.** Sviten har alltså inte provat dem här. Havshoppet ändrar inga regelfiler.
- Bland de röda finns elva filer för Kurragömma och 34 för Matchdagen, av samma skäl. Inga av Gruvans testfiler är röda.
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

Inga allvarliga. Inget av dem är rättat. Det vi rättade efter provspelningen står inte med här.

| Fel | Var | Hur allvarligt |
| --- | --- | --- |
| "✓ Rätt!" hamnar helt utanför skärmen vid en lång fråga med fyra långa svar. Den gröna bocken på svaret syns, men bara i ungefär 0,3 sekunder ([bild](qa-havshoppet/slut-quiz-bock-mobil.webp), där spelet är pausat och sidan rullad till toppen). Är nästa fråga kort syns texten sedan i 0,9 s. Vi rättade det inte, för att rulla sidan efter varje rätt svar skulle dra eleven bort från nästa fråga | Mobil 390 × 844 | Litet |
| Andra raden i "Säkert flak!" kapas | Mobil 375 × 667 | Litet |
| Bakgrunden är ofta tom under frågan i quiz: 52–58 % av bilderna med blandade svar, 35–37 % med fyra svar | Mobil | Litet |
| Havet kan läggas om i bild när adressfältet rör sig | Korta mobiler | Litet |
| Gruvan blev inte helt skarp på 20 sekunder på Intel-kortet med en simulerad skärm på 120–165 bilder/s. Skärpan stod på 0,79 och försökte igen. Det finns ingen äldre körning att jämföra med | Dator med Intel-kort | Litet |
| Skärpan slutar höjas om skärmen går under 54 Hz mitt i spelet | Dator | Litet |
| Svar från den allra sista stunden, ungefär 0,7 sekunder, försvinner om sidan laddas om. Så var det före Havshoppet också | Läxan | Litet |
| En direktlänk till ett område utan användbara frågor öppnar startskärmen, och Starta skickar tillbaka eleven | Plugga | Litet |
| Elev A öppnar en läxlänk utloggad och går därifrån. Loggar elev B in i samma flik inom 30 minuter skickas B till den länken. B ser läxan bara om B:s egen klass har den (#982) | Läxan | Litet |
| Elev A går från läxan till en annan webbplats i samma flik och tappar inloggningen. Öppnar elev B samma länk där hamnar B i huset i stället för på läxan. Läst i koden, inte provat (#982) | Läxan | Litet |
| Amulettens hänge ritas också på figurens rygg, i Havshoppet och Gruvan. Det syns först nu när kläderna är tillbaka (#981) | Figuren | Litet |

**Fel utanför Havshoppet:**
- **Gruvan fryser i nästan två sekunder** 121 sekunder in på ett Intel-kort. Frysningen finns redan på `main` (`f2daf1f0`). Orsaken är okänd,
  och den är bara sedd på en dator, i Chrome utan synligt fönster. Uppgiften kommer från epicledaren, vi har inte provat om den här.
- `saveProgress` läser och skriver utan transaktion, i alla spellägen. Sparar samma elev från två datorer samtidigt kan ett bättre
  resultat skrivas över. Läst i koden, inte provat (#984).
- Havshoppet och Gruvan: figuren tappar alla kläder framifrån om filen med ett säsongsplagg inte går att ladda. Så var det före rättningen också (#981).
- Kurragömma: bilden kan vara nästan tom ett ögonblick när grafiken sänks av sig själv. Så var det före ändringen också. Orsaken är okänd (#981).
- Tomtesäcken, fjäderboan och mumiebandaget är pyttelite avskurna i en kant (#981).
- Lärarens inloggning på en länk till en lärarsida ger ett fel i konsolen, `Invalid URL` i `pages-varld.js`. Inloggningen fungerar ändå. Raderna
  som orsakar det är desamma på `main`, men vi har inte kört det där.
- Skattjakten: webbläsarens bakåtknapp med en fråga öppen lämnar frågan kvar på nästa sida.
- Kurragömma: figuren är mjuk på nivå Hög på en tät skärm vid 1920 × 1080.

## 14. Inte provat

- **Datorer:** en elevdator är inte provad alls. Skärpan är mätt på två riktiga grafikkort (#980), i en testwebbläsare utan fönster på en
  Linux-dator, inte i Windows. Slutkontrollen av `a8936160` kördes utan grafikkort. Du har själv provat två tidigare versioner på din dator.
  Vid den senaste provspelningen läste du av 166 bilder/s och faktor 1.00. Bilderna du skickade har 0,565 och 0,669, så de är från andra tillfällen ([§7](#7-skärpan-så-läser-du-av-raden)).
- **Kurragömma:** en riktig lektion med flera elever och projektor. Vi spelade mot robotar i förhandsvisningen.
- **Matchdagen:** en hel match från avspark till slutsignal i ett svep, och en vänskapsmatch ända till full tid. Vänskapsmatcherna är dessutom
  avstängda för eleverna, här och på `main` ([§15](#15-slutkontroll-efter-provspelningen)).
- **Läxlänken:** långsamt nät, en inloggning som går ut av sig själv, och gränsen på 30 minuter i appen. Den är bara provad i automatiska tester (#982).
- **Reglerna för databasen** i automatiska tester, för paketen saknas på testdatorn ([§11](#11-automatiska-tester-och-utläggning)).
- **Mobil och surfplatta:** riktiga apparater och ett finger på en riktig skärm.
- **Esc ur helskärm i 3D.** Det är bara provat i 2D.
- **Klass-EXP mot de riktiga reglerna.**
- **Ljud, skärmläsare och andra webbläsare.**
- **Skarp databas** (riktiga Firebase).
- **Läxan:** division, flera tabeller i samma läxa i webbläsaren, utloggning mitt i spelet och stängd flik mitt i spelet.
- **Plugga:** lärarens inställningar för läget. Klassvyns resultat är provat ([§15](#15-slutkontroll-efter-provspelningen)), och att ett dolt läge inte syns för eleven.

## 15. Slutkontroll efter provspelningen

Version `a8936160`, 30 december 2026, i Chrome utan synligt fönster och utan grafikkort, 1366 × 768. Klick och tangenter skickades av skript.
Skärpan ingår inte. Den kontrollerades i #980, i version `e535a118` på ett NVIDIA RTX 4050 och ett Intel-kort ([§7](#7-skärpan-så-läser-du-av-raden)).
#980 mätte på samma dator samtidigt, så tiderna är ungefärliga.

### Kurragömma och Matchdagen mot `main`

**Inga nya fel.** "Före" är en kopia av `main` (`f2daf1f0`), där bara förhandsvisningarna byttes ut så att figuren gick att välja. Båda spelen
provades i 3D och 2D med tre figurer: räven, julrenen och katten med trollkarlshatt.

- **Kurragömma:** en match mot robotar i förhandsvisningen: gå, lås gömstället, fem svar och slutskärmen. Tolv matcher.
- **Matchdagen:** ungefär 28 sekunder från avspark, tolv matcher. Med räven också från 88:e minuten till slutsignalen, fyra matcher.

Måtten är bredd × höjd på det som syns av figuren. Fot är avståndet från figurens fäste till fotens underkant.

| Spel | Figur | Före: storlek, fot | Efter: storlek, fot | Skillnad |
| --- | --- | --- | --- | --- |
| Kurragömma 3D (meter) | Räv | 1,47 × 2,47, fot 0,02 | 1,47 × 2,47, fot 0,02 | Ingen |
| | Katt med hatt | 1,48 × 2,51, fot 0,02 | 1,48 × 2,64, fot 0,02 | Hatten är hel |
| | Julren | Bara en svag skugga | 1,43 × 2,57, fot 0,02 | Renen syns |
| Kurragömma 2D (bildpunkter) | Räv | 26,0 × 43,8, fot 386 | 26,0 × 43,8, fot 386 | Ingen |
| | Katt med hatt | 26,1 × 44,4, fot 386 | 26,1 × 46,7, fot 386 | Hatten är hel |
| | Julren | Bara en svag skugga | 25,2 × 45,4, fot 386 | Renen syns |
| Matchdagen 3D (spelets mått) | Räv | 1,03 × 1,71, fot −0,83 | 1,03 × 1,71, fot −0,83 | Ingen |
| | Katt med hatt | 1,03 × 1,73, fot −0,83 | 1,03 × 1,82, fot −0,83 | Hatten är hel |
| | Julren | Syns inte | 1,00 × 1,78, fot −0,83 | Renen syns |
| Matchdagen 2D (planens mått) | Räv | 3,03 × 5,02, fot −3,31 | 3,03 × 5,02, fot −3,31 | Ingen |
| | Katt med hatt | 3,03 × 5,09, fot −3,31 | 3,03 × 5,37, fot −3,31 | Hatten är hel |
| | Julren | Syns inte | 2,92 × 5,23, fot −3,31 | Renen syns |

| Starttid, mitten av fem försök med räven | Före | Efter |
| --- | --- | --- |
| Kurragömma 3D | 489 ms (451–568) | 545 ms (512–610) |
| Kurragömma 2D | 175 ms (146–242) | 174 ms (161–261) |
| Matchdagen 3D, från Avspark | 304 ms (231–689) | 246 ms (227–278) |
| Matchdagen 2D, från Avspark | 117 ms (110–158) | 100 ms (85–136) |

Kurragömma i 3D startade ungefär 50 ms långsammare i mitten, men försöken går in i varandra.

- **Fel i konsolen:** inga från spelen, varken före eller efter. Det enda var att testservern saknar `favicon.ico`.
- **Farten i Kurragömma 3D,** fyra försök: 16–19 bilder/s före och 19–20 efter. På en av bilderna efter ändringen syns beskedet att
  grafiken sänktes av sig själv. I fyra nya matcher per version kom det aldrig.

Före överst, efter nederst: räven, julrenen och katten med hatt.

![Kurragömma före och efter](qa-havshoppet/slut-983-kurragomma.webp)

![Matchdagen före och efter](qa-havshoppet/slut-983-matchdagen.webp)

### Vänskapsmatchen i Matchdagen

Godkänt, men **eleverna kan inte nå den i dag.** Fliken Vänskap är pausad i koden (`VANSKAP.pausad`), på samma sätt på `main`. Vi slog på den i en egen
kopia av `a8936160` och spelade med två elever mot testdatabasen. Matchen startade i 3D ungefär två sekunder efter "Anta". Båda såg sin figur ovanför
kaptenen, katten med hatt och julrenen. De spelade till 16:e minuten. I en andra match lämnade den ena, och den andra vann på walkover. Inga fel i konsolen.

![Vänskapsmatchen med katten ovanför kaptenen](qa-havshoppet/slut-983-vanmatch.webp)

### Läxan, från länk som utloggad

Godkänt, i riktig app mot testdatabasen, med pärlhalsband, mantel och keps.

- Länken till läxan visade inloggningen, inte "Läxan finns inte". Efter inloggningen kom läxan direkt.
- 6 rätt, ett plask och 2 rätt gav 8 rätta svar, rekord 7 och **8 mynt** (från 0 till 8). Läxan sparade 8 rätt och 1 försök.

### Klassvyn

Godkänt, samma elev och samma app. Rekordet i spelet var 7 hela tiden.

| Omgång i Plugga | Sparat för området | Mynt |
| --- | --- | --- |
| Område A, 3 rätt | 3 | 3 |
| Område A, 1 rätt | 3 | 1 |
| Område A, 4 rätt | 4 | 3 (tredje gången ger 60 %) |
| Område B, 2 rätt | 2 | 2 |

Lärarens klassvy visade "bästa 4 p" för område A och "bästa 2 p" för område B. Texten syns när musen hålls över brickan.

![Klassvyn med Havshoppet i två områden](qa-havshoppet/slut-983-klassvyn.webp)

### Havshoppet och Gruvan med pärlhalsband

Godkänt, i förhandsvisningen i 3D. I Havshoppet blev det 31 rätt i rad genom alla tre världarna och in i varv 2. I Gruvan gick figuren runt i 50 sekunder,
men bröt ingen kristall. Keps, mantel och svärd satt på hela tiden i bilderna vi tog. Inga fel från spelen i konsolen.
