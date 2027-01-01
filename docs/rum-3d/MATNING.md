# Mätning av det färdiga 3D-rummet på inbyggd Intel-grafik (#1008)

@@SVAR@@

**Elevernas HP-datorer är inte provade.** Allt är mätt på en enda dator: en bärbar med i5-12450H (12 trådar), 16 GB minne, Linux och
Chrome 159 utan fönster. Den är troligen snabbare än en skoldator. Riktig telefon och surfplatta är inte heller mätta.

Mätt @@DATUM@@ på `4ccc7826`, med alla kläder inne. Mätkommandot är från #1045, och appens kod är densamma som i `4ccc7826`.
Verktygets hela utskrift: [matning-1045.txt](matning-1045.txt).

- **Rummet** har de riktiga möblerna och fem levande djur.
- **Figuren** är räven i 3D med ett plagg på var och en av de fem platserna: luciakrona, stjärnglasögon, medalj, ballong och tomtesäck.
- **Två fall är nya:** gång tätt längs en rad möbler, där armen med ballongen dras in, och besök hos en kamrat.

## Målen

Sämsta värdet med 40 saker, i alla moment som räknas mot målen. "Före" är mätt på `909ab43f`, innan kläderna i ansiktet, handen och på ryggen fanns i 3D.

@@MAL@@

- **60 är taket.** Webbläsaren visar högst 60 bilder i sekunden. Marginalen syns i hur lång tid en bild tar, längre ner.
- **Bara bilder som rummet ritade räknas**, inte webbläsarens bildrutor.

Samma tre mål, rum för rum:

@@FALLMAL@@

60 saker och den långsammare processorn räknas inte mot målen.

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

**Så gick den här mätningen till:** @@SAGICKDET@@

## Alla moment

Ritanrop står utan och med den bild där skuggan räknas om.

@@MOMENT@@

- **Vakten och Stilla räknas inte mot målen.** Där står rummet stilla, hänger sig eller tappar grafiken med flit.
- **"Långsammare processor" är inget bevis för en långsam dator.** Grafikkortet är detsamma, och sidans egen kod tar inte fyra gånger så lång tid.
- **Litet rum med 60 saker:** golvet är så fullt att appen inte låter eleven gå in.

## Hur länge en bild tar

Tiden att rita en bild och vänta på kortet. 25 ms är 40 bilder/s.

@@MS@@

## Minne

@@MINNE@@

## När inget rör sig

@@STILLA@@

## Datorns last

@@LAST@@

## Äldre mätningar

- Före de sista kläderna: samma dokument i git, på `5f3a3c5a`.
- Före möblerna, djuren och figuren: [matning-1013.md](matning-1013.md). Där står också vad en möbel får kosta, och hur mätkommandot byggdes.
