# Mätning av det färdiga 3D-rummet på inbyggd Intel-grafik (#1008)

**Alla tre målen är nådda på den här datorn, med en figur som har kläder på alla fem platser.** Det gäller också på besök och i gången längs möblerna.
Sämst med 40 saker: 53,7 bilder i sekunden i medel, 43 i sämsta sekund och 95 ritanrop.

**En sak märks:** bilden står still en kort stund när figuren med kläder går in i rummet, 0,25 sekunder som längst här och 0,7 sekunder med
långsammare processor. Det är rättat i #1048, och talen här gäller före rättningen. Se [Stoppet när figuren går in](#stoppet-när-figuren-går-in).

**Elevernas HP-datorer är inte provade.** Allt är mätt på en enda dator: en bärbar med i5-12450H (12 trådar), 16 GB minne, Linux och
Chrome 159 utan fönster. Den är troligen snabbare än en skoldator. Riktig telefon och surfplatta är inte heller mätta.

Mätt den 1 januari 2027, klockan 05:24 till 06:16, på `4ccc7826`, med alla kläder inne. Mätkommandot är från #1045, och appens kod är densamma som i `4ccc7826`.
Verktygets hela utskrift: [matning-1045.txt](matning-1045.txt).

- **Rummet** har de riktiga möblerna och fem levande djur.
- **Figuren** är räven i 3D med ett plagg på var och en av de fem platserna: luciakrona, stjärnglasögon, medalj, ballong och tomtesäck.
- **Två fall är nya:** gång tätt längs en rad möbler, där armen med ballongen dras in, och besök hos en kamrat.

## Målen

Sämsta värdet med 40 saker, i alla 36 moment som räknas mot målen och i båda körningarna. Förra mätningen gjordes på `909ab43f`. Figuren hade då inga kläder alls, så
skillnaden mellan talen är både ny kod och fem plagg.

| Mål | Förra mätningen, utan kläder | Nu, fem plagg | Nått | Sämst i |
| --- | --- | --- | --- | --- |
| Medel minst 40 bilder/s | 58,3 | **53,7** | Ja | 40 saker, blir kväll, går |
| Aldrig under 25, sämsta sekund | 53 | **43** | Ja | Hög, 40 saker, går in |
| Högst 120 ritanrop, med skuggan | 95 | **95** | Ja | 40 saker, drar en sak |
| Längsta uppehåll (inget mål) | 133 ms | 250 ms | – | Hög, 40 saker, går in |

- **60 är taket.** Webbläsaren visar högst 60 bilder i sekunden. Marginalen syns i hur lång tid en bild tar, längre ner.
- **Bara bilder som rummet ritade räknas**, inte webbläsarens bildrutor.

Samma tre mål, rum för rum. Första / andra körningen:

| Rum | Medel | Sämsta sekund | Ritanrop, med skuggan | Alla tre nådda |
| --- | --- | --- | --- | --- |
| 40 saker | 53,7 / 54,0 | 47 / 46 | 95 / 95 | Ja |
| besök, 40 saker | 57,7 / 58,0 | 51 / 52 | 78 / 76 | Ja |
| längs möblerna, 40 saker | 54,2 / 54,7 | 46 / 46 | 66 / 66 | Ja |
| Hög, 40 saker | 58,2 / 55,7 | 53 / 43 | 94 / 94 | Ja |
| litet rum, 40 saker | 57,4 / 57,2 | 50 / 49 | 93 / 93 | Ja |
| Låg, 40 saker | 56,7 / 56,4 | 47 / 46 | 75 / 76 | Ja |
| 60 saker | 56,5 / 56,7 | 46 / 47 | 129 / 129 | räknas inte |
| litet rum, 60 saker | 59,6 | 57 | 126 | räknas inte |
| Långsammare processor | 49,8 / 50,1 | 19 / 20 | 95 / 95 | räknas inte |

60 saker och den långsammare processorn räknas inte mot målen. Den långsammare processorns sämsta sekund, 19 och 20, är stoppet när figuren går in.

## Gör om mätningen

```
node admin/qa-rum3d-matning.mjs
```

