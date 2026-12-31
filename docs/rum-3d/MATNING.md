# Mätning av 3D-rummet på inbyggd Intel-grafik (#1013)

**Alla siffror här är preliminära.** De är mätta med den första versionen av mätkommandot. Det räknade webbläsarens bildrutor, inte
bilderna som rummet ritade, och är rättat sedan dess. Två hela körningar med det rättade kommandot återstår.

**Elevernas HP-datorer är inte provade.** Allt är mätt på en enda dator: en bärbar med i5-12450H (12 trådar), 16 GB minne, Linux och
Chrome 159 utan fönster. Den är troligen snabbare än en skoldator.

## Gör om mätningen

```
node admin/qa-rum3d-matning.mjs
```

Det tar ungefär 20 minuter. Kör inget annat tungt under tiden. Enskilda fall: `--fall=litet,minne`. En annan utcheckning: `--rot=/mapp`, och
`--kod=a0da873f` om mappen inte har något eget git.

| Kod | Betyder |
| --- | --- |
| 0 | Alla tio fall är mätta vid låg last, och målen är nådda |
| 1 | Något är missat. Det står under BRISTER |
| 2 | Det var inte Intel-kortet som ritade |
| 3 | OFULLSTÄNDIG: något fall saknas, eller mättes när något annat tog mer än 15 % av datorn |

Rummet är den riktiga appen i helskärm, 1366 × 768, med 40 saker (minst tio utan recept) och fem djur framme. Kortet är
`ANGLE (Intel, Mesa Intel(R) Graphics (ADL GT2), OpenGL ES 3.2)`, kantutjämning 4 prov.

## Målen

Sämsta värdet med 40 saker, av alla moment. Före är den fullständigaste före-körningen, FORE.

| Mål | Före | Efter (körning 1) |
| --- | --- | --- |
| Medel minst 40 bilder/s | 59,8 | 59,4 (litet rum, kväll) |
| Aldrig under 25 | 58 | 57 (litet rum, kväll) |
| Högst 120 ritanrop, med skuggan | **141, missat** | 98 |
| Längsta bildruta | 33 ms | 33 ms |

Före = koden i `a0da873f`, alltså efter #1012. Efter = `54f0920a`.

Fallet "40 saker" mättes två gånger före åtgärderna, och de skiljer sig:

| Före, bara fallet "40 saker" | Medel | Sämsta sekund | Längsta bildruta | Ritanrop med skuggan | Last före |
| --- | --- | --- | --- | --- | --- |
| Första körningen | 59,9 | 56 | 83 ms | 141 | 7,8 % |
| FORE | 59,9 | 59 | 33 ms | 141 | 39,8 % |

Så ska siffrorna läsas:

- **60 är taket.** Webbläsaren visar högst 60 bilder i sekunden. Marginalen syns i stället i hur lång tid en bild tar, i tabellen nedanför.
  40 bilder/s är 25 ms per bild.
- **"Aldrig under 25" är sämsta sekund.** Ett enda stopp på upp till ungefär 0,58 sekunder ryms i den utan att målet missas. Därför skriver
  kommandot också ut längsta uppehåll och antal uppehåll över 40 ms.
- **Körning 1 räknade webbläsarens bildrutor.** Den skrev också ut hur många bilder rummet ritade: minst 59,5 i sekunden i alla
  moment med 40 saker utom rumsbytena, som hade 54,6. Spelaren stod då stilla korta stunder mellan bytena. Sämsta sekund är inte
  mätt på det sättet än.

## Hur länge en bild tar

| Rum | Före, dag | Före, kväll | Efter, dag | Efter, kväll |
| --- | --- | --- | --- | --- |
| 40 saker | 5,4 ms | 13,9 ms | 7,6 ms | 15,5 ms |
| 60 saker | 8,0 ms | 14,3 ms | 9,0 ms | 10,1 ms (figuren såg lite av rummet) |
| Litet rum, 40 saker | 7,8 ms | 16,2 ms | 7,7 ms | 15,1 ms |
| Litet rum, 60 saker | inte mätt | inte mätt | 8,7 ms | 9,5 ms (i möbleringen) |
| Låg, 40 saker | inte mätt | inte mätt | 4,4 ms | 3,2 ms |
| Hög, 40 saker | inte mätt | inte mätt | 7,6 ms | 9,7 ms |

