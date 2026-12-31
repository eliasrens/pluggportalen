# Mätning av 3D-rummet på inbyggd Intel-grafik (#1013)

**Målen är nådda på den här datorn.** Sämst med 40 saker: 58,1 bilder i sekunden i medel, 53 i sämsta sekund och 98 ritanrop.

**Elevernas HP-datorer är inte provade.** Allt är mätt på en enda dator: en bärbar med i5-12450H (12 trådar), 16 GB minne, Linux och
Chrome 159 utan fönster. Den är troligen snabbare än en skoldator.

**Är grafikkortet för långsamt missas målen, också på Låg.** I ett kontrollprov lades en tung extra bild över rummet, så att en bild tog ungefär
40 ms. Då blev medel 17,3 till 25,3 bilder i sekunden och sämsta sekund 8, fast rummet sänktes från Hög till Låg. Provet visar också att
mätkommandot märker när målen missas.

## Gör om mätningen

```
node admin/qa-rum3d-matning.mjs
```

Det tar 15 till 20 minuter. Kör inget annat tungt under tiden. Enskilda fall: `--fall=litet,minne`. En annan utcheckning: `--rot=/mapp`, och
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

Sämsta värdet med 40 saker, av 29 moment: normalt rum, litet rum, Låg och Hög.

| Mål | Hel omgång | Sammansatt omgång |
| --- | --- | --- |
| Medel minst 40 bilder/s | 58,1 (20 rumsbyten) | 58,1 (20 rumsbyten) |
| Aldrig under 25, sämsta sekund | 53 (20 rumsbyten) | 53 (går in) |
| Högst 120 ritanrop, med skuggan | 98 (drar en sak, 20 rumsbyten) | 98 (drar en sak, 20 rumsbyten) |
| Längsta uppehåll (inget mål) | 133 ms (20 rumsbyten) | 117 ms (20 rumsbyten) |

**Det är en hel omgång och en sammansatt, inte två hela.** Den hela kördes i ett svep på `f491dbd7`, med alla tio fall och kod 0. Den andra
började på `528740e8`, men ett fel i mätkommandot avbröt fallet "litet rum, 60 saker" och de fyra efter det. Fem fall var klara då. Låg, Hög,
långsammare processor och minne kördes om för sig på `528740e8`, och litet rum med 60 saker på `f491dbd7` när felet var rättat. Rummets kod och
figurens väg är lika i båda.

Så ska siffrorna läsas:

- **60 är taket.** Webbläsaren visar högst 60 bilder i sekunden. Marginalen syns i stället i hur lång tid en bild tar, längre ner.
  40 bilder/s är 25 ms per bild.
- **"Aldrig under 25" är sämsta sekund.** Ett enda stopp på upp till ungefär 0,58 sekunder ryms i den utan att målet missas. Därför står
  längsta uppehåll och antal uppehåll över 40 ms med i tabellen.
- **Bara bilder som rummet ritade räknas**, inte webbläsarens bildrutor.

## Alla moment

Ritanrop står utan och med den bild där skuggan räknas om.