Det tar ungefär 25 minuter. Kör inget annat tungt under tiden. Enskilda fall: `--fall=litet,minne`. Alla tal i en fil: `--json=fil.json`.

| Kod | Betyder |
| --- | --- |
| 0 | Alla tolv fall är mätta vid låg last, och målen är nådda |
| 1 | Något är missat. Det står under BRISTER |
| 2 | Det var inte Intel-kortet som ritade |
| 3 | OFULLSTÄNDIG: något fall saknas, eller mättes när något annat tog mer än 15 % av datorn |

**Så gick den här mätningen till:** varje körning tog några av fallen. Nio fall kördes två gånger. **Vakten, minnet och det lilla rummet med 60 saker kördes en gång.**
Alla körningar är med, och inget är bortvalt. Där det står två tal är det första och andra körningen. Den sämsta räknas mot målen.

## Alla moment

Första / andra körningen. Ritanrop står utan och med den bild där skuggan räknas om.

| Fall | Moment | Medel | Sämsta sekund | Längsta uppehåll, ms | Över 40 ms | Ritanrop, med skuggan |
| --- | --- | --- | --- | --- | --- | --- |
| 40 saker | öppnar, snurrar | 60,0 / 59,9 | 60 / 59 | 17 / 33 | 0 / 0 | 73, 73 / 73, 73 |
| 40 saker | snurrar | 60,0 / 60,0 | 60 / 60 | 17 / 17 | 0 / 0 | 73, 73 / 73, 73 |
| 40 saker | drar en sak | 60,0 / 60,0 | 60 / 60 | 17 / 17 | 0 / 0 | 74, 95 / 74, 95 |
| 40 saker | går in | 56,8 / 56,5 | 47 / 46 | 233 / 233 | 1 / 1 | 74, 74 / 76, 76 |
| 40 saker | går, dag | 60,0 / 60,0 | 60 / 60 | 17 / 17 | 0 / 0 | 78, 78 / 77, 77 |
| 40 saker | blir kväll, går | 53,7 / 54,0 | 47 / 48 | 150 / 150 | 1 / 1 | 76, 76 / 76, 76 |
| 40 saker | går, kväll | 57,3 / 57,8 | 48 / 50 | 33 / 34 | 0 / 0 | 78, 78 / 78, 78 |
| 40 saker | 20 rumsbyten | 59,7 / 59,7 | 53 / 53 | 133 / 133 | 1 / 1 | 76, 87 / 74, 87 |
| besök, 40 saker | kommer in, går | 59,8 / 59,9 | 59 / 59 | 33 / 33 | 0 / 0 | 78, 78 / 76, 76 |
| besök, 40 saker | går, dag | 60,0 / 60,0 | 60 / 60 | 17 / 17 | 0 / 0 | 78, 78 / 76, 76 |
| besök, 40 saker | blir kväll, går | 57,7 / 58,0 | 51 / 52 | 150 / 150 | 1 / 1 | 60, 60 / 65, 65 |
| besök, 40 saker | går, kväll | 58,4 / 58,9 | 52 / 53 | 34 / 33 | 0 / 0 | 76, 76 / 76, 76 |
| längs möblerna, 40 saker | går, dag | 60,0 / 60,0 | 60 / 60 | 17 / 17 | 0 / 0 | 66, 66 / 66, 66 |
| längs möblerna, 40 saker | blir kväll, går | 56,0 / 54,7 | 46 / 46 | 167 / 167 | 1 / 1 | 66, 66 / 66, 66 |
| längs möblerna, 40 saker | går, kväll | 54,2 / 55,2 | 50 / 49 | 34 / 33 | 0 / 0 | 66, 66 / 66, 66 |
| Hög, 40 saker | öppnar, snurrar | 59,9 / 60,0 | 59 / 60 | 33 / 17 | 0 / 0 | 72, 72 / 72, 72 |
| Hög, 40 saker | snurrar | 60,0 / 60,0 | 60 / 60 | 17 / 17 | 0 / 0 | 72, 72 / 72, 72 |
| Hög, 40 saker | drar en sak | 60,0 / 60,0 | 60 / 60 | 17 / 17 | 0 / 0 | 73, 94 / 73, 94 |
| Hög, 40 saker | går in | 58,2 / 55,7 | 53 / 43 | 133 / 250 | 1 / 2 | 75, 75 / 75, 75 |
| Hög, 40 saker | går, dag | 60,0 / 60,0 | 60 / 60 | 17 / 17 | 0 / 0 | 75, 75 / 75, 75 |
| Hög, 40 saker | blir kväll, går | 59,8 / 56,5 | 59 / 47 | 33 / 150 | 0 / 1 | 72, 72 / 75, 75 |
| Hög, 40 saker | går, kväll | 58,8 / 59,2 | 53 / 55 | 33 / 33 | 0 / 0 | 76, 76 / 76, 76 |
| litet rum, 40 saker | öppnar, snurrar | 59,9 / 60,0 | 59 / 60 | 33 / 17 | 0 / 0 | 72, 72 / 72, 72 |
| litet rum, 40 saker | snurrar | 60,0 / 60,0 | 60 / 60 | 17 / 17 | 0 / 0 | 72, 72 / 72, 72 |
| litet rum, 40 saker | drar en sak | 60,0 / 60,0 | 60 / 60 | 17 / 17 | 0 / 0 | 72, 93 / 72, 93 |
| litet rum, 40 saker | går in | 57,4 / 57,2 | 50 / 49 | 133 / 150 | 2 / 2 | 72, 72 / 72, 72 |
| litet rum, 40 saker | går, dag | 60,0 / 60,0 | 60 / 60 | 17 / 17 | 0 / 0 | 69, 69 / 69, 69 |
| litet rum, 40 saker | blir kväll, går | 58,0 / 58,2 | 53 / 54 | 33 / 33 | 0 / 0 | 69, 69 / 69, 69 |
| litet rum, 40 saker | går, kväll | 57,6 / 57,6 | 54 / 54 | 34 / 33 | 0 / 0 | 69, 69 / 69, 69 |
| Låg, 40 saker | öppnar, snurrar | 60,0 / 60,0 | 60 / 60 | 17 / 17 | 0 / 0 | 72, 72 / 72, 72 |
| Låg, 40 saker | snurrar | 60,0 / 60,0 | 60 / 60 | 17 / 17 | 0 / 0 | 72, 72 / 72, 72 |
| Låg, 40 saker | drar en sak | 60,0 / 60,0 | 60 / 60 | 17 / 17 | 0 / 0 | 73, 73 / 73, 73 |
| Låg, 40 saker | går in | 56,7 / 56,4 | 47 / 46 | 167 / 200 | 2 / 2 | 73, 73 / 75, 75 |
| Låg, 40 saker | går, dag | 60,0 / 60,0 | 60 / 60 | 17 / 17 | 0 / 0 | 75, 75 / 75, 75 |
| Låg, 40 saker | blir kväll, går | 58,7 / 58,7 | 55 / 55 | 100 / 100 | 1 / 1 | 73, 73 / 73, 73 |
| Låg, 40 saker | går, kväll | 60,0 / 60,0 | 60 / 60 | 17 / 17 | 0 / 0 | 75, 75 / 76, 76 |
| 60 saker | öppnar, snurrar | 60,0 / 59,9 | 60 / 59 | 17 / 33 | 0 / 0 | 92, 92 / 92, 92 |
| 60 saker | snurrar | 60,0 / 60,0 | 60 / 60 | 17 / 17 | 0 / 0 | 92, 92 / 92, 92 |
| 60 saker | drar en sak | 60,0 / 60,0 | 60 / 60 | 17 / 17 | 0 / 0 | 93, 129 / 93, 129 |
| 60 saker | går in | 56,5 / 56,7 | 46 / 47 | 250 / 233 | 1 / 1 | 95, 95 / 95, 95 |
| 60 saker | går, dag | 60,0 / 60,0 | 60 / 60 | 17 / 17 | 0 / 0 | 96, 96 / 96, 96 |
| 60 saker | blir kväll, går | 58,0 / 57,0 | 52 / 52 | 150 / 150 | 1 / 1 | 91, 91 / 89, 89 |
| 60 saker | går, kväll | 59,3 / 58,6 | 54 / 55 | 33 / 33 | 0 / 0 | 96, 96 / 96, 96 |
| litet rum, 60 saker | öppnar, snurrar | 59,9 | 59 | 33 | 0 | 92, 92 |
| litet rum, 60 saker | snurrar | 60,0 | 60 | 17 | 0 | 92, 92 |
| litet rum, 60 saker | drar en sak | 60,0 | 60 | 17 | 0 | 90, 126 |
| litet rum, 60 saker | blir kväll, snurrar | 59,6 | 57 | 67 | 1 | 92, 92 |
| Långsammare processor | öppnar, snurrar | 60,0 / 60,0 | 60 / 60 | 17 / 17 | 0 / 0 | 73, 73 / 73, 73 |
| Långsammare processor | snurrar | 60,0 / 60,0 | 60 / 60 | 17 / 17 | 0 / 0 | 73, 73 / 73, 73 |
| Långsammare processor | drar en sak | 59,8 / 59,8 | 59 / 59 | 33 / 33 | 0 / 0 | 74, 95 / 74, 95 |
| Långsammare processor | går in | 49,8 / 50,1 | 19 / 20 | 683 / 683 | 2 / 2 | 74, 74 / 76, 76 |
| Långsammare processor | går, dag | 60,0 / 60,0 | 60 / 60 | 17 / 17 | 0 / 0 | 78, 78 / 76, 76 |
| Långsammare processor | blir kväll, går | 57,3 / 57,3 | 49 / 49 | 200 / 200 | 1 / 1 | 74, 74 / 74, 74 |
| Långsammare processor | går, kväll | 60,0 / 60,0 | 60 / 60 | 17 / 17 | 0 / 0 | 76, 76 / 76, 76 |
| vakten | drar i små ryck | 38,1 | 4 | 233 | 43 | 67, 88 |
| vakten | snurrar i små ryck | 60,0 | 60 | 17 | 0 | 73, 73 |
| vakten | går i små steg | 60,0 | 60 | 17 | 0 | 73, 73 |
| vakten | hänger sig 1 s, tre gånger | 42,0 | 1 | 1000 | 2 | 73, 73 |
| vakten | tappar grafiken en gång | 45,2 | 0 | 1133 | 3 | 73, 73 |
| vakten | 20 rumsbyten, hänger sig 0,7 s i varje | 39,1 | 19 | 700 | 21 | 76, 87 |
| 40 saker | stilla | 11,3 / 14,0 | 1 / 1 | 517 / 517 | 17 / 16 | 71, 71 / 71, 71 |

