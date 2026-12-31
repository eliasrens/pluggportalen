# Figurerna i 3D

Elevens figur med kläder i 3D: `src/figur3d/` (#1032, epic #1031). 24 figurer finns: provets tre och de 21 på standardkroppen (#1033). Modulen är inte inkopplad i appen än. Provet som ledde hit finns i [FIGURER-3D-PROV.md](FIGURER-3D-PROV.md).

Titta själv: `preview/preview-figurer-3d.html`.

## Gränssnittet

Två filer används utifrån. Ladda båda med `import()`, aldrig i appens startväg (#271).

| Fil | Vad den ger | three |
|---|---|---|
| `src/figur3d/register.js` | `saknasI3d(avatarId, avatarItems)` | nej |
| `src/figur3d/figur3d.js` | `skapaFigur(T, val)`, `RORELSER`, `GANGFART` | tas emot som argument |

### Finns allt i 3D?

```js
const saknas = saknasI3d(avatarId, avatarItems); // ["owl", "halsduk"], eller [] när allt finns
```

Svaret kommer direkt. Varken three eller något recept laddas. **Är listan inte tom visar anroparen hela figuren som platt bild** (`avatarMarkup`), med alla kläder. Ett plagg får aldrig tyst försvinna. Ett id som ingen katalog känner till räknas också som saknat.

### Skapa, stega, ta bort

```js
const T = await laddaThree(); // src/tre/tre-ladda.js
const figur = skapaFigur(T, { avatarId, avatarItems, lugnt });
scen.add(figur.grupp); // tom tills receptet är laddat
const { visas, saknas } = await figur.klar;
// i ritslingan:
if (figur.stega(dt)) rita();
// när figuren ska bort, också mitt i laddningen:
figur.slapp();
```

**`skapaFigur(T, val)`** svarar direkt. `val`:

| Namn | Standard | |
|---|---|---|
| `avatarId` | `"fox"` när det är tomt | samma id som i dag |
| `avatarItems` | `[]` | samma lista som `avatarMarkup` tar emot |
| `rorelse` | `"sta"` | rörelsen från början |
| `lugnt` | `false` | prefers-reduced-motion, se nedan |
| `andas` | `true` | `false` = helt stilla när figuren står, sitter eller sover, men den går och hoppar som vanligt. Går att ändra med `satAndas` |
| `enkel` | `false` | den enklare formen, för figurer på håll |

**Figuren:**

| | |
|---|---|
| `grupp` | en `THREE.Group`. Anroparen flyttar och vrider den fritt |
| `klar` | löfte `{ visas, saknas }` för det senaste klädvalet |
| `kla(avatarItems)` | byter alla kläder. Samma löfte. De gamla syns tills de nya är klara |
| `satRorelse(namn, { hojd, tid, tempo })` | se Rörelserna |
| `rorelse` | rörelsen just nu |
| `satAndas(pa)` | andningen av och på medan figuren lever |
| `stega(dt)` | sekunder sedan förra bilden. Svarar `true` när bilden behöver ritas om |
| `huvud()` | `{ x, y, z }` för huvudets mitt i gruppens meter, i den ställning rörelsen leder till. `null` tills figuren är laddad |
| `visaSkugga(pa)` | gömmer och visar den mjuka fläcken under fötterna |
| `satEgenljus(farg)` | färgen på det figuren lyser själv, se Ljuset |
| `satEnkel(pa)` | byter mellan den hela och den enklare formen |
| `trianglar()` | antal trianglar just nu |
| `slapp()` | tar bort figuren ur scenen och släpper allt. Får anropas flera gånger och mitt i laddningen |

`visas: false` betyder att något inte finns eller inte gick att ladda (`saknas` säger vad), eller att figuren är borttagen (`saknas` är tom). Saknas något göms hela 3D-figuren, så att den aldrig syns utan sitt plagg. Löftet avvisas inte. Efter ett klädbyte som gått bra behöver bilden ritas om en gång.

Byter eleven figur skapas en ny med `skapaFigur`.

### Mått och håll

- 1 enhet = 1 meter. Fötterna står på y = 0, mitt i gruppen.
- Skalan är dagens: bilden på 120 mått är 1,5 meter (`HOJD` i `src/tre/figur.js`). Bilden har luft över öronen och under fötterna, så räven är 1,41 meter från golv till öronspets och pingvinen 1,27.
- **Framåt är +z.** Med spelens riktning, där 0 är längs +x och π/2 längs +z: `figur.grupp.rotation.y = Math.PI / 2 - riktning`.
- Står figuren på en matta sätter anroparen `grupp.position.y` till mattans höjd. Annars ligger skuggan under mattan.

### Rörelserna

`sta`, `ga`, `hoppa`, `sitta`, `sova`, `vinka`. Figuren glider över i den nya på 0,3 sekunder. Samma rörelse med samma värden igen ändrar inget, så det går att anropa varje bild.

- **`satRorelse("ga", { tempo })`**: hur fort benen går, 1 när inget anges. Går att ändra varje bild: steget fortsätter där det är. Tempo 1 passar när figuren flyttas **0,79 meter per sekund** (`GANGFART`). Sätt `tempo: fart / GANGFART`, så glider inte fötterna. Rummets 2,5 m/s ger tempo 3,2. Negativt tempo går baklänges. Hur stegen ändras med tempot står under [Valen](#valen).
- **`satRorelse("sitta", { hojd })`**: sitsens höjd i meter över gruppens y = 0. Låt gruppen stå kvar på golvets höjd. Figuren sjunker 3 cm ner i dynan. Standard 0,45.
- **`satRorelse("sova", { hojd })`**: liggytans höjd i meter. Figuren ligger på rygg och blundar. Huvudet pekar bakåt (−z) och kroppens mitt ligger ungefär över gruppens mitt: räven når från z = −0,88 till z = 0,55. Fråga `figur.huvud()` direkt efter anropet och flytta gruppen så att huvudet hamnar på kudden. Standard 0,55.
- **`satRorelse("hoppa", { hojd, tid })`**: ett hopp på plats. `hojd` i meter (0,275) och `tid` för hela hoppet med sats och landning (1,3 s). Sedan fortsätter rörelsen före, eller den som valts under hoppet. Hoppar figuren när den sitter eller sover står den efteråt. `figur.rorelse` byter när hoppet är klart.

**`lugnt`**: varje rörelse blir en stilla ställning, direkt på plats. Ingen andning, ingen blinkning, ingen övergång. När figuren går ser den ut som när den står, som dagens figur. Hoppet är en tredjedel så högt.

**`stega(dt)`** svarar `false` när inget har ändrats, och då kan rummet sluta rita. Medan figuren andas händer det aldrig. Stäng av andningen när figuren står still och sätt på den när den sover:

```js
figur.satAndas(figur.rorelse === "sova"); // går att anropa varje bild
```

Figuren glider till den stilla ställningen på 0,3 sekunder, och sedan svarar `stega` `false`. När figuren går, hoppar eller vinkar spelar `satAndas` ingen roll. Med `lugnt` andas den aldrig.

### Skuggan

En mjuk fläck på golvet, som i provet. Den göms av sig själv när figuren sitter eller sover. `visaSkugga(false)` gömmer den i alla lägen och `visaSkugga(true)` tar tillbaka den. Figuren kastar ingen skugga i rummets skuggkarta.

### Ljuset

Materialet är som möblernas i `rum3d/rum-bygg.js`: matt, färg per hörn, och konturen i samma geometri med samma färg i allt ljus. Figuren lyser dessutom hälften själv, så att färgerna håller sig nära bildens. På kvällen tonas det med samma färg som rummets platta bilder: `figur.satEgenljus(0xa9a4d2)`, och `0xffffff` på dagen.

### Den enklare formen

Samma recept med färre steg i varje form, runt en fjärdedel av trianglarna. Använd den när figuren är **under 200 bildpunkter hög** på skärmen. Då syns ingen skillnad. I närbild blir konturen kantig.

| | Hel | Enklare | Hel, fem plagg | Enklare, fem plagg |
|---|---|---|---|---|
| Räven | 12 486 | 3 334 (27 %) | 24 540 | 7 292 |
| Katten | 12 084 | 3 284 (27 %) | 24 138 | 7 242 |
| Pingvinen | 8 116 | 2 387 (29 %) | 20 170 | 6 345 |

Gränser i testet: 13 000 och 4 000 trianglar för en figur, 5 000 och 1 800 för ett plagg.

### Ritanrop

Högst fyra, hur många plagg figuren än bär: kroppen, alla kläder, det genomskinliga i kläderna, och skuggan. Mätt med `renderer.info` på provsidan.

## Lägg till en figur

1. Skriv `src/figur3d/figurer/<avatar-id>.js`. Utgå från `bjorn.js` (vanlig kropp, byggd av `standard.js`) eller `penguin.js` (egen kropp).
2. Lägg en rad under `figurer` i `register.js`.
3. Ta bort id:t ur `test/helpers/figur3d-saknas.js`.
4. Kör testerna och mät siluetten (nedan).

```js
export const recept = {
  matt: skapaMatt({ kropp, huvud, ansikte, vila, hals, svans, sticker }), // fasten.js: kläderna läser det här
  delar: (matt) => [ /* del(), ritat(), black(), arm(), benen(), ogon() … ur delar.js */ ],
};
```

Mått och punkter tas rakt ur SVG-konsten: x åt höger, y nedåt, 100 × 120. z är framåt. Formerna finns i `nat.js`. **Bygg alla former inne i `delar()`**, inte på modulnivå, annars får den enklare formen lika många trianglar. `standard.js` har standardkroppen, huvudet, öronen, nospartiet, munnarna och svansen ur `art-style.js`. `form()` gör en kudde av en sluten path i bilden: horn, man, vingar, skägg.

Bygger receptet ett eget `rutnat` frågar det `antal(steg)`.

`matt` måste stämma med det som ritas, för det är allt kläderna vet om figuren. Alla fält står överst i `fasten.js`. Det som skiljer sig från räven anges, resten fylls i. Det som sticker upp genom en hatt (öron, horn, antenn) står i `sticker`.

## Lägg till ett plagg

1. Skriv `src/figur3d/plagg/<plaggets id>.js`.
2. Lägg en rad under rätt plats i `register.js`.
3. Ta bort id:t ur `test/helpers/figur3d-saknas.js`.
4. Titta på plagget på alla registrerade figurer, i alla sex rörelser.

```js
export const recept = { plats: "hatt", delar: ({ hatt }) => passaHatt(keps(), hatt) };
```

| Plats | Led | Mått att läsa |
|---|---|---|
| hatt | `huvud` | `hatt`, `sticker`. Rita hatten för standardhuvudet och låt `passaHatt` flytta den |
| ansikte | `huvud` | `ansikte.yta`, `ansikte.ogon`, `ansikte.mun`, `huvud.bredd(y)` för skalmar |
| hals | `bal` | `kropp`, `hals` |
| hand | `handH` | `hand.H`. Leden hålls upprätt när armen svänger |
| rygg | `bal` | `rygg`, `svans` |

- Inget plagg får ha figurens namn i koden. Saknas ett mått läggs det till i `fasten.js`.
- Genomskinligt görs med `glas()`. En sådan del har ingen kontur, för den hade synts genom delen. Behövs en kant ritas den som en egen del, som bågen runt ett glasögonglas. Är saken täckande i dagens bild ska den vara det i 3D också.
- `preview/figurer-3d/testplagg.js` har provisoriska glasögon, ballong och mantel. De visar hur fästena används och tas bort när de riktiga finns. Se dem med `?testplagg=1`.

## Provsidan och mätningen

`preview/preview-figurer-3d.html` visar allt som finns i registret. Adressen tar `?figur=fox&rorelse=ga&klader=keps,parlhalsband&vrid=30&enkel=1&tid=0`.

Knappen **Mät siluetterna** eller konsolen ger likheten i procent:

```js
await matSiluett("fox")                        // { fram: 94.9, bak: 85.3, fargFram, fargBak, trianglar }
await matAlla({ klader: ["keps"], enkel: true }) // alla registrerade figurer
```

Metoden är provets: 3D-figuren och dagens bild ritas i 280 × 352 bildpunkter, och siluetten är det båda täcker delat med det någon av dem täcker. Färgtalet är medelskillnaden per färgkanal, 0–255.

| | Fram | Bak | Provet, samma mätning | Enklare form |
|---|---|---|---|---|
| Räven | 94,9 % | 85,3 % | 94,9 / 85,3 % | 94,2 / 84,3 % |
| Katten | 94,0 % | 96,6 % | 94,0 / 96,6 % | 92,7 / 94,5 % |
| Pingvinen | 98,5 % | 99,1 % | 98,6 / 98,9 % | 98,0 / 98,2 % |

Provet är mätt om med lika stor duk. Formerna är desamma, så skillnaden på någon tiondel är brus.

### De 21 på standardkroppen (#1033)

Bilder: [fram och bak bredvid dagens bild](figurer-3d/fram-och-bak.webp), [från sidan och i rörelse](figurer-3d/rorelser-21.webp) (rutan klipper toppen när figuren sitter eller hoppar).

| Figur | Fram | Bak | Enklare form, fram / bak | Trianglar | Enklare |
|---|---|---|---|---|---|
| Hund (`dog`) | 96,3 % | 97,9 % | 94,3 / 95,6 % | 11 437 | 3 112 |
| Panda (`panda`) | 97,8 % | 98,0 % | 95,8 / 95,3 % | 11 240 | 2 958 |
| Groda (`frog`) | 97,0 % | 97,3 % | 95,7 / 94,9 % | 10 648 | 2 742 |
| Enhörning (`unicorn`) | 95,3 % | 97,0 % | 93,9 / 95,4 % | 12 464 | 3 500 |
| Drake (`dragon`) | 92,3 % | 95,6 % | 90,8 / 93,5 % | 11 197 | 3 116 |
| Lejon (`lion`) | 93,1 % | 95,6 % | 92,1 / 94,7 % | 11 924 | 3 264 |
| Koala (`koala`) | 97,9 % | 98,1 % | 95,5 / 95,0 % | 11 120 | 2 946 |
| Björn (`bjorn`) | 97,8 % | 98,0 % | 95,8 / 95,3 % | 11 120 | 2 946 |
| Tiger (`tiger`) | 95,8 % | 92,0 % | 93,6 / 88,9 % | 12 692 | 3 528 |
| Kanin (`rabbit`) | 97,3 % | 97,9 % | 95,3 / 95,3 % | 10 478 | 2 752 |
| Gris (`pig`) | 95,7 % | 96,5 % | 94,3 / 94,5 % | 9 580 | 2 610 |
| Ko (`cow`) | 95,4 % | 97,3 % | 93,4 / 95,1 % | 12 776 | 3 410 |
| Apa (`monkey`) | 95,5 % | 97,7 % | 93,4 / 95,6 % | 12 200 | 3 206 |
| Hamster (`hamster`) | 97,5 % | 96,5 % | 96,0 / 94,4 % | 12 272 | 3 202 |
| Mus (`mouse`) | 95,9 % | 97,0 % | 93,4 / 94,1 % | 11 624 | 3 216 |
| Kyckling (`chick`) | 97,0 % | 97,3 % | 95,5 / 95,1 % | 8 268 | 2 282 |
| Varg (`wolf`) | 94,8 % | 96,6 % | 93,4 / 95,1 % | 12 164 | 3 296 |
| Rådjur (`deer`) | 97,4 % | 97,6 % | 95,6 / 95,1 % | 12 088 | 3 306 |
| Tvättbjörn (`raccoon`) | 94,9 % | 96,6 % | 93,4 / 95,3 % | 12 908 | 3 460 |
| Elefant (`elephant`) | 98,0 % | 98,2 % | 95,4 / 94,9 % | 10 868 | 2 870 |
| Get (`goat`) | 97,7 % | 97,8 % | 95,8 / 95,3 % | 11 596 | 3 094 |

Alla ligger över 90 % i hela formen. De lägsta:

- **Tigern bakifrån, 92,0 %** (88,9 % i den enklare formen). Tigerns baksida är handritad med en längre svans än framsidan har. 3D-figuren har bara en svans, och den följer framsidan. Ränderna och den mörka tippen kommer från baksidan och syns därför också framifrån.
- **Draken framifrån, 92,3 %, och lejonet, 93,1 %.** Hornens, spadsvansens och manens spetsar är lite kortare och smalare än i bilden, för konturen i 3D rundar av dem.

Mätt med keps och pärlhalsband ligger alla på 90 % eller mer utom draken framifrån, 89,5 %. Draken är lägst redan utan kläder, och hatten är större än i bilden, se nedan.

`await bildkarta({ figurer, kolumner, spalter, bredd })` i konsolen gör en sådan karta sist på provsidan (`preview/figurer-3d/karta.js`).

## Tester

`test/figur3d-rum.test.js` (det rummet räknar med), `test/figur3d-klader.test.js` (ritanrop, klädval, frigöring) och `test/figur3d-register.test.js` (katalogerna, recepten, laddningen). `test/figur3d-figurer.test.js` jämför de 21 med dagens konst: färgerna, att ingen del är lös och att fästena stämmer. Listan över det som saknar 3D ska stämma exakt: testet blir rött både när ett id saknas i listan och när ett står kvar för länge.

## Valen

- **En figur är ett skinn med leder.** Kroppen och konturen är en geometri, som möblerna i 3D-rummet. Alla kläder slås ihop till en till, som byggs om vid klädbyte (runt 20 ms). Annars hade fem plagg blivit sju ritanrop.
- **Saknas något göms hela 3D-figuren** i stället för att visas utan plagget.
- **Sista klädvalet vinner.** Varje val väntar in sina recept, och ett val som inte längre är det senaste byggs aldrig. Alla löften svarar för det som visas till slut.
- **Fästena räknas ut ur figurens form** (`skapaMatt`), så att ett recept bara anger det som skiljer.
- **Handen har en egen led** som hålls upprätt. Annars hade en ballong pekat bakåt när armen svänger.
- **Fötterna står på y = 0 på riktigt.** I dagens bilder svävar pingvinen 2 mått högre än räven. I 3D står båda på golvet.
- **Gången:** foten som går bakåt står på golvet och den andra lyfts. I tempo 1 är rörelsen annars provets, med 2,4 steg per sekund. I högre tempo svänger benen mer, och mellan stegen är båda fötterna i luften, som små skutt. I rummets 2,5 m/s blir det 4,0 steg per sekund för räven och katten och 4,4 för pingvinen, i stället för 7,6 med lika långa steg som i tempo 1. Foten som är på golvet följer det inom några procent i alla tempon.
- **En ny figur på eleven är en ny `skapaFigur`**, inte ett byte. Då behöver inget i figuren kunna bli något annat.

### Figurerna mot kläderna (#1033)

- **Elefantens snabel** hänger framför halsbandet. Bandet hänger lägre än på andra (`hals.fram` 73), så att smycket syns under snabeln. I dagens bild ligger smycket ovanpå snabeln.
- **Enhörningens horn** döljs av kepsen, som i bilden. Det står rakt upp från hjässan och finns i `sticker`, så en lägre hatt får hornet genom sig.
- **Rådjurets och drakens horn** döljs också av kepsen, som i bilden. Därför är hatten ungefär 15 % större på dem (`hatt`).
- **Grisens och hamsterns öron** döljs helt av kepsen. I bilden sticker en liten bit av dem ut. Hatten är bredare på dem, 22 % på grisen och 14 % på hamstern.
- **Grodans hatt** sitter 6 mått högre än i bilden och lutar 15 grader bakåt (`hatt.lut`). Framtill går den fri från ögonen och baktill når den ner på huvudet. Undersidan syns mellan ögonen och är därför mörk som konturen på en hatt som lutar. På bildens plats hade den täckt ögonen.
- **Grodans `ansikte.ogon`** är där ögonen sitter, uppe på hjässan (y 17). Dagens glasögon sitter längre ner, på y 34, under ögonen. I 3D hamnar de framför ögonen.
- **Drakens vingar** står i `rygg.vingar`. En mantel hänger mellan dem.
- **Lejonets man** står i `sticker` och sticker ut runt hatten, som i bilden.

### Figurerna mot bilden (#1033)

- **Svansen börjar mitt på ryggen** och går ut åt sidan bakom kroppen. Framifrån och bakifrån syns den där bilden har den. Kaninens svans sitter vid sidan, som i bilden.
- **Det som saknar kontur i bilden saknar den i 3D också:** rådjurets horn, enhörningens svans, grisens och musens svansstreck.
- **Från sidan finns ingen bild.** Nosarnas längd, manens djup bakåt och öronens tjocklek är valda.
- **Strecket där huvudet möter örat** är ritat på örat, fram och bak. Räven och katten från provet har inte det strecket.
- **Axeln** är flyttad 2 mått framåt på alla figurer med arm, också räven och katten. Innan sjönk den in i magen.