- **Kvällen har minst marginal.** I en tidigare, kort körning tog en bild i det lilla rummet på kvällen 18,3 ms.
- **Åtgärden kostar lite på dagen.** Före och efter mätta växelvis tre gånger: ungefär 6,5 ms blev 7,2 ms i möbleringen på dagen. På kvällen
  och i gången var det ingen skillnad. Den mätningen är säkrare än tabellen, där lasten före "40 saker" var 39,8 % i före-mätningen.

## Ritanrop

| Rum | Före | Före, med skuggan | Efter | Efter, med skuggan |
| --- | --- | --- | --- | --- |
| 40 saker | 119 | 141 | 76 | 98 |
| Litet rum, 40 saker | 114 | 137 | 71 | 95 |
| 60 saker | 165 | 194 | 104 | 134 |
| Litet rum, 60 saker | 160 | 188 | 101 | 128 |

Målet gäller 40 saker. Med 60 saker är det 134 i den bild där skuggan räknas om, alltså när en sak flyttas. Skuggan räknas
en gång per flytt, inte i varje bild. `test/rum3d-matning.test.js` bevakar båda.

En möbel är ett ritanrop. En platt bild är två, för three ritar baksidan och framsidan var för sig. Testet räknade först bara en, så det var
för snällt med 17 ritanrop i rummet med 40 saker. Nu ger testets räknare samma tal som webbläsaren: 72, 101 och 71 i möbleringen.

## Nivå och upplösning

- Rummet hamnar av sig självt på **Mellan, 1366 × 768**. Det börjar på 946 × 532. I varje mätt rum på Mellan och Hög var
  det framme när de första 16 sekunderna var slut. Vi har också sett ungefär 14 sekunder, men den mätningen är inte sparad.
- Låg ligger på 568 × 319 och Hög på 1366 × 768. Båda höll 59 eller mer i sämsta sekund.
- Ingen sänkning av nivån i något moment.

## Rumsbyten och reservrutan

20 av 20 rumsbyten i gå-läget gick, och rutan "Datorn orkar inte visa rummet i 3D just nu" kom aldrig. Det gäller också när datorn hängde sig
0,7 sekunder i varje byte, både före och efter åtgärderna.

### Rummet som försvann i #1012

**Vad det var den gången är inte bevisat.** Varken ett rumsbyte eller ett enda långt stopp tar bort rummet: 20 byten, 20 byten med stopp
på 0,7 sekunder och tre stopp på en sekund prövades på den gamla koden. Två andra saker gjorde det, på en dator som höll 60 bilder/s:

1. **Att dra en möbel lite i taget.** Rummet ritar bara när något ändras. Vakten räknade pauserna som en långsam dator, sänkte nivån till Låg och
   tog sedan bort rummet.
2. **Att webbläsaren tappar grafiken.** Då kom rutan direkt.

Båda är rättade. Pauser räknas inte. Rummet tas bort först efter fyra långsamma omgångar i rad på Låg. Tappas grafiken byggs rummet upp igen
efter en sekund, med eleven kvar i det. Händer det igen inom en minut kommer rutan.

### Ett fel som finns kvar: snabbt till gården och tillbaka

När adressen byttes till gården och direkt tillbaka till rummet försvann rummet i 13 av 40 försök. Datorn var då upptagen till 80 % av ett
annat program. I 15 senare försök hände det inte, men lasten är inte avläst då. Adressen stod kvar på rummet, men inget rum visades och det kom
inte tillbaka på 3,7 sekunder.

Troligen hinner resan till gården ifatt: `varld-gard.js` väntar på kameran och åker sedan till gården fast eleven har ångrat sig, och då stängs
rummet. Det är läst ur koden, inte bevisat. Felet ligger utanför `src/rum3d/` och är inte rättat här. Det får ett
eget ärende i epicen, direkt efter #1013.

## När inget rör sig

Rummet ritar 2 bilder i sekunden. Sidan arbetade 11,6 % av tiden efter åtgärderna. Den gamla koden mättes två gånger och gav 7,5 % och 12,4 %.
Talet varierar alltså lika mycket utan att koden ändras, och mätningen visar ingen skillnad. Den kod som körs i varje bildruta tar bara
ungefär 0,1 ms per bildruta, både före och efter. Det är runt en halv procent av tiden. Resten är inte uppdelat.

## Minne

Inte godkänt än. Rummet öppnas elva gånger, och minnet läses varje gång. Emellan går eleven ut till huset. Förut gick fallet via gården, men
då kunde rummet försvinna av felet ovan, och då mättes ett stängt rum. Är rummet inte öppet när minnet läses är fallet underkänt.