- **Vakten och Stilla räknas inte mot målen.** Där står rummet stilla, hänger sig eller tappar grafiken med flit.
- **"Långsammare processor" är inget bevis för en långsam dator.** Grafikkortet är detsamma, och sidans egen kod tar inte fyra gånger så lång tid.
- **Litet rum med 60 saker:** golvet är så fullt att appen inte låter eleven gå in.

## Hur länge en bild tar

Tiden att rita en bild och vänta på kortet. 25 ms är 40 bilder/s.

| Rum | Dag, förra | Dag, nu | Kväll, förra | Kväll, nu |
| --- | --- | --- | --- | --- |
| 40 saker | 7,7 | 7,9 / 6,3 | 11,6 | 15,0 / 15,5 |
| 60 saker | 6,4 | 8,5 / 9,2 | 16,4 | 17,5 / 16,4 |
| litet rum, 40 saker | 5,3 | 8,1 / 8,0 | 18,3 | 19,1 / 18,3 |
| litet rum, 60 saker (möbleringen) | 9,1 | 9,0 | 10,1 | 9,9 |
| Låg, 40 saker | 4,7 | 4,8 / 4,1 | 5,1 | 6,3 / 5,9 |
| Hög, 40 saker | 7,7 | 7,2 / 8,0 | 19,1 | 20,0 / 20,2 |
| Långsammare processor | 6,9 | 6,8 / 7,3 | 16,0 | 16,8 / 16,7 |

