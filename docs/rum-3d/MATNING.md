# Mätning av det färdiga 3D-rummet på inbyggd Intel-grafik (#1008)

**Alla tre målen är nådda på den här datorn, med en figur som har kläder på alla fem platser.** Det gäller också på besök och i gången längs möblerna.
Sämst med 40 saker: 51,4 bilder i sekunden i medel, 46 i sämsta sekund och 95 ritanrop. Medeltalet kommer från en enda körning. Före rättningen var det 53,7, och
orsaken till skillnaden är inte känd. Gången längs möblerna är mätt före rättningen (†).

**Stoppet när figuren med kläder går in är mycket kortare.** Det rättades i #1048. Med 40 saker är det 0,12 sekunder, mot 0,23 före rättningen. Med långsammare
processor är det 0,18 sekunder, mot 0,68. Se [Stoppet när figuren går in](#stoppet-när-figuren-går-in).

**Elevernas HP-datorer är inte provade.** Allt är mätt på en enda dator: en bärbar med i5-12450H (12 trådar), 16 GB minne, Linux och
Chrome 159 utan fönster. Den är troligen snabbare än en skoldator. Riktig telefon och surfplatta är inte heller mätta.

Mätt den 1 januari 2027, klockan 07:25 till 07:46, på `6b06e855`, med alla kläder inne och stoppet rättat. Mätkommandot är från #1045, och appens kod är densamma som i `6b06e855`.

**† Inte mätt om efter rättningen:** längs möblerna, vakten, stilla, minnet och litet rum med 60 saker. De talen är från klockan 05:24 till 06:16 samma dag, på `4ccc7826`.
Rättningen ändrar bara hur figuren och kläderna byggs (`src/figur3d/`), och fyra av de fem fallen mäter inte när figuren går in.
Undantaget är vakten, när rummet tappar grafiken en gång: då går eleven in igen medan det mäts. Det talet kan alltså ha ändrats.

Verktygets hela utskrift från båda gångerna: [matning-1045.txt](matning-1045.txt).

- **Rummet** har de riktiga möblerna och fem levande djur.
- **Figuren** är räven i 3D med ett plagg på var och en av de fem platserna: luciakrona, stjärnglasögon, medalj, ballong och tomtesäck.
- **Två fall är nya:** gång tätt längs en rad möbler, där armen med ballongen dras in, och besök hos en kamrat.

## Målen

Sämsta värdet med 40 saker, i alla 36 moment som räknas mot målen och i alla körningar i tabellerna. Förra mätningen gjordes på `909ab43f`. Figuren hade då inga kläder alls, så
skillnaden mellan talen är både ny kod och fem plagg.

| Mål | Förra mätningen, utan kläder | Nu, fem plagg | Nått | Sämst i |
| --- | --- | --- | --- | --- |
| Medel minst 40 bilder/s | 58,3 | **51,4** | Ja | 40 saker, blir kväll, går |
| Aldrig under 25, sämsta sekund | 53 | **46** | Ja | 40 saker, blir kväll, går |
| Högst 120 ritanrop, med skuggan | 95 | **95** | Ja | 40 saker, drar en sak |
| Längsta uppehåll (inget mål) | 133 ms | 167 ms | – | längs möblerna, 40 saker †, blir kväll, går |

- **60 är taket.** Webbläsaren visar högst 60 bilder i sekunden. Marginalen syns i hur lång tid en bild tar, längre ner.
- **Bara bilder som rummet ritade räknas**, inte webbläsarens bildrutor.

Samma tre mål, rum för rum. Första / andra körningen, och ett tal där fallet kördes en gång:

| Rum | Medel | Sämsta sekund | Ritanrop, med skuggan | Alla tre nådda |
| --- | --- | --- | --- | --- |
| 40 saker | 51,4 | 46 | 95 | Ja |
| besök, 40 saker | 58,2 / 58,3 | 50 / 51 | 78 / 77 | Ja |
| längs möblerna, 40 saker † | 54,2 / 54,7 | 46 / 46 | 66 / 66 | Ja |
| Hög, 40 saker | 58,9 / 58,8 | 53 / 53 | 94 / 94 | Ja |
| litet rum, 40 saker | 57,2 / 57,4 | 52 / 52 | 93 / 93 | Ja |
| Låg, 40 saker | 58,5 / 58,5 | 54 / 54 | 76 / 75 | Ja |
| 60 saker | 57,8 / 57,8 | 53 / 52 | 129 / 129 | räknas inte |
| litet rum, 60 saker † | 59,6 | 57 | 126 | räknas inte |
| Långsammare processor | 54,2 / 51,5 | 35 / 26 | 95 / 95 | räknas inte |

60 saker och den långsammare processorn räknas inte mot målen. Den långsammare processorns sämsta sekund, 35 och 26, är när figuren går in. Före rättningen var den 19 och 20.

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

**Så gick den här mätningen till:** varje körning tog några av fallen. Sju fall mättes om efter rättningen, i två varv. **40 saker kördes då en gång**, för att få plats i tiden.
Av de fem fallen med † kördes längs möblerna och stilla två gånger, och de andra en gång.
Inga körningar är bortvalda. Före rättningen mättes alla tolv fall, och också de talen finns i utskriften.
Den sämsta körningen i tabellerna räknas mot målen. Före rättningen var den sämsta sekunden 43, på Hög när figuren gick in. Också det klarade målet.

## Alla moment

Första / andra körningen. Ritanrop står utan och med den bild där skuggan räknas om.

| Fall | Moment | Medel | Sämsta sekund | Längsta uppehåll, ms | Över 40 ms | Ritanrop, med skuggan |
| --- | --- | --- | --- | --- | --- | --- |
| 40 saker | öppnar, snurrar | 60,0 | 60 | 17 | 0 | 73, 73 |
| 40 saker | snurrar | 60,0 | 60 | 17 | 0 | 73, 73 |
| 40 saker | drar en sak | 60,0 | 60 | 17 | 0 | 74, 95 |
| 40 saker | går in | 58,3 | 53 | 117 | 1 | 76, 76 |
| 40 saker | går, dag | 60,0 | 60 | 17 | 0 | 78, 78 |
| 40 saker | blir kväll, går | 51,4 | 46 | 150 | 1 | 78, 78 |
| 40 saker | går, kväll | 57,5 | 48 | 34 | 0 | 78, 78 |
| 40 saker | 20 rumsbyten | 59,7 | 53 | 133 | 1 | 76, 87 |
| besök, 40 saker | kommer in, går | 59,9 / 59,9 | 59 / 59 | 33 / 33 | 0 / 0 | 78, 78 / 76, 76 |
| besök, 40 saker | går, dag | 60,0 / 60,0 | 60 / 60 | 17 / 17 | 0 / 0 | 76, 76 / 77, 77 |
| besök, 40 saker | blir kväll, går | 59,8 / 59,8 | 59 / 59 | 33 / 33 | 0 / 0 | 65, 65 / 67, 67 |
| besök, 40 saker | går, kväll | 58,2 / 58,3 | 50 / 51 | 33 / 33 | 0 / 0 | 77, 77 / 76, 76 |
| längs möblerna, 40 saker † | går, dag | 60,0 / 60,0 | 60 / 60 | 17 / 17 | 0 / 0 | 66, 66 / 66, 66 |
| längs möblerna, 40 saker † | blir kväll, går | 56,0 / 54,7 | 46 / 46 | 167 / 167 | 1 / 1 | 66, 66 / 66, 66 |
| längs möblerna, 40 saker † | går, kväll | 54,2 / 55,2 | 50 / 49 | 34 / 33 | 0 / 0 | 66, 66 / 66, 66 |
| Hög, 40 saker | öppnar, snurrar | 59,9 / 60,0 | 59 / 60 | 33 / 17 | 0 / 0 | 72, 72 / 72, 72 |
| Hög, 40 saker | snurrar | 60,0 / 60,0 | 60 / 60 | 17 / 17 | 0 / 0 | 72, 72 / 72, 72 |
| Hög, 40 saker | drar en sak | 60,0 / 60,0 | 60 / 60 | 17 / 17 | 0 / 0 | 73, 94 / 73, 94 |
| Hög, 40 saker | går in | 60,0 / 59,7 | 60 / 59 | 17 / 33 | 0 / 0 | 75, 75 / 75, 75 |
| Hög, 40 saker | går, dag | 60,0 / 60,0 | 60 / 60 | 17 / 17 | 0 / 0 | 75, 75 / 75, 75 |
| Hög, 40 saker | blir kväll, går | 59,8 / 59,5 | 59 / 58 | 33 / 33 | 0 / 0 | 74, 74 / 74, 74 |
| Hög, 40 saker | går, kväll | 58,9 / 58,8 | 53 / 53 | 33 / 33 | 0 / 0 | 75, 75 / 75, 75 |
| litet rum, 40 saker | öppnar, snurrar | 59,9 / 59,9 | 59 / 59 | 33 / 33 | 0 / 0 | 72, 72 / 72, 72 |
| litet rum, 40 saker | snurrar | 60,0 / 60,0 | 60 / 60 | 17 / 17 | 0 / 0 | 72, 72 / 72, 72 |
| litet rum, 40 saker | drar en sak | 60,0 / 60,0 | 60 / 60 | 17 / 17 | 0 / 0 | 72, 93 / 72, 93 |
| litet rum, 40 saker | går in | 58,7 / 59,2 | 55 / 57 | 67 / 67 | 2 / 1 | 72, 72 / 72, 72 |
| litet rum, 40 saker | går, dag | 60,0 / 60,0 | 60 / 60 | 17 / 17 | 0 / 0 | 69, 69 / 69, 69 |
| litet rum, 40 saker | blir kväll, går | 58,2 / 57,7 | 54 / 53 | 33 / 50 | 0 / 1 | 69, 69 / 69, 69 |
| litet rum, 40 saker | går, kväll | 57,2 / 57,4 | 52 / 52 | 33 / 34 | 0 / 0 | 69, 69 / 69, 69 |
| Låg, 40 saker | öppnar, snurrar | 60,0 / 60,0 | 60 / 60 | 17 / 17 | 0 / 0 | 72, 72 / 72, 72 |
| Låg, 40 saker | snurrar | 60,0 / 60,0 | 60 / 60 | 17 / 17 | 0 / 0 | 72, 72 / 72, 72 |
| Låg, 40 saker | drar en sak | 60,0 / 60,0 | 60 / 60 | 17 / 17 | 0 / 0 | 73, 73 / 73, 73 |
| Låg, 40 saker | går in | 58,5 / 58,5 | 54 / 54 | 83 / 67 | 2 / 2 | 75, 75 / 75, 75 |
| Låg, 40 saker | går, dag | 60,0 / 60,0 | 60 / 60 | 17 / 17 | 0 / 0 | 75, 75 / 75, 75 |
| Låg, 40 saker | blir kväll, går | 58,8 / 58,5 | 55 / 54 | 100 / 117 | 1 / 1 | 75, 75 / 73, 73 |
| Låg, 40 saker | går, kväll | 60,0 / 60,0 | 60 / 60 | 17 / 17 | 0 / 0 | 76, 76 / 75, 75 |
| 60 saker | öppnar, snurrar | 59,9 / 60,0 | 59 / 60 | 33 / 17 | 0 / 0 | 92, 92 / 92, 92 |
| 60 saker | snurrar | 60,0 / 60,0 | 60 / 60 | 17 / 17 | 0 / 0 | 92, 92 / 92, 92 |
| 60 saker | drar en sak | 60,0 / 60,0 | 60 / 60 | 17 / 17 | 0 / 0 | 93, 129 / 93, 129 |
| 60 saker | går in | 60,0 / 60,0 | 60 / 60 | 17 / 17 | 0 / 0 | 95, 95 / 95, 95 |
| 60 saker | går, dag | 60,0 / 60,0 | 60 / 60 | 17 / 17 | 0 / 0 | 96, 96 / 96, 96 |
| 60 saker | blir kväll, går | 57,8 / 57,8 | 53 / 52 | 33 / 33 | 0 / 0 | 91, 91 / 91, 91 |
| 60 saker | går, kväll | 58,2 / 58,8 | 54 / 55 | 33 / 33 | 0 / 0 | 96, 96 / 96, 96 |
| litet rum, 60 saker † | öppnar, snurrar | 59,9 | 59 | 33 | 0 | 92, 92 |
| litet rum, 60 saker † | snurrar | 60,0 | 60 | 17 | 0 | 92, 92 |
| litet rum, 60 saker † | drar en sak | 60,0 | 60 | 17 | 0 | 90, 126 |
| litet rum, 60 saker † | blir kväll, snurrar | 59,6 | 57 | 67 | 1 | 92, 92 |
| Långsammare processor | öppnar, snurrar | 59,9 / 59,9 | 59 / 59 | 33 / 33 | 0 / 0 | 73, 73 / 73, 73 |
| Långsammare processor | snurrar | 60,0 / 60,0 | 60 / 60 | 17 / 17 | 0 / 0 | 73, 73 / 73, 73 |
| Långsammare processor | drar en sak | 60,0 / 59,8 | 60 / 59 | 17 / 33 | 0 / 0 | 74, 95 / 74, 95 |
| Långsammare processor | går in | 54,2 / 51,5 | 35 / 26 | 183 / 183 | 5 / 7 | 76, 76 / 76, 76 |
| Långsammare processor | går, dag | 60,0 / 60,0 | 60 / 60 | 17 / 17 | 0 / 0 | 77, 77 / 76, 76 |
| Långsammare processor | blir kväll, går | 59,0 / 57,0 | 56 / 48 | 83 / 217 | 1 / 1 | 74, 74 / 74, 74 |
| Långsammare processor | går, kväll | 60,0 / 60,0 | 60 / 60 | 17 / 17 | 0 / 0 | 76, 76 / 76, 76 |
| vakten † | drar i små ryck | 38,1 | 4 | 233 | 43 | 67, 88 |
| vakten † | snurrar i små ryck | 60,0 | 60 | 17 | 0 | 73, 73 |
| vakten † | går i små steg | 60,0 | 60 | 17 | 0 | 73, 73 |
| vakten † | hänger sig 1 s, tre gånger | 42,0 | 1 | 1000 | 2 | 73, 73 |
| vakten † | tappar grafiken en gång | 45,2 | 0 | 1133 | 3 | 73, 73 |
| vakten † | 20 rumsbyten, hänger sig 0,7 s i varje | 39,1 | 19 | 700 | 21 | 76, 87 |
| 40 saker † | stilla | 11,3 / 14,0 | 1 / 1 | 517 / 517 | 17 / 16 | 71, 71 / 71, 71 |

- **Vakten och Stilla räknas inte mot målen.** Där står rummet stilla, hänger sig eller tappar grafiken med flit.
- **"Långsammare processor" är inget bevis för en långsam dator.** Grafikkortet är detsamma, och sidans egen kod tar inte fyra gånger så lång tid.
- **Litet rum med 60 saker:** golvet är så fullt att appen inte låter eleven gå in.

## Hur länge en bild tar

Tiden att rita en bild och vänta på kortet. 25 ms är 40 bilder/s.

| Rum | Dag, förra | Dag, nu | Kväll, förra | Kväll, nu |
| --- | --- | --- | --- | --- |
| 40 saker | 7,7 | 7,8 | 11,6 | 13,5 |
| 60 saker | 6,4 | 9,2 / 9,1 | 16,4 | 17,1 / 17,2 |
| litet rum, 40 saker | 5,3 | 8,0 / 8,0 | 18,3 | 18,3 / 18,5 |
| litet rum, 60 saker † (möbleringen) | 9,1 | 9,0 | 10,1 | 9,9 |
| Låg, 40 saker | 4,7 | 4,8 / 4,3 | 5,1 | 6,5 / 6,2 |
| Hög, 40 saker | 7,7 | 8,0 / 8,0 | 19,1 | 20,5 / 19,8 |
| Långsammare processor | 6,9 | 7,3 / 7,3 | 16,0 | 16,9 / 16,4 |

**Kvällen är tyngst**, som förut. På Hög är 20 av 25 ms använda. Ett svagare grafikkort får därför problem på kvällen först. Då sänker rummet sig självt
till Låg, som bara tar 6 ms.

**40 saker på kvällen tar längre tid än förra gången**, 13,5 ms mot 11,6. Före rättningen var det 15,0 och 15,5. Det är inte utrett. En gissning är att talet
beror på var figuren står när det mäts, för de andra rummen ligger nära förra gången.

**Medeltalet när det blir kväll med 40 saker är lägre än före rättningen**, 51,4 mot 53,7 och 54,0. Det kördes en gång. Orsaken är inte känd, och vi vet inte om det är slump.

## Stoppet när figuren går in

**Rättat i #1048.** Förut byggdes figuren och kläderna i ett svep när eleven tryckte på **Gå in i rummet**, och bilden stod still så länge. Nu byggs de i steg,
och bilden ritas mellan stegen. Figuren syns först när allt är klart.

Längsta stoppet i en profil med processorn fyra gånger långsammare, tre varv växelvis:

| Figuren | Före, `4ccc7826` | Efter, `6b06e855` |
| --- | --- | --- |
| Fem plagg | 967, 867 och 783 ms | 233, 300 och 250 ms |
| Inga plagg | 267, 217 och 217 ms | 183, 150 och 150 ms |

Utskriften: [profil-1045.txt](profil-1045.txt). Ingen kontrollerade att datorn var tyst. Talen är en jämförelse och hör inte till de andra tabellerna.

- **Det som är kvar** är ungefär en tredjedel av stoppet med fem plagg. Ett steg bygger kroppen eller högst ett plagg, och ett enda steg kan fortfarande ta mer än en bildruta.
- **I mätningen** #1024, utan kläder, var det 83 ms, och 200 ms med långsammare processor. Talen före och efter står i tabellen här under.
- **Ett annat stopp är nu längst:** när det blir kväll, 150 ms med 40 saker och 217 ms med långsammare processor. Det fanns före rättningen också, med 150 och 200 ms.
- **Kläderna var skillnaden, inte ny kod.** En tidigare profil på `909ab43f` gav 183 ms utan plagg och 483 ms med luciakrona, ett prov var. Det gjordes med en äldre version av skriptet. Utskriften finns i samma fil.

Samma sak i mätningen, på en tyst dator:

| Längsta uppehåll när figuren går in, fem plagg | Före, `4ccc7826` | Efter, `6b06e855` |
| --- | --- | --- |
| 40 saker | 233 / 233 ms | 117 ms |
| Hög, 40 saker | 133 / 250 ms | 17 / 33 ms |
| Låg, 40 saker | 167 / 200 ms | 83 / 67 ms |
| litet rum, 40 saker | 133 / 150 ms | 67 / 67 ms |
| 60 saker | 250 / 233 ms | 17 / 17 ms |
| Långsammare processor | 683 / 683 ms | 183 / 183 ms |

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
| 40 saker | 0,5 % | 1,4 % |
| Besök | 1,8 % / 1,4 % | 1,1 % / 2,0 % |
| Längs möblerna † | 1,0 % / 1,1 % | 3,2 % / 2,4 % |
| Hög | 0,6 % / 0,6 % | 2,8 % / 0,6 % |
| Litet rum | 0,5 % / 3,1 % | 0,9 % / 0,5 % |
| Låg | 0,5 % / 1,2 % | 1,0 % / 0,5 % |
| 60 saker | 0,6 % / 0,5 % | 0,6 % / 0,6 % |
| Litet rum, 60 saker † | 3,4 % | 0,7 % |
| Långsammare processor | 0,6 % / 1,7 % | 0,8 % / 0,7 % |
| Vakten † | 2,4 % | 1,3 % |
| Stilla † | 1,0 % / 0,8 % | 3,3 % / 1,2 % |
| Minnet † | 1,6 % | 0,9 % |

## Äldre mätningar

- Före de sista kläderna: samma dokument i git, på `5f3a3c5a`.
- Före möblerna, djuren och figuren: [matning-1013.md](matning-1013.md). Där står också vad en möbel får kosta, och hur mätkommandot byggdes.