| Fall | Moment | Hel: medel | sämsta sekund | längsta uppehåll | över 40 ms | Sammansatt: medel | sämsta sekund | längsta uppehåll | över 40 ms | Ritanrop, med skuggan |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 40 saker | öppnar, snurrar | 59,9 | 59 | 33 ms | 0 | 60,0 | 60 | 17 ms | 0 | 72, 72 |
| 40 saker | snurrar | 60,0 | 60 | 17 ms | 0 | 60,0 | 60 | 17 ms | 0 | 72, 72 |
| 40 saker | drar en sak | 59,8 | 59 | 33 ms | 0 | 60,0 | 60 | 17 ms | 0 | 74, 98 |
| 40 saker | går in | 58,7 | 55 | 67 ms | 2 | 58,2 | 53 | 83 ms | 2 | 74, 74 |
| 40 saker | går, dag | 60,0 | 60 | 17 ms | 0 | 60,0 | 60 | 17 ms | 0 | 75, 75 |
| 40 saker | blir kväll, går | 59,0 | 56 | 83 ms | 1 | 59,3 | 57 | 67 ms | 1 | 72, 72 / 73, 73 |
| 40 saker | går, kväll | 60,0 | 60 | 17 ms | 0 | 60,0 | 60 | 17 ms | 0 | 75, 75 |
| 40 saker | 20 rumsbyten | 58,1 | 53 | 133 ms | 16 | 58,1 | 54 | 117 ms | 16 | 74, 98 |
| vakten | drar i små ryck | 6,5 | 4 | 233 ms | 103 | 6,5 | 4 | 234 ms | 103 | 65, 89 |
| vakten | snurrar i små ryck | 60,0 | 60 | 17 ms | 0 | 60,0 | 60 | 17 ms | 0 | 72, 72 |
| vakten | går i små steg | 60,0 | 60 | 17 ms | 0 | 59,8 | 54 | 67 ms | 1 | 73, 73 |
| vakten | hänger sig 1 s, tre gånger | 42,0 | 1 | 1000 ms | 2 | 42,0 | 1 | 1000 ms | 2 | 72, 72 |
| vakten | tappar grafiken en gång | 45,4 | 0 | 1200 ms | 1 | 45,6 | 0 | 1183 ms | 2 | 73, 97 |
| vakten | 20 rumsbyten, hänger sig 0,7 s i varje | 38,7 | 17 | 733 ms | 21 | 38,6 | 17 | 733 ms | 21 | 74, 98 |
| 40 saker | stilla | 2,0 | 1 | 517 ms | 21 | 2,0 | 1 | 517 ms | 21 | 70, 70 |
| 60 saker | öppnar, snurrar | 60,0 | 60 | 17 ms | 0 | 59,9 | 59 | 33 ms | 0 | 101, 101 |
| 60 saker | snurrar | 60,0 | 60 | 17 ms | 0 | 60,0 | 60 | 17 ms | 0 | 101, 101 |
| 60 saker | drar en sak | 60,0 | 60 | 17 ms | 0 | 60,0 | 60 | 17 ms | 0 | 103, 134 |
| 60 saker | går in | 58,9 | 56 | 67 ms | 1 | 58,9 | 56 | 67 ms | 1 | 102, 102 |
| 60 saker | går, dag | 60,0 | 60 | 17 ms | 0 | 60,0 | 60 | 17 ms | 0 | 104, 104 |
| 60 saker | blir kväll, går | 60,0 | 60 | 17 ms | 0 | 59,8 | 59 | 33 ms | 0 | 104, 104 |
| 60 saker | går, kväll | 60,0 | 60 | 17 ms | 0 | 60,0 | 60 | 17 ms | 0 | 104, 104 |
| litet rum, 40 saker | öppnar, snurrar | 59,9 | 59 | 33 ms | 0 | 60,0 | 60 | 17 ms | 0 | 71, 71 |
| litet rum, 40 saker | snurrar | 60,0 | 60 | 17 ms | 0 | 60,0 | 60 | 17 ms | 0 | 71, 71 |
| litet rum, 40 saker | drar en sak | 60,0 | 60 | 17 ms | 0 | 59,8 | 59 | 33 ms | 0 | 71, 95 |
| litet rum, 40 saker | går in | 58,7 | 55 | 83 ms | 1 | 58,7 | 55 | 83 ms | 1 | 70, 70 |
| litet rum, 40 saker | går, dag | 60,0 | 60 | 17 ms | 0 | 60,0 | 60 | 17 ms | 0 | 71, 71 |
| litet rum, 40 saker | blir kväll, går | 59,5 | 58 | 50 ms | 1 | 59,8 | 59 | 33 ms | 0 | 71, 71 |
| litet rum, 40 saker | går, kväll | 60,0 | 60 | 17 ms | 0 | 59,8 | 58 | 33 ms | 0 | 71, 71 / 69, 69 |
| litet rum, 60 saker | öppnar, snurrar | 59,9 | 59 | 33 ms | 0 | 59,9 | 59 | 33 ms | 0 | 99, 99 |
| litet rum, 60 saker | snurrar | 60,0 | 60 | 17 ms | 0 | 60,0 | 60 | 17 ms | 0 | 99, 99 |
| litet rum, 60 saker | drar en sak | 60,0 | 60 | 17 ms | 0 | 59,8 | 59 | 33 ms | 0 | 95, 128 |
| litet rum, 60 saker | blir kväll, snurrar | 59,4 | 56 | 83 ms | 1 | 59,0 | 56 | 83 ms | 2 | 101, 101 |
| Låg, 40 saker | öppnar, snurrar | 60,0 | 60 | 17 ms | 0 | 60,0 | 60 | 17 ms | 0 | 71, 71 |
| Låg, 40 saker | snurrar | 60,0 | 60 | 17 ms | 0 | 60,0 | 60 | 17 ms | 0 | 71, 71 |
| Låg, 40 saker | drar en sak | 60,0 | 60 | 17 ms | 0 | 60,0 | 60 | 17 ms | 0 | 73, 73 |
| Låg, 40 saker | går in | 58,9 | 56 | 83 ms | 1 | 58,4 | 54 | 83 ms | 2 | 73, 73 |
| Låg, 40 saker | går, dag | 60,0 | 60 | 17 ms | 0 | 60,0 | 60 | 17 ms | 0 | 74, 74 |
| Låg, 40 saker | blir kväll, går | 59,5 | 58 | 50 ms | 1 | 59,5 | 58 | 50 ms | 1 | 74, 74 |
| Låg, 40 saker | går, kväll | 60,0 | 60 | 17 ms | 0 | 60,0 | 60 | 17 ms | 0 | 74, 74 |
| Hög, 40 saker | öppnar, snurrar | 60,0 | 60 | 17 ms | 0 | 59,9 | 59 | 33 ms | 0 | 71, 71 |
| Hög, 40 saker | snurrar | 60,0 | 60 | 17 ms | 0 | 60,0 | 60 | 17 ms | 0 | 71, 71 |
| Hög, 40 saker | drar en sak | 60,0 | 60 | 17 ms | 0 | 60,0 | 60 | 17 ms | 0 | 73, 97 |
| Hög, 40 saker | går in | 58,9 | 56 | 67 ms | 1 | 58,7 | 55 | 83 ms | 1 | 73, 73 |
| Hög, 40 saker | går, dag | 60,0 | 60 | 17 ms | 0 | 60,0 | 60 | 17 ms | 0 | 74, 74 |
| Hög, 40 saker | blir kväll, går | 59,8 | 59 | 33 ms | 0 | 59,2 | 57 | 67 ms | 1 | 74, 74 |
| Hög, 40 saker | går, kväll | 60,0 | 60 | 17 ms | 0 | 60,0 | 60 | 17 ms | 0 | 74, 74 |
| Långsammare processor | öppnar, snurrar | 60,0 | 60 | 17 ms | 0 | 60,0 | 60 | 17 ms | 0 | 72, 72 |
| Långsammare processor | snurrar | 60,0 | 60 | 17 ms | 0 | 60,0 | 60 | 17 ms | 0 | 72, 72 |
| Långsammare processor | drar en sak | 60,0 | 60 | 17 ms | 0 | 60,0 | 60 | 17 ms | 0 | 74, 98 |
| Långsammare processor | går in | 57,9 | 52 | 83 ms | 2 | 57,6 | 51 | 100 ms | 2 | 74, 74 |
| Långsammare processor | går, dag | 60,0 | 60 | 17 ms | 0 | 60,0 | 60 | 17 ms | 0 | 75, 75 |
| Långsammare processor | blir kväll, går | 59,8 | 59 | 33 ms | 0 | 59,8 | 59 | 33 ms | 0 | 75, 75 |
| Långsammare processor | går, kväll | 60,0 | 60 | 17 ms | 0 | 60,0 | 60 | 17 ms | 0 | 75, 75 |