**Kvällen är tyngst**, som förut. På Hög är 20 av 25 ms använda. Ett svagare grafikkort får därför problem på kvällen först. Då sänker rummet sig självt
till Låg, som bara tar 6 ms.

**40 saker på kvällen tar längre tid än förra gången**, 15 ms mot 11,6. Det är inte utrett. En gissning är att talet beror på var figuren står när det mäts, för de
andra rummen ligger nära förra gången.

## Stoppet när figuren går in

**Rättat i #1048.** Förut byggdes figuren och kläderna i ett svep när eleven tryckte på **Gå in i rummet**, och bilden stod still så länge. Nu byggs de i steg,
och bilden ritas mellan stegen. Figuren syns först när allt är klart.

Längsta stoppet i en profil med processorn fyra gånger långsammare, tre varv växelvis:

| Figuren | Före, `4ccc7826` | Efter, `6b06e855` |
| --- | --- | --- |
| Fem plagg | 967, 867 och 783 ms | 233, 300 och 250 ms |
| Inga plagg | 267, 217 och 217 ms | 183, 150 och 150 ms |

Ingen kontrollerade att datorn var tyst. Talen är en jämförelse och hör inte till de andra tabellerna.

- **Det som är kvar** är ungefär en tredjedel av stoppet med fem plagg. Ett steg bygger kroppen eller högst ett plagg, och ett enda steg kan fortfarande ta mer än en bildruta.
- **I mätningen**, före rättningen, var det längsta uppehållet 250 ms, och 683 ms med långsammare processor. I förra mätningen, utan kläder, var det 83 och 200 ms.
- **Kläderna var skillnaden, inte ny kod.** En tidigare profil på `909ab43f` gav 183 ms utan plagg och 483 ms med luciakrona.