I körning 1, som gick via gården, lästes ett värde av när rummet var stängt, troligen av det felet. Datorn var dessutom upptagen till 69 %.
I två tidigare, korta körningar, också via gården, var det 32 former, 20 bilder och en WebGL-yta både vid första och elfte öppningen, och minnet gick från 9,5 till
11,4 MB i den ena och från 9,9 till 14,4 MB i den andra. Vi har också sett 40 öppningar i rad hålla sig mellan 10,5 och 11,4 MB, men den
mätningen är inte sparad.

## Datorns last

Enligt `top`, precis före varje fall. Nästa version läser också av andra program medan fallet pågår.

| Fall | Före-mätningen | Körning 1 |
| --- | --- | --- |
| 40 saker | **39,8 %** | 0,9 % |
| Vakten | 13,7 % | 11,4 % |
| Stilla | 1,1 % | 2,0 % |
| 60 saker | **15,7 %** | 0,7 % |
| Litet rum, 40 saker | 1,6 % | 1,8 % |
| Litet rum, 60 saker | 1,6 % (avbröts) | 1,2 % |
| Låg | inte mätt | 0,7 % |
| Hög | inte mätt | 0,9 % |
| Långsammare processor | 3,1 % (en egen körning) | 4,0 % |
| Minne | inte mätt | **69,3 %** |

**Körning 2 är ofullständig.** En webbläsare som någon annan använde tog åtta till nio kärnor, så den avbröts. Bara "40 saker" hann bli klart:
medel 59,8 till 60,0 bilder/s, sämsta sekund 58, längsta bildruta 50 ms. Lasten före det fallet skrevs aldrig ut. Några minuter senare var
den 74 %, så raden visar troligen vad rummet klarar när datorn är upptagen med annat. Den räknas inte som en godkänd körning.

## Rättat i mätkommandot efter körning 1

| Fel | Nu |
| --- | --- |
| Webbläsarens bildrutor räknades, så ett rum som slutat rita fick 60 | Bara bilder som rummet ritar räknas |
| Rumsbytena hade pauser | Figuren vänder eller går hela tiden, så samma gränser gäller där |
| Nivån och duken kontrollerades inte | Fel nivå, byte av nivå eller fel storlek är en brist |
| Figuren gick fram och tillbaka vid dörrar och väggar | Den går en fast rutt runt hela golvet. Sträckan skrivs ut och har en lägsta gräns |
| "60 saker, går, kväll" visade 42 ritanrop, mot 104 på dagen | Gången måste komma upp i 70 % av ritanropen i möbleringen |
| Hacket när eleven går in och när det blir kväll spelades inte in | Inspelningen börjar före klicket |
| Minnet lästes av i ett stängt rum | Den går via huset i stället för gården, väntar på 40 saker och en WebGL-yta, och skriver ut alla elva värden |
| Ett fel i ett fall stoppade alla fall efter det | Felet är en brist, och nästa fall körs |
| Fel i konsolen hamnade på det sista fallet | De hamnar på fallet där de hände |
| Skärpan kontrollerades medan den var på väg upp | Den kontrolleras från "snurrar" och framåt |
| "Kod:" visade fel commit för en mapp utan eget git (FORE.txt säger `06c1aacd`, men det var `a0da873f`) | Den säger "okänd", eller det som står i `--kod` |
| En del av fallen kunde ge "KLARAT" | "KLARAT" och kod 0 kräver alla tio fall vid låg last |

- **De 42 ritanropen:** rummet ritade 60 bilder/s och figuren gick 14 m, så inget hade stannat. Troligen gick den vid en vägg där nästan inget
  syntes. Uppspelad i node gav samma gång 69 ritanrop, så exakt vad som hände är inte klarlagt.
- **Litet rum:** figuren gick bara 5 till 6 m på 12 sekunder. Med 40 saker finns 0,8 kvadratmeter golv som går att nå. Med den nya rutten blir det
  6 m i node, mot 24 m i det vanliga rummet.

## Chromes eget stopp

På den här datorn står allt still i ungefär 1,9 sekunder, 122 sekunder efter att Chrome har startat. Det händer också på en tom sida utan vår kod.
Mätningen börjar efter det. Orsaken är okänd.

## Återstår

- Två hela körningar med det rättade kommandot, vid låg last.
- Minnet, hacket när eleven går in och när det blir kväll, och sämsta sekund räknad på ritade bilder.
- Före-siffror för litet rum med 60 saker, Låg, Hög och minnet.
- Elevernas HP-datorer.