- **Rumsbytena ger ett litet hack.** På 20 byten blev det 16 uppehåll över 40 ms i båda omgångarna, som längst 133 ms. Orsaken är inte undersökt.
- **Att gå in och att det blir kväll** ger högst två uppehåll över 40 ms, som längst 100 ms.
- **Vakten och Stilla räknas inte mot målen.** Där står rummet stilla, hänger sig eller tappar grafiken med flit.
- **"Långsammare processor" är inget bevis för en långsam dator.** Processorn skulle gå fyra gånger långsammare, men sidans egen kod tog bara 1,1 till
  3,0 gånger så lång tid, och oftast under 2. Varför är inte känt. Grafikkortet var dessutom detsamma.
- **Litet rum:** figuren går bara ungefär 5 m på 12 sekunder. Med 40 saker finns 0,8 kvadratmeter golv att nå. Med 60 saker finns inget golv
  alls, och appen låter inte eleven gå in.

## Hur länge en bild tar

Tiden att rita en bild och vänta på kortet. 25 ms är 40 bilder/s.

| Rum | Dag, hel | Dag, sammansatt | Kväll, hel | Kväll, sammansatt |
| --- | --- | --- | --- | --- |
| 40 saker | 7,9 ms | 7,4 ms | 10,0 ms | 12,0 ms |
| 60 saker | 8,5 ms | 8,5 ms | 11,8 ms | 12,7 ms |
| **Litet rum, 40 saker** | 7,9 ms | 7,9 ms | **17,7 ms** | **18,1 ms** |
| Litet rum, 60 saker (möbleringen) | 8,7 ms | 7,2 ms | 9,2 ms | 9,5 ms |
| Låg, 40 saker | 3,3 ms | 3,3 ms | 3,0 ms | 3,0 ms |
| Hög, 40 saker | 7,8 ms | 5,3 ms | 10,2 ms | 8,1 ms |