Gör om profilen: `node admin/qa-rum3d/profil.mjs`.

## Minne

Rummet öppnades elva gånger, i en körning. Varje gång fanns 40 saker, 37 former, 20 bilder och en WebGL-yta. Minnet gick från 12,6 till 14,0 MB, precis som
förra gången. Antalen står still. Vad som växer är inte undersökt.

## När inget rör sig

**Rummet ritar 2 bilder i sekunden när inget rör sig, och 60 medan djuren går.** Djuren går 10–16 sekunder i taget och vilar sedan 9–15, slumpat.
Så har det varit sedan #1018. Skillnaden är sedd i appen: samma rum utan djur låg på 2 hela tiden, och `909ab43f` gör likadant som i dag.

Mätfallet Stilla gav 11,3 och 14,0 i medel, mot 2,0 förra gången. Det betyder inte att rummet har blivit sämre. Fallet är 10 sekunder långt, och talet beror på
om djuren hinner börja gå under tiden. Nästa gång kan fallet göras utan djur.

## Datorns last

Det andra program tog som mest. Över 15 % räknas fallet inte. Inget fall kom i närheten.

| Fall | Före start | Som mest under tiden |
| --- | --- | --- |
| 40 saker | 3,8 % / 4,9 % | 3,9 % / 4,0 % |
| Besök | 1,2 % / 1,3 % | 3,4 % / 1,9 % |
| Längs möblerna | 1,0 % / 1,1 % | 3,2 % / 2,4 % |
| Hög | 0,8 % / 1,5 % | 1,5 % / 3,2 % |
| Litet rum | 0,9 % / 4,0 % | 0,8 % / 1,0 % |
| Låg | 0,9 % / 1,1 % | 3,7 % / 0,7 % |
| 60 saker | 0,9 % / 1,9 % | 4,1 % / 1,3 % |
| Litet rum, 60 saker | 3,4 % | 0,7 % |
| Långsammare processor | 1,2 % / 0,8 % | 2,5 % / 2,9 % |
| Vakten | 2,4 % | 1,3 % |
| Stilla | 1,0 % / 0,8 % | 3,3 % / 1,2 % |
| Minnet | 1,6 % | 0,9 % |

## Äldre mätningar

- Före de sista kläderna: samma dokument i git, på `5f3a3c5a`.
- Före möblerna, djuren och figuren: [matning-1013.md](matning-1013.md). Där står också vad en möbel får kosta, och hur mätkommandot byggdes.
