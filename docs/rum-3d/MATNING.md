# Mätning av det färdiga 3D-rummet på inbyggd Intel-grafik (#1008)

**Målen är nådda på den här datorn.** Sämst med 40 saker: 58,3 bilder i sekunden i medel, 53 i sämsta sekund och 95 ritanrop.
Rummet har de riktiga möblerna, fem levande djur och elevens figur i 3D.

**Elevernas HP-datorer är inte provade.** Allt är mätt på en enda dator: en bärbar med i5-12450H (12 trådar), 16 GB minne, Linux och
Chrome 159 utan fönster. Den är troligen snabbare än en skoldator. Riktig telefon och surfplatta är inte heller mätta.

Mätt den 31 december 2026 på `909ab43f`. Den äldre mätningen, före möblerna, djuren och figuren, står i [matning-1013.md](matning-1013.md).
Där står också vad en möbel får kosta, och hur mätkommandot byggdes.

## Målen

Sämsta värdet med 40 saker, av 29 moment: normalt rum, litet rum, Låg och Hög.

| Mål | Resultat | Var |
| --- | --- | --- |
| Medel minst 40 bilder/s | **58,3** | när det blir kväll medan eleven går |
| Aldrig under 25, sämsta sekund | **53** | när det blir kväll, och vid rumsbyten |
| Högst 120 ritanrop, med skuggan | **95** | när en sak dras, och vid rumsbyten |
| Längsta uppehåll (inget mål) | 133 ms | när det blir kväll, och vid rumsbyten |

- **60 är taket.** Webbläsaren visar högst 60 bilder i sekunden. Marginalen syns i hur lång tid en bild tar, längre ner.
- **Bara bilder som rummet ritade räknas**, inte webbläsarens bildrutor.
- **60 saker** är mer än målet gäller. Där är medel minst 58,8, sämsta sekund 56 och ritanropen högst 129.

## Gör om mätningen

```
node admin/qa-rum3d-matning.mjs
```

Det tar 15 till 20 minuter. Kör inget annat tungt under tiden. Enskilda fall: `--fall=litet,minne`.

| Kod | Betyder |
| --- | --- |
| 0 | Alla tio fall är mätta vid låg last, och målen är nådda |
| 1 | Något är missat. Det står under BRISTER |
| 2 | Det var inte Intel-kortet som ritade |
| 3 | OFULLSTÄNDIG: något fall saknas, eller mättes när något annat tog mer än 15 % av datorn |

**Så gick den här mätningen till:** den hela omgången gav kod 3. Nio av tio fall var klara vid låg last. I det tionde, långsammare processor, tog
något annat 22,8 % av datorn. Det fallet mättes om för sig direkt efteråt, på samma kod, och är det som står i tabellen. En omgång
före det räknas inte: mätkommandot letade efter den platta figuren och kunde inte styra den i 3D. Det är rättat i `909ab43f`.

## Alla moment

Ritanrop står utan och med den bild där skuggan räknas om.