Dagen är mätt i möbleringen, kvällen där figuren slutade gå. **Tyngst är litet rum på kvällen: ungefär 18 av 25 ms.**

## Före och efter åtgärderna

Före är koden i `a0da873f`, alltså efter #1012.

| Ritanrop, med skuggan | Före | Efter |
| --- | --- | --- |
| 40 saker | **141, missat** | 98 |
| Litet rum, 40 saker | **137, missat** | 95 |
| 60 saker | 194 | 134 |
| Litet rum, 60 saker | 188 | 128 |

Målet gäller 40 saker. Skuggan räknas om en gång per flytt, inte i varje bild.

**Bilder/s går inte att jämföra före och efter.** Före-mätningen räknade webbläsarens bildrutor, inte bilderna som rummet ritade. Med det måttet var
sämsta medel 59,8 och sämsta sekund 56. Rummet var alltså inte märkbart långsamt på den här datorn före heller. Fallet "40 saker" mättes två
gånger före, och omgångarna skiljer sig:

| Före, "40 saker", webbläsarens bildrutor | Medel | Sämsta sekund | Längsta bildruta | Ritanrop med skuggan |
| --- | --- | --- | --- | --- |
| Första körningen | 59,9 | 56 | 83 ms | 141 |
| Andra körningen | 59,9 | 59 | 33 ms | 141 |

**Åtgärden kostar lite på dagen.** Före och efter mätta växelvis tre gånger: ungefär 6,5 ms per bild blev 7,2 ms i möbleringen på dagen. På kvällen och
i gången var det ingen skillnad. Den mätningen är inte sparad.

## Vad en möbel får kosta (F och G)

Räknat ur koden, och kontrollerat mot mätningen: räkningen ger samma 74 och 98 ritanrop som webbläsaren när en sak dras.

| Sak | Ritanrop i varje bild | Extra i bilden där skuggan räknas om |
| --- | --- | --- |
| Recept på golvet, eller småsak | 1 | 1 |
| Recept på väggen, eller matta | 1 | 0 |
| Platt bild (utan recept) | 2 | 0 |
| Skuggfläckarna under alla platta bilder | 1 tillsammans | 0 |

| 40 saker, 5 djur, två rum, en sak dras | Varje bild | Med skuggan | Kvar till 120 |
| --- | --- | --- | --- |
| I dag: 28 recept, varav 24 med skugga, och 12 platta bilder | 74 | 98 | 22 |
| Alla 40 är recept som kastar skugga | 62 | 102 | 18 |

- **Att byta en platt bild mot ett recept kostar högst lika mycket.** Två ritanrop blir ett, plus ett för skuggan.
- **Ett recept ska vara en enda form med det delade materialet.** Det blir det av sig självt när möbeln bara beskrivs med `delar` i `src/rum3d/recept/`:
  `byggSak` slår ihop delar, kontur och det som lyser. Lika möbler delar form.
