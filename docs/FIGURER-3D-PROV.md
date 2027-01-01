# Prov: figurerna i 3D

Issue #1030, 2026-12-31. Räven, katten och pingvinen i samma stil som möblerna. Inget är inkopplat i appen.

- Titta själv: `preview/preview-figurer-3d.html`
- Bilder: [räven](figurer-3d/raven.webp), [katten](figurer-3d/katten.webp), [pingvinen](figurer-3d/pingvinen.webp), [alla rörelser med kläder](figurer-3d/rorelser.webp)
- **Det här är provet, inte läget i dag.** Provet blev `src/figur3d/` (#1032–#1039), med alla figurer och plagg. Hur den fungerar, hur man kopplar in den, mätningarna och kända skillnader står i [FIGURER-3D.md](FIGURER-3D.md).

## Kort svar

Det går, och figurerna känns igen direkt. Formerna är tagna ur samma mått som dagens bilder, så storlekar, färger, ögon och mun hamnar på samma ställe. 23 av de 30 figurerna passar kroppen som den är. Kläderna är det större arbetet, inte figurerna.

## Hur likt blev det?

Mätt utan kläder, 3D-figuren lagd ovanpå dagens bild:

| Figur | Samma siluett framifrån | Samma siluett bakifrån |
|---|---|---|
| Räven | 95 % | 85 % |
| Katten | 94 % | 97 % |
| Pingvinen | 99 % | 99 % |

Från sidan finns ingen bild att jämföra med. Där är nosen, näbben, magens djup och svansens läge mina gissningar.

**Det som blev bra**
- Ansiktena, färgerna och de mörka konturerna.
- Rävens svans med vit tipp och de mörka örontipparna bakifrån.
- Pingvinen, som är nästan identisk med bilden framifrån.
- Alla sex rörelser använder samma kod för alla tre. Figurerna blinkar och blundar när de sover.

**Det som inte blev helt likt**
- Bakifrån ligger armarna delvis bakom kroppen. I dagens bild är de ritade ovanpå ryggen.
- Rävens svans är smalare bakifrån än i bilden. Det är därför siffran är 85 %.
- Strecket runt handen, där den möter armen, syns svagare.
- Strecket på insidan av pingvinens vingar syns bara delvis framifrån.
- Kinderna är smalare framifrån, för de följer huvudets rundning.
- Färgerna får skuggor. Kattens blå blir lite gråare nedtill på huvudet.
- Fötterna sitter direkt på kroppen, som i bilden. Korta ben växer fram när figuren går eller sitter.

## Mätvärden

| | Trianglar utan kläder | Med keps och halsband | Ritanrop |
|---|---|---|---|
| Räven | 12 486 | cirka 19 100 | 2, med kläder 4 |
| Katten | 12 084 | cirka 18 700 | 2, med kläder 4 |
| Pingvinen | 8 116 | 14 758 | 2, med kläder 4 |

Gränsen var 6 ritanrop. Hela figuren med konturen är ett, skuggan ett och varje plagg ett. Pallen och sängen räknas inte in. Farten på elevernas datorer är inte mätt. Visas många figurer samtidigt bör de få en enklare form på håll.

## Kläderna

Ett plagg är ett eget recept som sitter fast i en led: hatten i huvudet, halsbandet i bålen. Därför följer de med i alla rörelser. Halsbandet läggs längs figurens egen kropp, så samma recept passar både räven och pingvinen.

| Sort | Antal i dag | Så kan det göras |
|---|---|---|
| Hattar | 15 | Som kepsen. Hög hatt, krona och mössa är enkla former. Öronen sticker ut genom hatten, ungefär som i bilden. |
| Halssaker | 8 | Som pärlhalsbandet. Halsduk och slips behöver en del som hänger. |
| Handsaker | 11 | Fästs i handen. Inte provat. |
| Ansiktssaker | 9 | Läggs på ansiktet som ögonen. Näbb och nos behöver egna lägen. Inte provat. |
| Ryggsaker | 5 | Mantel och vingar. Svårast: de krockar med svansen, stolen och sängen. Inte provat. |

Säsongskläderna för Halloween och jul kommer utöver de 48.

## Vilka figurer passar kroppen?

| Grupp | Figurer |
|---|---|
| Passar som den är, 23 | räv, katt, hund, panda, groda, enhörning, drake, lejon, koala, björn, tiger, kanin, gris, ko, apa, hamster, mus, kyckling, varg, rådjur, tvättbjörn, elefant, get |
| Egen kropp, klar eller nästan, 2 | pingvin (klar), uggla (samma äggform) |
| Kroppen passar, men något måste bestämmas, 2 | **Biet**: vingarna sitter där manteln ska sitta. **Sköldpaddan**: skalet är ritat på magen i dag, men hör hemma på ryggen i 3D. Då ser den inte ut som i dag framifrån. |
| Behöver ett eget ytterlager, 2 | får (ull), igelkott (taggar) |
| Passar inte, 1 | roboten: fyrkantig kropp, antenn och flera utvecklingssteg |

Några i första gruppen har en sak som krockar med kläder: elefantens snabel hänger över halsbandet, och enhörningens horn och rådjurets horn går genom hattar. De tolv köpbara säsongsfigurerna är inte genomgångna.

## Hur stort blir arbetet?

- **Grunden är klar**: kroppen, lederna, rörelserna och konturen, cirka 600 rader. En ny figur är cirka 50 rader.
- **27 figurer kvar.** Ungefär 20 är varianter av räven och katten. Uggla, får, igelkott, sköldpadda, bi och robot tar mer. För mig är det uppskattningsvis en halv till en timme att skriva och justera alla mot bilderna, plus din tid att titta igenom dem.
- **46 plagg kvar, plus säsongens.** Det är fler än figurerna, och varje plagg måste kontrolleras på flera kroppar och i flera rörelser. Räkna med mer arbete än för figurerna.
- **Inkopplingen** i rum, spel och shop är inte undersökt här och måste planeras för sig.

Förslag om du säger ja: ta figurerna först, sedan hattar och halssaker, och ryggsakerna sist. Så länge ett plagg saknas i 3D behöver vi bestämma vad eleven ser.

## Att bestämma

1. Är likheten tillräcklig för att gå vidare?
2. Ska sköldpaddans skal flytta till ryggen?
3. Vad ska en elev se som bär ett plagg som inte finns i 3D än?