| Fall | Moment | Medel | Sämsta sekund | Längsta uppehåll | Över 40 ms | Ritanrop, med skuggan |
| --- | --- | --- | --- | --- | --- | --- |
| 40 saker | öppnar, snurrar | 59,9 | 59 | 33 ms | 0 | 73, 73 |
| 40 saker | snurrar | 60,0 | 60 | 17 ms | 0 | 73, 73 |
| 40 saker | drar en sak | 60,0 | 60 | 17 ms | 0 | 74, 95 |
| 40 saker | går in | 58,4 | 54 | 67 ms | 2 | 72, 72 |
| 40 saker | går, dag | 60,0 | 60 | 17 ms | 0 | 75, 75 |
| 40 saker | blir kväll, går | 58,3 | 53 | 133 ms | 1 | 76, 76 |
| 40 saker | går, kväll | 60,0 | 60 | 17 ms | 0 | 76, 76 |
| 40 saker | 20 rumsbyten | 59,6 | 53 | 133 ms | 1 | 74, 95 |
| vakten | drar i små ryck | 41,2 | 4 | 233 ms | 38 | 67, 88 |
| vakten | snurrar i små ryck | 60,0 | 60 | 17 ms | 0 | 73, 73 |
| vakten | går i små steg | 60,0 | 60 | 17 ms | 0 | 71, 71 |
| vakten | hänger sig 1 s, tre gånger | 42,0 | 1 | 1000 ms | 2 | 73, 73 |
| vakten | tappar grafiken en gång | 45,0 | 0 | 1150 ms | 2 | 71, 92 |
| vakten | 20 rumsbyten, hänger sig 0,7 s i varje | 39,1 | 19 | 700 ms | 21 | 74, 95 |
| 40 saker | stilla | 2,0 | 1 | 517 ms | 21 | 71, 71 |
| 60 saker | öppnar, snurrar | 60,0 | 60 | 17 ms | 0 | 92, 92 |
| 60 saker | snurrar | 60,0 | 60 | 17 ms | 0 | 92, 92 |
| 60 saker | drar en sak | 60,0 | 60 | 17 ms | 0 | 93, 129 |
| 60 saker | går in | 59,7 | 59 | 33 ms | 0 | 93, 93 |
| 60 saker | går, dag | 60,0 | 60 | 17 ms | 0 | 94, 94 |
| 60 saker | blir kväll, går | 58,8 | 56 | 33 ms | 0 | 88, 88 |
| 60 saker | går, kväll | 59,4 | 57 | 33 ms | 0 | 94, 94 |
| litet rum, 40 saker | öppnar, snurrar | 60,0 | 60 | 17 ms | 0 | 72, 72 |
| litet rum, 40 saker | snurrar | 60,0 | 60 | 17 ms | 0 | 72, 72 |
| litet rum, 40 saker | drar en sak | 60,0 | 60 | 17 ms | 0 | 72, 93 |
| litet rum, 40 saker | går in | 58,7 | 55 | 83 ms | 1 | 70, 70 |
| litet rum, 40 saker | går, dag | 60,0 | 60 | 17 ms | 0 | 67, 67 |
| litet rum, 40 saker | blir kväll, går | 59,0 | 57 | 33 ms | 0 | 67, 67 |
| litet rum, 40 saker | går, kväll | 58,7 | 55 | 33 ms | 0 | 67, 67 |
| litet rum, 60 saker | öppnar, snurrar | 59,9 | 59 | 33 ms | 0 | 92, 92 |
| litet rum, 60 saker | snurrar | 60,0 | 60 | 17 ms | 0 | 92, 92 |
| litet rum, 60 saker | drar en sak | 60,0 | 60 | 17 ms | 0 | 90, 126 |
| litet rum, 60 saker | blir kväll, snurrar | 59,6 | 57 | 67 ms | 1 | 92, 92 |
| Låg, 40 saker | öppnar, snurrar | 60,0 | 60 | 17 ms | 0 | 72, 72 |
| Låg, 40 saker | snurrar | 60,0 | 60 | 17 ms | 0 | 72, 72 |
| Låg, 40 saker | drar en sak | 60,0 | 60 | 17 ms | 0 | 73, 73 |
| Låg, 40 saker | går in | 58,4 | 54 | 83 ms | 2 | 73, 73 |
| Låg, 40 saker | går, dag | 60,0 | 60 | 17 ms | 0 | 73, 73 |
| Låg, 40 saker | blir kväll, går | 59,0 | 56 | 83 ms | 1 | 72, 72 |
| Låg, 40 saker | går, kväll | 60,0 | 60 | 17 ms | 0 | 74, 74 |
| Hög, 40 saker | öppnar, snurrar | 60,0 | 60 | 17 ms | 0 | 72, 72 |
| Hög, 40 saker | snurrar | 60,0 | 60 | 17 ms | 0 | 72, 72 |
| Hög, 40 saker | drar en sak | 60,0 | 60 | 17 ms | 0 | 73, 94 |
| Hög, 40 saker | går in | 59,7 | 59 | 33 ms | 0 | 73, 73 |
| Hög, 40 saker | går, dag | 60,0 | 60 | 17 ms | 0 | 73, 73 |
| Hög, 40 saker | blir kväll, går | 59,8 | 59 | 33 ms | 0 | 72, 72 |
| Hög, 40 saker | går, kväll | 59,3 | 56 | 34 ms | 0 | 74, 74 |
| Långsammare processor | öppnar, snurrar | 59,9 | 59 | 33 ms | 0 | 73, 73 |
| Långsammare processor | snurrar | 60,0 | 60 | 17 ms | 0 | 73, 73 |
| Långsammare processor | drar en sak | 59,8 | 59 | 33 ms | 0 | 74, 95 |
| Långsammare processor | går in | 56,2 | 45 | 200 ms | 2 | 72, 72 |
| Långsammare processor | går, dag | 60,0 | 60 | 17 ms | 0 | 76, 76 |
| Långsammare processor | blir kväll, går | 57,7 | 51 | 167 ms | 1 | 72, 72 |
| Långsammare processor | går, kväll | 60,0 | 60 | 17 ms | 0 | 74, 74 |

- **Vakten och Stilla räknas inte mot målen.** Där står rummet stilla, hänger sig eller tappar grafiken med flit.
- **Rumsbytena hackar mindre än förut.** På 20 byten blev det ett uppehåll över 40 ms. I den äldre mätningen var det 16.
- **"Långsammare processor" är inget bevis för en långsam dator.** Grafikkortet är detsamma, och sidans egen kod tar inte fyra gånger så lång tid.
- **Litet rum med 60 saker:** golvet är så fullt att appen inte låter eleven gå in.

## Hur länge en bild tar

Tiden att rita en bild och vänta på kortet. 25 ms är 40 bilder/s.

| Rum | Dag | Kväll |
| --- | --- | --- |
| 40 saker | 7,7 ms | 11,6 ms |
| 60 saker | 6,4 ms | 16,4 ms |
| Litet rum, 40 saker | 5,3 ms | 18,3 ms |
| Litet rum, 60 saker (möbleringen) | 9,1 ms | 10,1 ms |
| Låg, 40 saker | 4,7 ms | 5,1 ms |
| Hög, 40 saker | 7,7 ms | **19,1 ms** |
| Långsammare processor | 6,9 ms | 16,0 ms |

**Kvällen är tyngst.** Där är 19 av 25 ms använda på Hög. Ett svagare grafikkort får därför problem på kvällen först. Då sänker rummet
sig självt till Låg, som bara tar 5 ms.

## Minne

Rummet öppnades elva gånger. Varje gång fanns 40 saker, 37 former, 20 bilder och en WebGL-yta. Minnet gick från 12,6 till 14,0 MB. Antalen står
still, men minnet steg med 1,4 MB på tio öppningar. Vad som växer är inte undersökt.

## När inget rör sig

Rummet ritar 2 bilder i sekunden, och sidan arbetar 11,3 % av tiden.

## Datorns last

Andra program tog som mest 15,0 % av datorn i fallet "40 saker", 11,6 % i omkörningen av långsammare processor, och under 10 % i de andra.