- **Lägg inte till ett eget material eller en egen form för en möbel.** Med ett ritanrop till på varje sak skulle 40 saker ge minst 142.
- **Högst tre lampor lyser på en gång.** Det sköter scenen (`MAX_TANDA_LAMPOR`). `lyser` i receptet räcker.
- **Trianglar har ingen gräns i något test.** Dagens recept har 400 till 7 392. Håll nya möbler inom det.

Tester som blir röda: `test/rum3d-matning.test.js` (mätrummet med 40 saker över 120 med skuggan, eller 60 över 150) och `test/rum3d-scen.test.js` (en sak
över tre ritanrop, eller 40 saker över 120).

**Mätrummet och testerna behöver inte ändras när saker får recept.** Tolv av de 40 är platta bilder i dag. Får en av dem ett recept står den kvar i rummet,
och en påhittad sak tar en annan möbels plats (`admin/qa-rum3d/matrum.mjs`). Appen visar den som ett paket, som varje sak den inte känner till, så det går
att mäta med den i webbläsaren också. I dag finns inga påhittade saker i rummet: det är exakt det som mättes i `f491dbd7`. När fler saker har fått recept
är rummet ett annat, och siffrorna här går inte att jämföra rakt av med en ny mätning.

Testet provar också en låtsad framtid där alla riktiga saker har recept. Räknat i node, inte mätt i webbläsaren, utan dörr och utan att en sak dras (det
lägger till högst 3). Det vanliga och det lilla rummet ger samma antal.

| Alla riktiga saker har recept, 5 djur | Varje bild | Med skuggan | Gräns |
| --- | --- | --- | --- |
| 40 saker, 12 av dem paket | 71 | 92 | 120 |
| 40 saker, inga paket | 59 | 92 | 120 |
| 60 saker, 12 av dem paket | 91 | 127 | 150 |
| 60 saker, inga paket | 79 | 127 | 150 |

Om alla 60 dessutom kastade skugga skulle det bli 139, eller 142 med dörr och en sak som dras.

**Tiden per bild har ingen gräns per möbel.** Från 40 till 60 saker ökade den på dagen med 0,6 till 1,1 ms, alltså högst ungefär 0,06 ms per sak. Kvällen i
det lilla rummet har ungefär 7 ms kvar till 25. Där är det troligen antalet bildpunkter med ljus som kostar mest: på Låg, med en sjättedel av
bildpunkterna och utan skuggor, tar kvällen 3 ms i det vanliga rummet. Undvik därför stora genomskinliga ytor, och kör `--fall=litet` när möblerna är klara.

## Nivå och upplösning

- Rummet hamnar av sig självt på **Mellan, 1366 × 768**. Det börjar på 946 × 532. I varje mätt rum på Mellan och Hög var
  det framme när de första 16 sekunderna var slut.
- Låg ligger på 568 × 319 och Hög på 1366 × 768.
- Nivån sänktes aldrig i de två omgångarna. Har webbläsaren tappat grafiken stannar skärpan på 946 × 532 i den fliken.

## Rumsbyten och reservrutan

20 av 20 rumsbyten i gå-läget gick, i båda omgångarna. Rutan "Datorn orkar inte visa rummet i 3D just nu" kom aldrig, inte heller när datorn
hängde sig 0,7 sekunder i varje byte.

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

Rummet ritar 2 bilder i sekunden. Sidan arbetade 12,1 % av tiden i den hela omgången och 10,4 % i den sammansatta. Den gamla koden gav 7,5 % och 12,4 %
i två körningar, så mätningen visar ingen säker skillnad. Den kod som körs i varje bildruta tar ungefär 0,1 ms. Resten är inte uppdelat.

## Minne

Rummet öppnas elva gånger. Emellan går eleven ut till huset. I varje öppning, i båda omgångarna, fanns 40 saker, 32 former, 20 bilder och en WebGL-yta.

| Öppning | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Hel, MB | 9,8 | 10,1 | 10,2 | 10,3 | 10,3 | 10,5 | 10,5 | 10,6 | 10,9 | 10,9 | 11,0 |
| Sammansatt, MB | 9,6 | 9,8 | 10,0 | 10,0 | 10,2 | 10,3 | 10,4 | 10,4 | 10,8 | 10,8 | 10,9 |

**Antalen står still, men minnet steg med 1,2 och 1,3 MB på tio öppningar.** Vad som växer är inte undersökt. Vi har sett 40 öppningar i rad hålla sig mellan
10,5 och 11,4 MB, men den mätningen är inte sparad.

## Datorns last

Enligt `top`, i procent av hela datorn. "Som mest under" är andra program medan fallet pågick. Över 15 % räknas fallet inte.

| Fall | Hel: före | som mest under | Sammansatt: före | som mest under | Före-mätningen: före |
| --- | --- | --- | --- | --- | --- |
| 40 saker | 0,9 % | 9,9 % | 2,0 % | 9,1 % | **39,8 %** |
| Vakten | 0,9 % | 2,0 % | 7,5 % | 2,4 % | 13,7 % |
| Stilla | 0,9 % | 0,7 % | 4,3 % | 2,9 % | 1,1 % |
| 60 saker | 0,8 % | 1,7 % | 1,5 % | 3,1 % | **15,7 %** |
| Litet rum, 40 saker | 1,8 % | 7,5 % | 0,9 % | 5,6 % | 1,6 % |
| Litet rum, 60 saker | 0,8 % | 1,9 % | 1,2 % | 3,4 % | 1,6 % (avbröts) |
| Låg | 0,7 % | 2,3 % | 1,3 % | 9,4 % | inte mätt |
| Hög | 0,8 % | 1,8 % | 0,8 % | 1,1 % | inte mätt |
| Långsammare processor | 0,8 % | 1,4 % | 5,8 % | 2,3 % | 3,1 % (en egen körning) |
| Minne | 1,1 % | 0,5 % | 13,1 % | 1,8 % | inte mätt |

**När datorn var upptagen med annat:** en tidig körning av "40 saker" gav medel minst 59,8 och sämsta sekund 58, med den gamla räkningen. En annan webbläsare
tog troligen åtta till nio kärnor då, men lasten skrevs aldrig ut. Den räknas inte som en godkänd mätning.

## Vad som ändrades i mätkommandot

Den första versionen hade fel som kunde ge "KLARAT" i onödan. Därför är inga av dess siffror slutsiffror.

| Fel | Nu |
| --- | --- |
| Webbläsarens bildrutor räknades, så ett rum som slutat rita fick 60 | Bara bilder som rummet ritar räknas |
| Rumsbytena hade pauser | Figuren vänder eller går hela tiden, så samma gränser gäller där |
| Nivån och duken kontrollerades inte | Fel nivå, byte av nivå eller fel storlek från "snurrar" och framåt är en brist |
| Figuren fastnade vid dörrar och väggar. En gång syntes bara 42 ritanrop av 104. Exakt varför är inte klarlagt | Den går en fast väg runt golvet, och måste se 70 % av rummets ritanrop |
| Hacket när eleven går in och när det blir kväll spelades inte in | Inspelningen börjar före klicket |
| Minnet lästes av i ett stängt rum, troligen av felet med gården | Fallet går via huset, och är underkänt om rummet inte är öppet |
| Ett fel i ett fall stoppade alla fall efter det | Felet är en brist, och nästa fall körs |
| En del av fallen kunde ge "KLARAT" | "KLARAT" och kod 0 kräver alla tio fall vid låg last |
| Testet räknade en platt bild som ett ritanrop, men three ritar den två gånger | Testet ger samma tal som webbläsaren: 72, 101 och 71 i möbleringen |

## Chromes eget stopp

På den här datorn står allt still i ungefär 1,9 sekunder, 122 sekunder efter att Chrome har startat. Det händer också på en tom sida utan vår kod.
Mätningen börjar efter det. Orsaken är okänd.

## Inte mätt

- Elevernas HP-datorer.
- Före-siffror för litet rum med 60 saker (kväll och tid per bild), Låg, Hög och minnet. Långsammare processor mättes före bara i en egen, tidigare körning.
- Felet med gården har ett eget ärende.
