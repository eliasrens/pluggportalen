# Figurerna i 3D

Elevens figur med kläder i 3D: `src/figur3d/` (#1032, epic #1031). Alla 42 figurer, robotens fyra senare utseenden och alla 70 plagg finns. Slutkontrollen gjordes i #1039. 3D-rummet visar figuren med alla kläder, se [Plaggen i 3D-rummet](#plaggen-i-3d-rummet-1043). Ska figuren visas på ett nytt ställe: [Koppla in modulen](#koppla-in-modulen). Provet som ledde hit finns i [FIGURER-3D-PROV.md](FIGURER-3D-PROV.md).

Titta själv: `preview/preview-figurer-3d.html`. Bilder: [alla figurer fram och bak bredvid dagens bild](figurer-3d/alla-figurer.webp), [alla plagg fram och bak bredvid dagens bild](figurer-3d/alla-plagg.webp), [14 slumpade klädval i alla rörelser](figurer-3d/stickprov.webp).

Innehåll: [Gränssnittet](#gränssnittet) · [Koppla in modulen](#koppla-in-modulen) · [Lägg till en figur](#lägg-till-en-figur) · [Lägg till ett plagg](#lägg-till-ett-plagg) · [Provsidan och mätningen](#provsidan-och-mätningen) · [Tester](#tester) · [Kända skillnader mot dagens bild](#kända-skillnader-mot-dagens-bild) · [Valen](#valen)

## Gränssnittet

Två filer används utifrån. Ladda båda med `import()`, aldrig i appens startväg (#271).

| Fil | Vad den ger | three |
|---|---|---|
| `src/figur3d/register.js` | `saknasI3d(avatarId, avatarItems)` | nej |
| `src/figur3d/figur3d.js` | `skapaFigur(T, val)`, `RORELSER`, `GANGFART` | tas emot som argument |

### Finns allt i 3D?

```js
const saknas = saknasI3d(avatarId, avatarItems); // ["halsduk"], eller [] när allt finns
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
| `evo` | inget | robotens utveckling, `{ stage, branch }`, samma som `characterSvg(id, evo)` tar emot. Se nedan |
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
| `kla(avatarItems)` | byter alla kläder. Samma löfte. De gamla syns tills alla nya är klara, se [Bygget sker i steg](#bygget-sker-i-steg-1048) |
| `satRorelse(namn, { hojd, tid, tempo, sjunk, tacke })` | se Rörelserna |
| `rorelse` | rörelsen just nu |
| `satAndas(pa)` | andningen av och på medan figuren lever |
| `stega(dt)` | sekunder sedan förra bilden. Svarar `true` när bilden behöver ritas om |
| `huvud()` | `{ x, y, z }` för huvudets mitt i gruppens meter, i den ställning rörelsen leder till. `null` tills figuren är laddad |
| `hatthojd()` | hur långt hatten når ovanför hjässan i sängen, i meter längs sängen. 0 utan hatt och tills figuren är laddad. Mätt från huvudets översta punkt till hattens yttersta, med kontur. Lägg avståndet från `huvud()` till hjässan, 0,26 på de flesta, till för att räkna från huvudets mitt. Tal för alla hattar står under [Valen](#hattarna-och-halssakerna-1036-1) |
| `utanpa()` | 0–1: så mycket av det på ryggen ska hänga utanpå ett smalt ryggstöd. Mantlarna 1 (`utanpa` i receptet), vingarna och säcken 0,5, inget på ryggen 0 |
| `satIntill({ sida, fram })` | 0–1: så nära en möbel är det figuren bär, vid sidan och framför. Armen glider in framför kroppen, eller bakåt. Gäller när den står, går och vinkar |
| `visaSkugga(pa)` | gömmer och visar den mjuka fläcken under fötterna |
| `satEgenljus(farg)` | färgen på det figuren lyser själv, se Ljuset |
| `satEnkel(pa)` | byter mellan den hela och den enklare formen. Svarar med samma löfte som `kla()`, och den gamla formen syns tills den nya är klar |
| `trianglar()` | antal trianglar just nu |
| `slapp()` | tar bort figuren ur scenen och släpper allt. Får anropas flera gånger och mitt i laddningen |

`visas: false` betyder att något inte finns eller inte gick att ladda (`saknas` säger vad), eller att figuren är borttagen (`saknas` är tom). Saknas något göms hela 3D-figuren, så att den aldrig syns utan sitt plagg. Löftet avvisas inte. Efter ett klädbyte som gått bra behöver bilden ritas om en gång.

Byter eleven figur skapas en ny med `skapaFigur`.

**Utvecklingen.** `evo` väljer utseende precis som i den platta bilden: steg 1 när inget anges, Megarobot i steg 2, och Kraftrobot, Taggrobot eller Blixtrobot i steg 3 (`branch` = `kraft`, `vass`, `blixt`). Steg 3 utan vald gren ser ut som steg 2. Figurer utan utveckling struntar i `evo`. Utseendena står under `utveckling` i `register.js`, och `figurLaddare(id, evo)` där gör valet. Appen skickar inte med `evo` än.

### Bygget sker i steg (#1048)

Kroppen och kläderna räknas ut i steg (`steg.js`), med en paus mellan stegen så att webbläsaren hinner rita. Ett steg bygger högst kroppen eller ett plagg. När allt är uträknat byts allt på en gång.

- **Inget halvfärdigt syns.** Gruppen är tom tills figuren och alla plagg är klara. Vid ett byte är den gamla figuren orörd, och går och andas som vanligt under tiden.
- **Det sista valet vinner.** Ett nytt `kla()` eller `satEnkel()` avbryter bygget som pågår, och det äldre löftet svarar som det nya. `slapp()` avbryter också.
- **`klar` kommer några bildrutor senare** än om allt byggts i ett svep: runt tio pauser med fem plagg. Vänta på löftet och mät eller rita sedan.
- **I en dold flik** ritas inga bilder, och bygget fortsätter ändå.

Det längsta stoppet när eleven går in i rummet, med processorn fyra gånger långsammare, tre körningar var växelvis:

| | I ett svep | I steg |
|---|---|---|
| Fem plagg | 717, 733, 733 ms | 217, 217, 233 ms |
| Utan plagg | 200, 200, 217 ms | 117, 117, 133 ms |

Det som tar längst nu är luciakronan, där öronen går genom hatten (`medUppstick` i `genom.js`), runt 165 ms.

### Mått och håll

- 1 enhet = 1 meter. Fötterna står på y = 0, mitt i gruppen.
- Skalan är dagens: bilden på 120 mått är 1,5 meter (`HOJD` i `src/tre/figur.js`). Bilden har luft över öronen och under fötterna, så räven är 1,41 meter från golv till öronspets och pingvinen 1,27.
- **Framåt är +z.** Med spelens riktning, där 0 är längs +x och π/2 längs +z: `figur.grupp.rotation.y = Math.PI / 2 - riktning`.
- Står figuren på en matta sätter anroparen `grupp.position.y` till mattans höjd. Annars ligger skuggan under mattan.

### Rörelserna

`sta`, `ga`, `hoppa`, `sitta`, `sova`, `vinka`. Figuren glider över i den nya på 0,3 sekunder. Samma rörelse med samma värden igen ändrar inget, så det går att anropa varje bild.

- **`satRorelse("ga", { tempo })`**: hur fort benen går, 1 när inget anges. Går att ändra varje bild: steget fortsätter där det är. Tempo 1 passar när figuren flyttas **0,79 meter per sekund** (`GANGFART`). Sätt `tempo: fart / GANGFART`, så glider inte fötterna. Rummets 2,5 m/s ger tempo 3,2. Negativt tempo går baklänges. Hur stegen ändras med tempot står under [Valen](#valen).
- **`satRorelse("sitta", { hojd })`**: sitsens höjd i meter över gruppens y = 0. Låt gruppen stå kvar på golvets höjd. Figuren sjunker 3 cm ner i dynan. Standard 0,45.
- **`satRorelse("sova", { hojd })`**: liggytans höjd i meter. Figuren ligger på rygg och blundar. Huvudet pekar bakåt (−z) och kroppens mitt ligger ungefär över gruppens mitt: räven når från z = −0,88 till z = 0,55. Längst ner är fötterna, på alla figurer: svansen når högst till z = 0,52 och 0,48 åt sidan. Fråga `figur.huvud()` direkt efter anropet och flytta gruppen så att huvudet hamnar på kudden. Standard 0,55.
  I en mjuk säng med täcke: `satRorelse("sova", { hojd, sjunk, tacke })`, i meter. `hojd` är fortfarande madrassens höjd. Kroppen ligger `sjunk` djupare. Saken i handen ligger på täcket, `tacke` över madrassen, och den på ryggen ligger på madrassen och flyttas upp på kudden. Rummet använder 0,1 och 0,04.
- **`satRorelse("hoppa", { hojd, tid })`**: ett hopp på plats. `hojd` i meter (0,275) och `tid` för hela hoppet med sats och landning (1,3 s). Sedan fortsätter rörelsen före, eller den som valts under hoppet. Hoppar figuren när den sitter eller sover står den efteråt. `figur.rorelse` byter när hoppet är klart.

**`lugnt`**: varje rörelse blir en stilla ställning, direkt på plats. Ingen andning, ingen blinkning, ingen övergång. När figuren går ser den ut som när den står, som dagens figur. Hoppet är en tredjedel så högt.

**`stega(dt)`** svarar `false` när inget har ändrats, och då kan rummet sluta rita. Medan figuren andas händer det aldrig. Stäng av andningen när figuren står still och sätt på den när den sover:

```js
figur.satAndas(figur.rorelse === "sova"); // går att anropa varje bild
```

Figuren glider till den stilla ställningen på 0,3 sekunder, och sedan svarar `stega` `false`. När figuren går, hoppar eller vinkar spelar `satAndas` ingen roll. Med `lugnt` andas den aldrig.

**Med något i handen** hålls höger arm lite längre ut (`vila.bar`), så att saken går fri från kroppen. Det gäller bara vingar och breda robotar. Figuren svänger armen mindre när den går, lyfter den inte riktigt till vågrätt i hoppet och vinkar med den andra handen. I sängen lutar saken bakåt runt handen tills den vilar på madrassen (`liggvinkel` i `handsaker.js`).

### Skuggan

En mjuk fläck på golvet, som i provet. Den göms av sig själv när figuren sitter eller sover. `visaSkugga(false)` gömmer den i alla lägen och `visaSkugga(true)` tar tillbaka den. Figuren kastar ingen skugga i rummets skuggkarta.

### Ljuset

Materialet är som möblernas i `rum3d/rum-bygg.js`: matt, färg per hörn, och konturen i samma geometri med samma färg i allt ljus. Figuren lyser dessutom hälften själv, så att färgerna håller sig nära bildens. På kvällen tonas det med samma färg som rummets platta bilder: `figur.satEgenljus(0xa9a4d2)`, och `0xffffff` på dagen.

### Den enklare formen

Samma recept med färre steg i varje form, mellan en fjärdedel och en tredjedel av trianglarna. I närbild blir konturen kantig. Under 200 bildpunkters höjd på skärmen syns ingen skillnad.

**När ska den användas?** Rådet bygger på [fartmätningen](#farten-på-inbyggd-grafik-1039):

- **Elevens egen figur:** alltid den hela formen.
- **Några få figurer till, upp till ungefär fem:** den hela formen går bra. Byt till den enklare för dem som är under 200 bildpunkter höga.
- **Fler än så, till exempel en klass:** den enklare formen på alla utom elevens egen. Med 25 tungt klädda figurer i hel form tar bara figurerna 17–18 ms per bild, och gränsen för 60 bilder per sekund är 16,7 ms.
- **Skapa en figur i taget** när många ska in, med en ritad bild emellan. Varje figur tar 50–100 ms i den hela formen och 20–50 ms i den enklare. Arbetet är delat i [steg](#bygget-sker-i-steg-1048), men byggs flera samtidigt hamnar deras steg i samma bildruta.

Gränsen fem är en bedömning som lämnar plats åt rummet, ingen egen mätning.

| | Hel | Enklare | Hel, fem plagg | Enklare, fem plagg |
|---|---|---|---|---|
| Räven | 12 822 | 3 378 (26 %) | 30 330 | 9 344 |
| Katten | 12 084 | 3 284 (27 %) | 29 328 | 9 146 |
| Pingvinen | 8 516 | 2 547 (30 %) | 25 166 | 8 173 |

De fem plaggen är keps, runda glasögon, pärlhalsband, ballong och hjältemantel.

Gränser i testet: 13 000 och 4 000 trianglar för en figur, 7 000 och 3 200 för ett plagg. Tyngst på varje plats, hel och enklare form: luciakronan (6 268 / 3 056), tomteskägget (4 636 / 1 536), fjäderboan (6 472 / 1 656), blomman (3 212 / 742) och hjältemanteln (5 136 / 1 816). Strecken där öron och horn går genom hatten kommer till, högst 3 936 (koalan i stråhatten) och 1 104. Öronen själva räknas till figuren: de ritas en gång, med kroppen eller med hatten.

### Ritanrop

Högst fyra, hur många plagg figuren än bär: kroppen, alla kläder, det genomskinliga i kläderna, och skuggan. Mätt med `renderer.info` på provsidan.

## Koppla in modulen

För den som visar figuren i ett rum eller ett spel. 3D-rummet är inkopplat. Läs `src/rum3d/rum-figur.js` och `rum-figur-3d.js` som förebild. Hand-, ansikts- och ryggsakerna är prövade där i #1043, se [valen](#plaggen-i-3d-rummet-1043).

1. **Välj en gång, innan något visas.** Ladda `register.js` med `import()` och fråga `saknasI3d(avatarId, avatarItems)`. Är listan tom laddas `figur3d.js`, `skapaFigur` anropas och `klar` väntas in. Annars visas dagens platta figur (`byggFigur` i `src/tre/figur.js`), med alla kläder.
2. **Ha en reserv.** Svarar `klar` med `visas: false`, går en `import()` fel eller tar det för lång tid (rummet väntar högst 4 sekunder), ska den platta figuren visas. Kalla `slapp()` på 3D-figuren då, också om den blir klar för sent. Figuren får aldrig saknas eller sakna ett plagg.
3. **Skalan:** 1 enhet = 1 meter, som i rummet. Figuren ska inte skalas. Den platta bilden är också 1,5 meter hög, så de två går att byta rakt av.
4. **Hållet:** framåt är +z. Rummets riktning är 0 längs +x och växer medurs uppifrån: `grupp.rotation.y = Math.PI / 2 - riktning`. Den platta figuren vänds mot kameran i stället. Det ska 3D-figuren inte göra.
5. **Gången:** flytta gruppen själv och skicka farten, `satRorelse("ga", { tempo: fart / GANGFART })`. Minus är baklänges.
6. **Sittandet:** ställ gruppen mitt i sitsen med y = 0 på golvet och skicka sitsens höjd, `satRorelse("sitta", { hojd })`. Med ryggsak behövs upp till 0,54 meter bakåt till ryggstödet, se [tabellen](#ryggsakerna-1038). Är ryggstödet smalt går det också att flytta figuren bakåt, så att saken hänger utanpå. `utanpa()` säger hur mycket.
7. **Sömnen:** `satRorelse("sova", { hojd })` med madrassens höjd. Sjunker figuren ner i madrassen, skicka också `sjunk` och `tacke`, annars hamnar det den bär under täcket. Fråga sedan `huvud()` och flytta gruppen så att huvudet hamnar på kudden. `hatthojd()` säger hur mycket plats hatten behöver till gaveln.
8. **Ritslingan:** `andas: false` när figuren skapas och `satAndas(true)` när den sover. Rita när `stega(dt)` svarar `true` eller när gruppen eller kameran har flyttats. Annars ritar rummet hela tiden.
9. **Klädbyte:** `kla(avatarItems)`, eller en ny figur. Fråga `saknasI3d` först också här. **Figurbyte** är alltid en ny `skapaFigur`.
10. **När rummet stängs:** `slapp()`. Den tar inte bort något som andra figurer använder.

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

Mått och punkter tas rakt ur SVG-konsten: x åt höger, y nedåt, 100 × 120. z är framåt. Grundformerna (kulor, kroppar, rör) finns i `nat.js`, och de som tas ur bildens banor och ligger på en yta (streck, fyllningar, kuddar, remsor) i `bildform.js`. **Bygg alla former inne i `delar()`**, inte på modulnivå, annars får den enklare formen lika många trianglar. `standard.js` har standardkroppen, huvudet, öronen, nospartiet, munnarna och svansen ur `art-style.js`. `form()` gör en kudde av en sluten path i bilden: horn, man, vingar, skägg. `kantigt.js` har lådor med runda hörn och taggar.

Det som går runt kroppen, huvudet eller en arm finns i `runtom.js`: remsor, band, ringar, hår, knappar och tyg med eget streck. `pingvin.js` har pingvinkroppen, som två figurer delar.

Bygger receptet ett eget `rutnat` frågar det `antal(steg)`.

`matt` måste stämma med det som ritas, för det är allt kläderna vet om figuren. Alla fält står överst i `fasten.js`. Det som skiljer sig från räven anges, resten fylls i. Det som sticker upp genom en hatt (öron, horn, antenn) står i `sticker`, och delarna märks i `delar()`: `uppstick(…)` för det som ska flyttas ut med hatten, `orubbat(…)` för stora öron som syns bredvid den ändå. De ritas med hatten när figuren har en, så att strecket runt dem blir helt. `hattar` i båda säger vad som skiljer för en viss hatt: `gommer("keps", …)` för de hattar där delen inte ska synas alls, eller `{ ut, upp, bak, over }` för en egen plats. Får figuren en ny hatt, eller hatten en ny figur, jämför med dagens bild och välj.

- **Armarna** sitter vid kroppens sida, mitt i djupet (z = 0 i `LEDER`). `armar(farg)` i `delar.js` ger standardkroppens två. Har figuren egna armar ska axeln stå på samma ställe i `arm()` och `matt.leder`, och handen på samma ställe i `matt.hand`.
- **`vila`** har också det som skiljer i rörelserna: `ga` (hur långt ut armen är när figuren går), `sving` (hur långt den svänger), `upp` (när den vinkar), `lut` (hur långt framåt den lutar då), `sova` och `sitt` (hur långt ut armen är i sängen och när den sitter, mer för den som har bred kropp).
- **`kropp.runt(a, y)`** är kroppens kant åt hållet a, för det som går runt kroppen. Anges när kroppen inte är rund: skal, låda.
- **`rygg.djup`** är hur långt bak ryggen når. `rygg.sjunk` är hur mycket djupare än andra figuren trycks ner i madrassen, för skal, taggar och raketer.
- **En figur utan ben** ritar inga delar på benens leder. Rörelserna fungerar ändå. `buk` är undersidan den sitter på. Svävar den är `golv` golvets höjd i bilden och `buk` den nedersta kanten.
- **`fot.horn`** anges när foten är en låda, och `fot.kant` när foten saknar kontur. Annars går foten genom golvet i steget.

### Hatten (`matt.hatt`)

**Hatten är lika stor på figuren som i dagens bild**, alltså `HATT.bredd` och `HATT.djup`. Öron, horn och antenner som syns utanför eller genom hatten i dagens bild ska göra det i 3D också. Gör inte hatten större för att gömma dem.

- Det som döljs av hatten i bilden ska rymmas i den i 3D, och det som syns tydligt ska synas. Biets antennknoppar och Megarobotens antenner sitter därför en aning längre in än i bilden.
- **Roboten är undantaget, i alla fem utseenden.** Hatten har rätt storlek men sitter högre än i bilden: 4 mått på roboten, 6 på Megaroboten och 9 på stegen efter. Den lutar 12 grader bakåt. Huvudet är en låda med platt ovansida, och på bildens höjd hade lådans hörn gått rakt igenom hatten.
- **Grodans hatt** har också rätt storlek, men sitter högre och lutar bakåt, se [Valen](#figurerna-mot-kläderna-1033).
- **Undersidan** (`insida()` i `hattar.js`) är en skiva i hattens mörka färg, vänd neråt. Den syns när figuren ligger i sängen, och mellan ögonen på en hatt som lutar. Utan den, eller med en skiva som är vänd åt båda hållen, blir det svarta fläckar.

## Lägg till ett plagg

1. Skriv `src/figur3d/plagg/<plaggets id>.js`.
2. Lägg en rad under rätt plats i `register.js`.
3. Ta bort id:t ur `test/helpers/figur3d-saknas.js`.
4. Titta på plagget på alla registrerade figurer, i alla sex rörelser.

```js
export const recept = hattrecept(partyhatt, 18.6); // 18.6 = höjden där hatten möter hjässan
```

| Plats | Led | Mått att läsa |
|---|---|---|
| hatt | `huvud` | `hatt`, `sticker`. Når hatten längre ut än i bilden anges `stick`, se `hattar.js`. Rita hatten för standardhuvudet, med formerna i `hattar.js`, och låt `hattrecept` flytta den |
| ansikte | `huvud` | `ansikte`, `huvud`. Formerna finns i `ansikten.js`: `skal` är ytan för glas och masker, `omkrets` ett spänt band runt huvudet, utanpå nosen om man vill |
| hals | `bal` | `kropp.runt`, `hals`. Vägen runt halsen finns i `halsar.js`: `krets` för tunna band, `krage` för tjocka plagg |
| hand | `handH` | `hand.H`. Rita saken på bildens plats, med formerna i `handsaker.js`, och låt `handrecept` flytta den till handen. Leden hålls upprätt när armen svänger |
| rygg | `rygg`, `ryggV` och `ryggH` (vingarna), `ryggN` (tygets nedre del), `ryggF` (en mantels fäste i halsen, göms i sängen), `ryggL` (syns bara i sängen) | Läs inget mått ur `matt`. `delar(matt, sallskap)` får `{ figur, klader }`, och `ryggkarta` i `ryggsaker.js` räknar ut hur långt bak figuren når överallt. Bygg formen utanpå den med `fall` och `tyg` eller `vingar`. `sover` säger hur saken läggs i sängen, se `ligglage` |

- `urBild(plats, b, h)` i `plaggbild.js` räknar om måtten i dagens bild till figurens. Då blir storleken bildens.
- Inget plagg får ha figurens namn i koden. Saknas ett mått läggs det till i `fasten.js`.
- Genomskinligt görs med `glas()`. En sådan del har ingen kontur, för den hade synts genom delen. Behövs en kant ritas den som en egen del, som bågen runt ett glasögonglas. Är saken täckande i dagens bild ska den vara det i 3D också.

## Provsidan och mätningen

`preview/preview-figurer-3d.html` visar allt som finns i registret. Robotens senare steg heter `robot-2`, `robot-kraft`, `robot-vass` och `robot-blixt` där och i mätningen. Adressen tar `?figur=fox&rorelse=ga&klader=keps,parlhalsband&vrid=30&enkel=1&tid=0`. Med `&stol=1` sitter figuren på en stol med ryggstöd i stället för på pallen.

Sidan ritar bara när något har ändrats (#1035). Med `tid` blir det en bild när figuren, kläderna, rörelsen, vridningen eller storleken ändras, och sedan inget mer. Utan `tid` ritas det när `stega` svarar `true`. En dold sida ritar inget. Använd alltid `tid=0` när sidan ska stå öppen: utan grafikkort tar en figur som rör sig flera processorkärnor.

Knappen **Mät siluetterna** eller konsolen ger likheten i procent:

```js
await matSiluett("fox")                        // { fram: 94.7, bak: 85.3, fargFram, fargBak, trianglar }
await matAlla({ klader: ["keps"], enkel: true }) // alla registrerade figurer
```

Metoden är provets: 3D-figuren och dagens bild ritas i 280 × 352 bildpunkter, och siluetten är det båda täcker delat med det någon av dem täcker. Färgtalet är medelskillnaden per färgkanal, 0–255.

| Figur | Fram | Bak | Enklare, fram | Enklare, bak | Trianglar | Enklare |
|---|---|---|---|---|---|---|
| Räv (`fox`) | 94,7 % | 85,3 % | 94,2 % | 83,8 % | 12 822 | 3 378 |
| Katt (`cat`) | 93,7 % | 96,5 % | 92,8 % | 95,1 % | 12 084 | 3 284 |
| Pingvin (`penguin`) | 98,4 % | 98,6 % | 97,9 % | 97,8 % | 8 516 | 2 547 |
| Hund (`dog`) | 95,8 % | 97,4 % | 94,2 % | 95,7 % | 11 437 | 3 112 |
| Panda (`panda`) | 97,2 % | 97,6 % | 95,5 % | 95,6 % | 11 240 | 2 958 |
| Groda (`frog`) | 96,4 % | 96,9 % | 95,5 % | 95,2 % | 10 648 | 2 742 |
| Enhörning (`unicorn`) | 94,8 % | 96,5 % | 93,6 % | 95,4 % | 12 656 | 3 628 |
| Drake (`dragon`) | 91,9 % | 95,3 % | 90,4 % | 93,6 % | 11 197 | 3 116 |
| Lejon (`lion`) | 92,7 % | 95,2 % | 91,9 % | 94,8 % | 11 924 | 3 264 |
| Koala (`koala`) | 97,3 % | 97,6 % | 95,3 % | 95,3 % | 11 120 | 2 946 |
| Björn (`bjorn`) | 97,3 % | 97,6 % | 95,6 % | 95,6 % | 11 120 | 2 946 |
| Tiger (`tiger`) | 95,2 % | 91,6 % | 93,4 % | 89,1 % | 12 692 | 3 528 |
| Kanin (`rabbit`) | 96,7 % | 97,5 % | 95,0 % | 95,6 % | 10 478 | 2 752 |
| Gris (`pig`) | 95,4 % | 96,5 % | 94,3 % | 95,2 % | 9 580 | 2 610 |
| Ko (`cow`) | 94,8 % | 96,8 % | 93,1 % | 95,3 % | 12 776 | 3 410 |
| Apa (`monkey`) | 95,0 % | 97,2 % | 93,3 % | 95,7 % | 12 200 | 3 206 |
| Hamster (`hamster`) | 96,9 % | 96,1 % | 95,7 % | 94,7 % | 12 272 | 3 202 |
| Mus (`mouse`) | 95,4 % | 96,6 % | 93,2 % | 94,3 % | 11 624 | 3 216 |
| Kyckling (`chick`) | 96,4 % | 96,9 % | 95,2 % | 95,4 % | 8 268 | 2 282 |
| Varg (`wolf`) | 94,3 % | 96,2 % | 93,2 % | 95,4 % | 12 164 | 3 296 |
| Rådjur (`deer`) | 96,5 % | 96,9 % | 95,1 % | 95,1 % | 12 088 | 3 306 |
| Tvättbjörn (`raccoon`) | 94,4 % | 96,2 % | 93,2 % | 95,4 % | 12 908 | 3 460 |
| Elefant (`elephant`) | 97,5 % | 97,8 % | 95,2 % | 95,2 % | 10 868 | 2 870 |
| Get (`goat`) | 97,1 % | 97,4 % | 95,6 % | 95,6 % | 11 596 | 3 094 |
| Uggla (`owl`) | 96,5 % | 96,8 % | 96,4 % | 96,7 % | 8 424 | 2 685 |
| Får (`sheep`) | 96,0 % | 97,3 % | 94,5 % | 95,5 % | 12 512 | 3 744 |
| Igelkott (`hedgehog`) | 96,0 % | 95,3 % | 95,2 % | 94,7 % | 12 342 | 3 992 |
| Sköldpadda (`turtle`) | 97,0 % | 97,3 % | 95,8 % | 95,9 % | 12 300 | 3 858 |
| Bi (`bee`) | 96,2 % | 96,6 % | 94,2 % | 95,4 % | 10 412 | 2 774 |
| Robot (`robot`) | 98,1 % | 98,7 % | 96,5 % | 96,8 % | 10 064 | 3 090 |
| Litet spöke (`hw-av-spoke`) | 97,3 % | 97,3 % | 96,6 % | 96,5 % | 9 612 | 2 833 |
| Fladdermus (`hw-av-fladdermus`) | 94,9 % | 96,6 % | 93,8 % | 95,2 % | 12 188 | 3 384 |
| Pumpgubbe (`hw-av-pumpgubbe`) | 96,8 % | 97,1 % | 95,3 % | 95,4 % | 9 779 | 2 889 |
| Gullig mumie (`hw-av-mumie`) | 96,5 % | 97,2 % | 95,2 % | 95,6 % | 9 384 | 2 570 |
| Häxkatt (`hw-av-haxkatt`) | 94,0 % | 95,3 % | 93,0 % | 94,2 % | 12 390 | 3 663 |
| Liten vampyr (`hw-av-vampyr`) | 91,6 % | 95,3 % | 90,7 % | 95,0 % | 10 482 | 2 986 |
| Pepparkaksgubbe (`jul-av-pepparkaksgubbe`) | 97,1 % | 97,4 % | 95,8 % | 95,9 % | 9 882 | 2 875 |
| Snögubbe (`jul-av-snogubbe`) | 98,1 % | 98,0 % | 96,7 % | 96,5 % | 8 860 | 2 956 |
| Ren (`jul-av-ren`) | 95,0 % | 95,3 % | 94,3 % | 94,4 % | 12 935 | 3 840 |
| Pingvin med halsduk (`jul-av-pingvin`) | 96,8 % | 97,0 % | 96,5 % | 96,4 % | 9 380 | 2 979 |
| Isbjörnsunge (`jul-av-isbjorn`) | 97,2 % | 97,6 % | 95,5 % | 95,6 % | 11 656 | 3 178 |
| Tomtenisse (`jul-av-tomtenisse`) | 93,9 % | 92,0 % | 93,0 % | 91,4 % | 12 408 | 3 922 |
| Megarobot (`robot-2`) | 97,7 % | ingen bild | 96,6 % | ingen bild | 11 378 | 3 604 |
| Kraftrobot (`robot-kraft`) | 98,3 % | ingen bild | 97,7 % | ingen bild | 10 148 | 3 282 |
| Taggrobot (`robot-vass`) | 96,3 % | ingen bild | 95,8 % | ingen bild | 8 600 | 2 962 |
| Blixtrobot (`robot-blixt`) | 96,5 % | ingen bild | 95,5 % | ingen bild | 11 264 | 3 814 |

Alla är mätta i samma körning, utan kläder (#1039). Enhörningen är mätt om efter en sista rättning av manen. Robotens senare steg har ingen bild bakifrån i appen. **Två siffror ligger under 90 %**, och de har samma orsak:

- **Räven bakifrån, 85,3 %** (83,8 i den enklare formen). Baksidan i dagens bild är en egen teckning med en bredare och lägre svans än framsidan har. 3D-figuren har en enda svans, och den följer framsidan.
- **Tigern bakifrån i den enklare formen, 89,1 %** (91,6 i den hela). Svansen är längre i dagens baksida än i framsidan.

De lägsta därefter:

- **Vampyren framifrån, 91,6 %.** Manteln hänger bakom kroppen. Den är längre bort än i den platta bilden och ser därför lite kortare ut.
- **Draken framifrån, 91,9 %, och lejonet, 92,7 %.** Hornens, spadsvansens och manens spetsar är lite kortare och smalare än i bilden, för konturen i 3D rundar av dem.
- **Tomtenissen bakifrån, 92,0 %.** Skägget når utanför huvudet och syns lite bakifrån. I dagens bild syns det inte där.

Med keps och pärlhalsband ligger alla över 91 % utom räven bakifrån (85,8 %). Tigern bakifrån har 91,2 %, och grodan och Blixtroboten framifrån 91,8 %, för deras hattar sitter högre än i bilden.

### Stickprovet, ritanropen och minnet (#1039)

- **14 slumpade klädval**, en figur med ett plagg på varje plats, granskade i alla sex rörelser: [bilden](figurer-3d/stickprov.webp). Inga synliga fel. Högst 4 ritanrop, gränsen är 6. Valen är desamma varje gång: `blandning(1)` till `blandning(14)`.
- **50 figurer skapade och borttagna i rad**, var och en med fem plagg: `renderer.info.memory` är 2 geometrier och 2 bilder före, högst 6 och 4 medan en figur finns, och 2 och 2 efteråt. Inget ligger kvar i scenen.
- **I rörelse:** mantlarna och vingarna är granskade i gång, hopp, sömn, vinkning och sittande, också i den enklare formen, och mätta i 60 bilder per sekund genom alla övergångar. Inget hoppar eller fastnar.

```js
await matFart({ antal: 10, enkel: true, klader: "tunga", sekunder: 10 }) // tid per bild, ritanrop, trianglar, tid att skapa
await matMinne(50)                                         // geometrier och bilder före, som mest och efter
grafikkort()                                               // vilket kort som ritar. SwiftShader = processorn
blandning(3)                                               // figur och fem plagg, samma för samma nummer
```

De finns i `preview/figurer-3d/fart.js`.

### Farten på inbyggd grafik (#1039)

Mätt 2027-01-01 på datorns inbyggda Intel-kort. Chrome uppgav `ANGLE (Intel, Mesa Intel(R) Graphics (ADL GT2), OpenGL ES 3.2)`, alltså varken programvaruritning eller datorns NVIDIA-kort. Processorn är en i5-12450H, på nätström. Bilden är 1280 × 720 och alla figurer går samtidigt. Varje fall kördes 10 sekunder i två varv, och tabellen visar det sämre av de två. Tiden är processorns och kortets arbete för en hel bild med bara figurerna, utan rum.

"Tunga" är det tyngsta plagget på varje plats: luciakrona, tomteskägg, fjäderboa, blomma och hjältemantel. "Blandade" är slumpade figurer med fem slumpade plagg.

| Figurer | Kläder | Form | Medel | Sämsta sekunden | Ritanrop per figur | Trianglar | Skapa en figur |
|---|---|---|---|---|---|---|---|
| 1 | tunga | hel | 3,5 ms | 4,3 ms | 4 | 40 174 | 105 ms |
| 10 | tunga | hel | 9,3 ms | 10,9 ms | 4 | 376 061 | 71 ms |
| 25 | tunga | hel | 17,7 ms | 21,4 ms | 4 | 944 990 | 69 ms |
| 1 | tunga | enklare | 3,2 ms | 3,8 ms | 4 | 12 708 | 52 ms |
| 10 | tunga | enklare | 6,9 ms | 7,7 ms | 4 | 122 371 | 36 ms |
| 25 | tunga | enklare | 12,7 ms | 13,9 ms | 4 | 307 405 | 33 ms |
| 1 | blandade | hel | 3,5 ms | 4,1 ms | 3 | 27 716 | 77 ms |
| 10 | blandade | hel | 8,2 ms | 9,2 ms | 3,1 | 253 947 | 48 ms |
| 25 | blandade | hel | 15,4 ms | 17,8 ms * | 3,1 | 633 115 | 50 ms |
| 1 | blandade | enklare | 3,2 ms | 3,7 ms | 3 | 9 002 | 42 ms |
| 10 | blandade | enklare | 5,8 ms | 6,6 ms | 3,1 | 86 110 | 26 ms |
| 25 | blandade | enklare | 10,6 ms | 11,8 ms | 3,1 | 211 995 | 25 ms |
| 1, koalan | bara stråhatt | hel | 3,7 ms | 3,8 ms | 3 | 17 490 | 63 ms |
| 1, koalan | bara stråhatt | enklare | 3,3 ms | 3,6 ms | 3 | 4 896 | 21 ms |

\* Här är varv 1 inte med: det fick 17,9 ms i medel och 60,7 ms den sämsta sekunden. Orsaken är okänd. Varv 2 och två omkörningar gav 17,6–17,9 ms den sämsta sekunden.

- **En figur kostar ungefär lika mycket i båda formerna.** Det mesta av de 3 ms är fast kostnad för bilden. Skillnaden märks först när figurerna är många.
- **Ritanropen är högst 4 per figur**, gränsen är 6. De är lika många i båda formerna.
- **Andra program** tog upp till en processorkärna under mätningen. Försök där de tog mer gjordes om.
- **Inte mätt:** svagare datorer, som skolans Chromebooks, och figurerna inne i 3D-rummet. Räkna med längre tider där.

Trianglarna räknar med skuggan, två per figur. Tiden att skapa en figur är mätt när recepten redan är hämtade.

### Nedladdningen (#1039)

Källfilerna som de ligger i `src/`, komprimerade med gzip fil för fil. Allt laddas först när en figur ska visas i 3D.

| | Filer | Storlek | Komprimerat |
|---|---|---|---|
| Modulen, samma för alla figurer | 15 | 137 kB | 53 kB |
| Räven utan kläder, utöver modulen | 2 | 15 kB | 6 kB |
| Räven med fem tunga plagg, utöver modulen | 11 | 50 kB | 22 kB |
| Alla figurer och plagg, utöver modulen | 119 | 247 kB | 123 kB |

En elev med fem plagg hämtar alltså ungefär 75 kB. three.js är 171 kB till, men det har rummet och spelen i 3D redan laddat.

### Mörka prickar på ljusa figurer (#1039)

Bildkartorna är ritade utan grafikkort (SwiftShader). Där syns enstaka mörka bildpunkter på magen på fåret, pandan och kon. Samma vyer på ett inbyggt Intel-kort har inga sådana prickar på magen, så de kommer från programvaruritningen och är inget fel i figurerna. Jämförelsen visade ett verkligt fel, avbrutna hårstreck där enhörningens man möter huvudet, och det är rättat.

### Bildkartorna

- Alla figurer: [fram och bak bredvid dagens bild](figurer-3d/alla-figurer.webp). Alla plagg: [fram och bak bredvid dagens bild](figurer-3d/alla-plagg.webp).
- De 21 på standardkroppen (#1033): [från sidan och i rörelse](figurer-3d/rorelser-21.webp) (rutan klipper toppen när figuren sitter eller hoppar). Armarna i alla sex rörelser, snett framifrån med halsband: [hund till koala](figurer-3d/rorelser-21-armar-1.webp), [björn till hamster](figurer-3d/rorelser-21-armar-2.webp), [mus till get](figurer-3d/rorelser-21-armar-3.webp). När de vinkar skymmer huvudet handen från det hållet, så den rörelsen visas också från andra sidan.
- De sex med egen form och robotens steg (#1034): [från sidan och i rörelse](figurer-3d/rorelser-egna.webp).
- De tolv från Halloween och jul (#1035): [i rörelse](figurer-3d/rorelser-sasong.webp), [med keps och pärlhalsband](figurer-3d/klader-sasong.webp).

`await bildkarta({ figurer, kolumner, spalter, bredd, tom })` i konsolen gör en sådan karta sist på provsidan (`preview/figurer-3d/karta.js`). `tom: 0` visar hela rutan, så att öron och horn får plats när figurerna hoppar.

### Hattarna och halssakerna (#1036)

Bilder: [alla hattar bredvid dagens bild](figurer-3d/hattar.webp), [alla 10 halssaker på räven och pingvinen](figurer-3d/halssaker.webp), [på 21 figurer i rörelse, några med två klädval](figurer-3d/hattar-halssaker-figurer.webp) (rutan klipper toppen när figuren sitter eller hoppar), [öron, horn och antenner i hattarna, från 0 till 90 grader](figurer-3d/hattar-horn-oron.webp).

### Hand- och ansiktssakerna (#1037)

Bilder: [alla 13 ansiktssaker på räven och pingvinen](figurer-3d/ansiktssaker.webp), [alla 15 handsaker fram och bak](figurer-3d/handsaker.webp), [handsakerna i alla sex rörelser](figurer-3d/handsaker-rorelser.webp), [ansiktssakerna på svåra ansikten och med hatt och halssak](figurer-3d/ansiktssaker-figurer.webp).

Tyngst är tomteskägget med 4 636 trianglar, 1 536 i den enklare formen. Bandaget har 4 080 och 2 532. En räv med något på alla fem platser ritas med 4 ritanrop, också när ett plagg är genomskinligt.

### Ryggsakerna (#1038)

Bilder: [alla nio på räven och pingvinen bredvid dagens bild](figurer-3d/ryggsaker.webp), [manteln, änglavingarna, säcken och snöängelvingarna på tio svåra kroppar](figurer-3d/ryggsaker-figurer.webp), [alla nio i rörelse på räven, pingvinen, sköldpaddan och roboten](figurer-3d/ryggsaker-rorelser.webp), [ihop med hatt, halssak, handsak och tomteskägg](figurer-3d/ryggsaker-ihop.webp).

Tyngst är manteln med 5 136 trianglar, 1 816 i den enklare formen. Siluetten med mantel eller små vingar är i snitt 92–97 % framifrån och 89–93 % bakifrån på räven, pingvinen, sköldpaddan och roboten. Bakifrån är den lägst för de små vingarna, som sitter högre än i dagens baksida.

**Så långt når de**, i meter, på den figur där de når längst. Till soffan, fåtöljen och sängen i 3D-rummet. Det är det största värdet medan figuren sitter: svansen svänger, och tyget följer med. Bakåt och åt sidan räknas från gruppens mitt. Testet mäter om tabellen. Räven själv når 0,36 bakåt när den sitter (svansen).

| | Sitter: bakåt | Sitter: åt sidan | Sitter: nederkant över sitsen | Sover: åt sidan | Sover: över madrassen |
|---|---|---|---|---|---|
| Manteln | 0,49 | 0,40 | 0,08 | 0,45 | 0,05 |
| Vampyrmanteln | 0,47 | 0,40 | 0,04 | 0,45 | 0,05 |
| Févingarna | 0,46 | 0,43 | 0,34 | 0,43 | 0,12 |
| Fjärilsvingarna | 0,43 | 0,45 | 0,24 | 0,45 | 0,13 |
| Drakvingarna | 0,46 | 0,44 | 0,35 | 0,44 | 0,12 |
| Änglavingarna | 0,46 | 0,41 | 0,26 | 0,41 | 0,15 |
| Fladdermusvingarna | 0,43 | 0,56 | 0,45 | 0,45 | 0,21 |
| Snöängelvingarna | 0,47 | 0,61 | 0,41 | 0,45 | 0,23 |
| Tomtesäcken | 0,54 | 0,51 | 0,21 | 0,45 | 0,25 |

Ett ryggstöd som står närmare än så går igenom saken. Provsidans stol har ryggstödet 0,55 meter bakom mitten (`RYGGSTOD` i `preview/figurer-3d/mobler.js`), och där går alla nio fria på alla figurer. Flytta fram figuren i sitsen, eller låt den luta sig mindre bakåt.

## Tester

`test/figur3d-rum.test.js` (det rummet räknar med), `test/figur3d-klader.test.js` (ritanrop, klädval, frigöring), `test/figur3d-steg.test.js` (bygget i steg, och allt som kan hända i en paus) och `test/figur3d-register.test.js` (katalogerna, recepten, laddningen). `test/figur3d-figurer.test.js` jämför de 21 med dagens konst: färgerna, att ingen del är lös och att fästena stämmer. `test/figur3d-halsband.test.js` prövar lyfta armar på alla utseenden: varje pärla är hel utanför armen eller helt dold, handen går inte in i huvudet, och armarna går fria från svansen genom hela steget. `test/figur3d-egna.test.js` gör samma sak som testet för de 21 för de sex och robotens steg, och prövar valet av steg, hattens storlek, halsbandet och armarnas plats på alla. `test/figur3d-plagg-hatt-hals.test.js` prövar att armarna går fria från alla halssaker på alla figurer i alla rörelser, att varje hatt når ner i huvudet, och att öron, horn och antenner som syns bredvid hatten i dagens bild syns i 3D med ett helt streck, och att det som inte syns där är borta. `test/figur3d-sasong.test.js` prövar de tolv på samma sätt, att det egna plagget ryms under ett köpt, och att en säsongsfigur inte laddar säsongens konst. `test/figur3d-plagg-hand-ansikte.test.js` prövar att handen håller i saken i alla rörelser, att saken går fri från kroppen, madrassen och golvet, att bandaget och ögonlappens band syns runt hela huvudet, att de andra ansiktssakerna högst syns som en smal kant bakifrån, att glasen täcker ögonen och att tomteskägget ligger framför halsdukarna, slipsen och vampyrkragen. `test/figur3d-plagg-rygg.test.js` prövar på alla figurer att ryggsakerna går fria från kroppen, huvudet, svansen och armarna i alla rörelser, från pallen och golvet, att de ligger platt på madrassen, och att de syns helt bakifrån utanpå figurens egna vingar, skal och mantel och utanpå halssakerna. Det mäter också att de små vingarna syns på båda sidor framifrån, att en kant av saken syns i sängen på alla figurer, att mantlarna når in till halsen, att remmen ligger nära kroppen, och att tabellen med räckvidden stämmer medan svansen svänger. Listan över det som saknar 3D ska stämma exakt: testet blir rött både när ett id saknas i listan och när ett står kvar för länge.

## Kända skillnader mot dagens bild

Allt som skiljer mot dagens platta bild och får vara kvar. Varför står i [Valen](#valen).

**Alla figurer**

- Nos, näbb, magens djup, öronens tjocklek och allt annat från sidan är valt. Dagens bild har ingen sida.
- Armarna sitter vid sidan av kroppen. Axelns böjda streck över magen är nästan borta.
- Fötterna står på golvet på alla. I bilden svävar en del 2 mått högre än andra.
- Figuren har en svans, och den följer framsidan. Rävens och tigerns svans är bredare eller längre i dagens baksida.
- Spetsar på horn, öron och man är lite kortare och rundare, för konturen rundar av dem.
- Räven och katten saknar strecket mellan huvudet och örat.

**Enskilda figurer**

- Ko, rådjur, gris, drake och de andra med horn eller små öron: det som inte syns bredvid hatten i bilden göms helt ([tabellen](#hattarna-och-halssakerna-1036-1)).
- Elefanten: halsbandets smycke hänger under snabeln, inte ovanpå.
- Tigern: svansen har ränder och mörk tipp också framifrån, där den är enfärgad i bilden. De kommer från dagens baksida.
- Fåret: fler ullpuffar bakifrån.
- Igelkotten: taggar på ryggen, där bilden är slät. Sköldpaddan: rutor på skalet, där bilden är slät.
- Biet: vingarna är täckande, inte genomskinliga.
- Roboten: hatten sitter 4–9 mått högre och lutar bakåt. Ryggen i de senare stegen är vald, för den finns inte i dagens bilder.
- Grodan: hatten sitter 6 mått högre och lutar bakåt.
- Mumien och pumpan: lindorna och räfflorna går runt hela figuren. I bilden är ryggen slät.
- Pepparkaksgubben: glasyren går runt handlederna och fötterna.
- Snögubben: morotsnäsan pekar framåt och åt höger, och sticker fram genom mustasch, skägg, glasögon och masker.
- Fladdermusen: vingarna sitter strax bakom ryggen. De är 1,1 meter breda och når utanför en smal säng.
- Vampyren: manteln står ut nertill, så att fötterna går fria.
- Julpingvinen: högra vingen är lyft bara när han står.
- Tomtenissen: vantarna är gröna också bakifrån, där de är röda i bilden. Skägget syns lite bakifrån. Smala hattar står uppe på luvan.
- Häxkatten: kepsen skymmer månen i pannan. De slutna ögonen är ljusa streck, för mörka syns inte på pälsen.
- Isbjörnen: isen på magen är täckande, i den färg den får i bilden.

**Hattar**

- Hattar som är smalare än huvudet står på hjässan och når inte lika långt ner i pannan. Blomkransen ligger lägre, så öronen syns mer.
- Kronorna och luciakronan har uddar och ljus också bak. Pumpans ansikte finns bara fram.
- Stjärnkronan har en stor stjärna på varje spets. I bilden har den bara en liten, på mittspetsen.
- Blomkransens kronblad saknar streck.
- Öronmuffarna sitter lite lägre.
- Kycklingens tofs och getens horn syns mer i blomkransen än i bilden, drakens horn mer i pumpan och luciakronan, rådjurets i pumpan och stråhatten, getens i cowboyhatten och Megarobotens antenner i kockmössan.
- Små fel på nära håll: en mörk klump under grisens cowboyhatt snett framifrån, en ljus prick ovanför hamsterns och musens öra i kockmössan, en svart ring runt Megarobotens antenn i kepsen, och hårfina streck där delarna möts på julrenen i kattöron och kockmössa och på Taggroboten i kattöron.

**Ansiktssaker**

- Bandaget och ögonlappens band går runt hela huvudet. Mustaschens spetsar och skäggets kanter syns lite bakifrån. Dagens baksida har inga ansiktssaker.
- Skägget hänger framför halsduken. I bilden ligger det som tas på sist överst.
- Elefantens snabel hänger ner nedanför mustaschen och skägget, där bilden täcker den.
- De rosiga kinderna sitter 1–2 mått längre in på runda huvuden.
- Den glada masken har en urringning för pingvinernas näbb.
- Snett framifrån syns ögats vita bredvid ögonlappen och snorkelmasken.

**Halssaker**

- Smycken, fluga och slips syns bara framifrån, och bandet bakifrån. Dagens baksida visar hela saken en gång till.
- På pingvinerna, ugglan och spöket går varvet runt hela kroppen.
- Slipsens knut sitter under hakan, inte ovanpå.
- Under stora vingar syns ingen halssak bakifrån.

**Handsaker**

- Saken följer handen, och hamnar därför olika på vingar, grenar och breda kroppar. Några hålls 1–4 mått längre ut, och fiskespöet 5,5.
- Rävens svans täcker paketet och delar av boken, gitarren och godispåsen bakifrån.

**Ryggsaker**

- Mantlarna och de små vingarna sitter mellan framsidans och baksidans höjd i dagens bild. De små vingarna är 13 % bredare.
- Med svans är hjältemanteln 6 mått kortare och vampyrmanteln 9.
- De stora vingarna är en aning smalare framifrån. Drakvingarna syns bara som en spets framifrån, och kanten på biet är smal.
- Févingarna är täckande. Stjärnorna på fé- och änglavingarna är gulare.
- Säckens rem går längs nacken i stället för över bakhuvudet.
- På pingvinen syns halsduken och fjäderboan bakifrån ovanför små vingar och vampyrmanteln.

## Valen

- **En figur är ett skinn med leder.** Kroppen och konturen är en geometri, som möblerna i 3D-rummet. Alla kläder slås ihop till en till, som byggs om vid klädbyte. Annars hade fem plagg blivit sju ritanrop.
- **Saknas något göms hela 3D-figuren** i stället för att visas utan plagget.
- **Sista klädvalet vinner.** Varje val väntar in sina recept, och ett val som inte längre är det senaste byggs aldrig. Alla löften svarar för det som visas till slut.
- **Fästena räknas ut ur figurens form** (`skapaMatt`), så att ett recept bara anger det som skiljer.
- **Handen har en egen led** som hålls upprätt. Annars hade en ballong pekat bakåt när armen svänger.
- **Fötterna står på y = 0 på riktigt.** I dagens bilder svävar pingvinen 2 mått högre än räven. I 3D står båda på golvet.
- **Gången:** foten som går bakåt står på golvet och den andra lyfts. I tempo 1 är rörelsen annars provets, med 2,4 steg per sekund. I högre tempo svänger benen mer, och mellan stegen är båda fötterna i luften, som små skutt. I rummets 2,5 m/s blir det 4,0 steg per sekund för räven och katten och 4,4 för pingvinen, i stället för 7,6 med lika långa steg som i tempo 1. Foten som är på golvet följer det inom några procent i alla tempon.
- **En ny figur på eleven är en ny `skapaFigur`**, inte ett byte. Då behöver inget i figuren kunna bli något annat.

### Figurerna mot kläderna (#1033)

- **Elefantens snabel** hänger framför halsbandet. Bandet hänger lägre än på andra (`hals.fram` 73), så att smycket syns under snabeln. I dagens bild ligger smycket ovanpå snabeln.
- **Enhörningens horn** döljs av kepsen, som i bilden. I partyhatten, kockmössan och pumpan ritas det inte alls (#1036), annars gick spetsen ut genom hatten.
- **Rådjurets och drakens horn** döljs också av kepsen, som i bilden. Hatten har samma storlek som på alla andra (#1036). Hornens spetsar är en dryg enhet kortare än i bilden, så att de ryms.
- **Grisens och hamsterns öron** göms under kepsen (#1036). I bilden syns bara spetsarna. Grisens öronspets är en enhet längre, för konturen rundar av den i 3D.
- **Kepsens kulle** är fyrkantigare än förut, som i bilden (#1036). Skärmen slutar inne i kullen vid sidorna, och ett streck längs kanten stänger glipan mellan dem.
- **Lejonets man** är 2 mått tunnare i nacken (#1036), så att den går under kepsen och inte genom den.
- **Grodans hatt** sitter 6 mått högre än i bilden och lutar 15 grader bakåt (`hatt.lut`). Framtill går den fri från ögonen och baktill når den ner på huvudet. Undersidan syns mellan ögonen, i hattens mörka färg, och en mörk söm följer kanten där hatten möter huvudet. Rakt framifrån syns ögonkullarnas kontur som två små mörka spetsar mot undersidan. Robotarnas hattar har samma. På bildens plats hade den täckt ögonen.
- **Grodans `ansikte.ogon`** är där ögonen sitter, uppe på hjässan (y 17). Dagens glasögon sitter längre ner, på y 34, under ögonen. I 3D sitter de också där (#1037), så ögonen syns ovanför.
- **Drakens vingar** står i `rygg.vingar`. En mantel hänger utanpå dem, och de sticker ut vid sidorna, som i bilden.
- **Lejonets man** står i `sticker` och sticker ut runt hatten, som i bilden.

### Figurerna mot bilden (#1033)

- **Enhörningens man** har ett eget streck där den går in i huvudet (#1039). Den vanliga konturen smalnar av där, annars blir den avbrutna hårstreck.
- **Svansen börjar mitt på ryggen** och går ut åt sidan bakom kroppen. Framifrån och bakifrån syns den där bilden har den. Kaninens svans sitter vid sidan, som i bilden. I sängen pekar svansen snett ner mot fötterna och dras ihop till 80 %, så att hela ligger under täcket utan att nå längre än fötterna (#1039). Det syns inte, för täcket ligger över.
- **Det som saknar kontur i bilden saknar den i 3D också:** rådjurets horn, enhörningens svans, grisens och musens svansstreck.
- **Från sidan finns ingen bild.** Nosarnas längd, manens djup bakåt och öronens tjocklek är valda.
- **Strecket där huvudet möter örat** är ritat på örat, fram och bak. Räven och katten från provet har inte det strecket.

### Armarna (#1034)

Elias tyckte att armarna satt för långt fram. [Före och efter](figurer-3d/armar-fore-efter.webp).

- **Axeln sitter mitt i kroppens djup, vid sidan**, på alla figurer. Förut satt den 11 mått framåt, på magen.
- **Axeln är flyttad 2 mått utåt** jämfört med bilden, så att armen inte försvinner in i kroppen.
- **Axelns böjda streck framifrån är nästan borta.** I bilden går det in över magen, och där finns ingen arm längre. Strecket mellan armen och magen syns längre ner.
- **Halsbandet ligger innanför armarna**, nära kroppen. `hals.axlar` är borttaget. Där axeln sitter har bandet inga pärlor (`hals.axel`, grader från mitten fram), annars hade en lyft arm skurit genom dem.
- **Hunden, lejonet, elefanten och de stora robotarna vinkar lägre** (`vila.upp`), så att handen inte går in i örat, manen eller huvudet. Musen och katten vinkar också lägre, för annars låg morrhåren över handen.
- **Svansen vajar åt samma håll som armen bredvid** när figuren går, så att armen inte svänger in i den. Rävens och kattens svanstopp är dessutom flyttad 3–6 mått bakåt. Det syns bara från sidan. [Alla 14 svansar bakifrån, ett helt steg](figurer-3d/svansar-gang.webp).
- **Pingvinens och ugglans vingar** har ett eget streck längs kanten. Vingen ligger så tätt mot kroppen att den vanliga konturen blev ojämn från sidan. Vingen är bredare än i provet, så att den är ett helt löv också framifrån. Det kostade ungefär en halv procentenhet.

### De sex med egen form (#1034)

- **Biets vingar sitter tätt mot ryggen, innanför manteln.** Framifrån syns de med mantel på, och bakifrån täcker manteln insidan av dem, som i dagens bilder. De är täckande, inte genomskinliga som i bilden, för en genomskinlig del får ingen kontur.
- **Sköldpaddan** har magens rutmönster framtill och skalet baktill, med en kant där de möts. I dagens bild är skalet slätt bakifrån. I 3D har det rutor, så att man ser att det är ett skal.
- **Fårets ull** är puffar på sidorna och ryggen, bakom armarna. Halsbandet går fritt ovanför dem. Hjässan är mörk framifrån och bakhuvudet vitt, som i bilderna, och gränsen går strax bakom öronen.
- **Igelkottens taggar** ligger över ryggen, hjässan och nacken och pekar bakåt och nedåt. I dagens bild är ryggen slät. Taggarna i nacken börjar under kepsens kant, och en krage av taggar sitter under hakan.
- **Ugglans och pingvinens halsband** går runt kroppen ovanför vingarna, för de har ingen hals. Vingarna lyfts till vågrätt, inte högre, så att de går fria från bandet. När de går hålls vingarna lite ut och svänger hälften så långt, annars går vingens kant in i kroppen. När de vinkar lutar vingen inte framåt som en arm, för då syntes undersidan som ett extra streck.
- **I sängen** sjunker skalet, taggarna och raketerna ner i madrassen. Blixtrobotens raketer sticker ut vid sidan av täcket på provsidan. Provsidans täcke har fast form och är breddat för robotens senare steg.
- **I appens säng ryms alla steg.** Täcket i 3D-rummet (#1029, `rum-tacke.js`, inte i den här grenen) formas efter den som ligger där. Sängarna är 0,92–1,38 m breda. Liggande är robotarna 0,68 m (steg 1), 0,78 (Megarobot), 0,82 (Kraftrobot), 0,83 (Taggrobot) och 0,99 (Blixtrobot). Blixtrobotens raketer når alltså 3–4 cm utanför madrassen på de smalaste sängarna. Täcket går 12 cm utanför på varje sida, så de ryms under det. Draken är bredast av alla, 1,04 m. Det är räknat, inte prövat i rummet.
- **Robotens rygg i de senare stegen är vald:** steg 1:s rygg med luckan i rätt storlek och figurens färger. Dagens bilder klipper antennerna och taggarna i överkant. I 3D är de hela.
- **Blixtrobotens armar svänger hälften så långt** när den går, för raketerna sitter bakom dem. Alla robotar vinkar lite lägre än de andra, så att handen går fri från det breda huvudet.

### De tolv från Halloween och jul (#1035)

**Kropparna.** Nio har standardkroppen. Julpingvinen har pingvinens, i egna färger. Spöket och snögubben har egna kroppar.

**Figurer utan ben.** Rörelserna är samma som för alla andra.

- **Spöket** svävar 11 cm över golvet, som i bilden. När det går gungar det fram utan steg. När det sitter vilar fållen på sitsen.
- **Snögubben** vaggar fram på den nedersta bollen. När han sitter står bollen på sitsen.

**Figurens eget plagg och ett köpt på samma plats.** Som i dagens bild behåller figuren sitt eget plagg, och det köpta läggs utanpå.

| Eget plagg | Med ett köpt |
|---|---|
| Snögubbens och julpingvinens halsduk | Halsbandet ligger utanpå halsduken (`kropp.runt` räknar med den) |
| Häxkattens och renens halsband med bjällra, vampyrens rosett | Halsbandet ligger utanpå. Smycket täcker det mesta av bjällran och rosetten |
| Tomtenissens luva | Kepsen går utanpå luvan, på samma plats som på alla andra. De andra hattarna är smalare än luvan och hade försvunnit i den, så de står 9,5 mått högre, uppe på den (`hatt.luva`). Den vita kanten syns under hatten, och spetsen med tofsen sticker ut till höger |
| Vampyrens mantel | En köpt mantel, vingar och säcken hänger utanpå hans egen. Den egna syns nedanför den röda manteln, som i bilden |

**Hatten** har samma storlek som i dagens bild på alla tolv, och samma plats utom på tomtenissen. Pumpans stjälk och blad döljs av den. Fladdermusens, häxkattens och isbjörnens öron och renens horn sticker ut, som i bilden.

**Val för enskilda figurer**

- **Fladdermusens och vampyrens armar** svänger hälften så långt när de går, så att de går fria från vingarna och manteln.
- **Vampyrens mantel** hänger bakom sitsen när han sitter.
- **Tomtenissens luva** går ner i nacken, som i dagens baksida.
- **Häxkattens måne** sitter där den sitter i dagens bild, men kepsens skärm sticker ut framåt i 3D och skymmer den. Längre ner hade månen hamnat mellan ögonen också utan keps. Stjärnan på svansen sitter på baksidan, där den syns i dag.

### Hattarna och halssakerna (#1036)

**Hattarna**

- **Smala hattar står på hjässan.** I den platta bilden ligger hatten ovanpå pannan. Huvudet i 3D är runt, så en hatt som är smalare än huvudet når inte lika långt ner. Toppen och bredden är bildens.
- **Baksidan** har samma märken som framsidan (stjärna, prickar, juveler), som i dagens bild bakifrån. Pumpans ansikte finns bara fram.
- **Kronorna** har sex uddar runt om. Framifrån syns tre, som i bilden. Väggens kontur smalnar av upp mot spetsen, för annars blir udden platt från sidan (`kanter` i `krona()`).
- **Pumpan och riddarhjälmen** är små och sitter på hjässan. Ansiktet syns helt.
- **Öronmuffarna** sitter vid sidan av huvudet, lite lägre än i bilden. Bygeln går i en båge över hjässan. Mellanrummet under den finns i bilden också.
- **Luciakronans lågor** är stilla, med ett mjukt sken. Tre av de åtta ljusen står bak, så att kronan är hel från alla håll.
- **Blommorna i kransen** är platta och lika stora som i bilden, med mörk ring och gul mitt. Kronbladen har inget eget streck. Med streck blev de svarta klumpar i 3D.
- **Kockmössan** har ett gräddvitt band, och stjärnkronan har en stor stjärna på varje spets i stället för en liten på mittspetsen. I bildens storlek täckte strecket nästan hela stjärnan.
- **Öron, horn, antenner och tofsar som syns tydligt i bilden syns i 3D också**, och går rakt ut genom hatten med ett streck runt där de möter den (`genom.js`). Hatten är rund i 3D och når längre ut än i den platta bilden. Därför flyttas delen lika mycket: utåt på en tät hatt, uppåt på en krona, så att den syns mellan uddarna. Så långt står i hattens recept (`stick`) och foten sitter kvar i huvudet. Utan hatt ser figuren ut som förut. Testet jämför med ytan som syns i dagens bild (`test/helpers/figur3d-bildytor.js`), minst 60 procent av den.
- **Från sidan** ser man delen komma ut genom hattens sida. I dagens platta bild finns ingen sådan vy. Delen skärs av precis vid hattens yta, och ett jämnt streck följer snittet runt om.
- **Några delar har en egen plats i en viss hatt** (`hattar` i figurens `uppstick`). Julrenens horn går bakom vikinghjälmens horn och bakom öronmuffarnas bygel, annars skär de genom varandra. De runda öronen (björn, tiger, panda, koala, isbjörn) sitter lägre i stråhatten och slutar vid brättet. Taggrobotens sidotaggar göms bakom öronen och hornen på de tre bandplaggen, och mittaggen syns emellan.
- **Några delar syns mer än i bilden:** drakens horn i pumpan och luciakronan, rådjurets horn i pumpan och stråhatten, getens horn i cowboyhatten och Megarobotens antenner i kockmössan. En hel del med kontur kan inte bli mindre än så utan att bli en lös flisa. Blomkransen ligger lägre i 3D än i bilden, så där syns öronen mer på flera figurer.
- **Det som inte syns i dagens bild göms helt.** Syns delen inte alls bredvid hatten, eller bara som en spets eller en svart kontur, ritas den inte när hatten är på, från något håll. Annars hade den blivit en lös prick eller ett hål i hatten snett framifrån. Så här är det:

| Figur | Hattar där delen göms |
|---|---|
| Grisen (öronen) | keps, krona, stjärnkrona, stråhatt |
| Draken (hornen) | keps, krona, stjärnkrona, kockmössa, vikinghjälm |
| Kaninen (öronen) | keps, tomtemössa, vintermössa, stråhatt, kockmössa, vikinghjälm |
| Geten (hornen) | keps, tomtemössa, vintermössa, stråhatt, kockmössa, vikinghjälm, tomteluva, pumpa |
| Kon (hornen) | keps, krona, stjärnkrona, tomtemössa, vintermössa, stråhatt, cowboyhatt, kockmössa, vikinghjälm, blomkrans, pumpa, tomteluva, luciakrona |
| Rådjuret (hornen) | keps, kockmössa, vikinghjälm |
| Biet (antennerna) | keps, vintermössa, kockmössa, vikinghjälm, pumpa |
| Kycklingen (tofsen) | keps, krona, stjärnkrona, tomtemössa, vintermössa, stråhatt, cowboyhatt, kockmössa, vikinghjälm, riddarhjälm, månhatt, pumpa, tomteluva |
| Hamstern (öronen) | keps, krona, stjärnkrona, stråhatt |
| Ugglan (örontofsarna) | kattöron |
| Enhörningen (hornet, inte öronen) | partyhatt, kockmössa, pumpa |
| Megaroboten (antennerna) | vikinghjälm, djuröron, kattöron |
| Taggroboten (taggarna) | keps, krona, stjärnkrona, vikinghjälm. Mittaggen göms också i partyhatten |

- **Häxkattens måne** syns under de smala hattarna. Bara kepsen skymmer den.
- **Robotens bygel** (djuröron, kattöron, monsterhorn, renhorn) syns bara mitt på det platta huvudet. Ändarna går in i det.

**Halssakerna**

- **Varvet är smalare vid sidorna** än fram och bak, så att en arm som vinkar går fri. Fram ligger det på bildens höjd.
- **Pingvinen, julpingvinen, ugglan och spöket har ingen hals.** Där går varvet runt hela kroppen, ovanför vingarna eller armarna, och blir längre än i bilden. Spöket lyfter armen lite mindre än andra när det vinkar, så att den går fri från fjäderboan.
- **Flugan och slipsen** har ett band runt halsen, som syns bakifrån. I dagens bild syns själva flugan och slipsen bakifrån också.
- **Slipsens knut** sitter under hakan. I bilden ligger den ovanpå hakan.
- **Halsduken och den stickade** har en ände på ryggen också, som i dagens baksida.
- **Vampyrkragen** är öppen fram och vikt utåt närmast öppningen, så att det lila syns framifrån. Bakifrån är den en låg mörk krage.
- **Axelplattorna på Kraftroboten och Megaroboten** (`platar` i receptet): fjäderboan ligger utanpå dem, som i bilden (`hals.utanpa`). På Kraftroboten ligger halsdukarna, prickscarfen, slipsens band, flugans band och vampyrkragen mellan plattorna, och plattorna syns hela (`hals.mellan`). Medaljens och amulettens band går också ner mellan dem, och pärlhalsbandet går under dem. Megaroboten har smalare plattor, och där räcker kroppens egen kant. Axlarna sitter 2,5–3 mått längre ut och 5–6 mått lägre än i bilden, så att en lyft arm går fri från boan. [Kraftroboten före och efter](figurer-3d/kraftrobot-halssaker-fore-efter.webp).
- **Vampyrkragen** följer med plattan ner på elefanten. På tomtenissen ligger spetsarna utanpå skägget (`hals.skagg`), så de sitter högre än i bilden.
- **Igelkottens taggkrage** under hakan ligger innanför halsduken, medaljen och amuletten. De andra taggarna sticker upp bredvid den.

**Hattarna i sängen**

Så långt når hatten ovanför hjässan när figuren sover, i meter. Hattarna har bildens storlek och ändras inte för sängens skull.

| Hatt | Största | De flesta | Tomtenissen | Grodan | Robotarna | Lejonet, pumpgubben |
|---|---|---|---|---|---|---|
| `keps` | **0,34** | 0,26 | 0,26 | 0,34 | 0,33 | 0,29 |
| `partyhatt` | **0,41** | 0,29 | 0,41 | 0,37 | 0,33 | 0,31 |
| `krona` | **0,40** | 0,28 | 0,40 | 0,35 | 0,34 | 0,31 |
| `tomtemossa` | **0,37** | 0,26 | 0,37 | 0,33 | 0,29 | 0,28 |
| `trollkarlshatt` | **0,39** | 0,27 | 0,39 | 0,35 | 0,31 | 0,30 |
| `vintermossa` | **0,41** | 0,29 | 0,41 | 0,37 | 0,36 | 0,32 |
| `strahatt` | **0,35** | 0,24 | 0,35 | 0,31 | 0,27 | 0,26 |
| `cowboyhatt` | **0,35** | 0,24 | 0,35 | 0,31 | 0,27 | 0,26 |
| `kockmossa` | **0,41** | 0,29 | 0,41 | 0,36 | 0,34 | 0,32 |
| `vikinghjalm` | **0,38** | 0,27 | 0,38 | 0,34 | 0,33 | 0,29 |
| `riddarhjalm` | **0,42** | 0,30 | 0,42 | 0,38 | 0,34 | 0,33 |
| `djuroron` | **0,39** | 0,28 | 0,39 | 0,35 | 0,27 | 0,30 |
| `myst-blomkrans` | **0,25** | 0,13 | 0,25 | 0,20 | 0,14 | 0,15 |
| `myst-manhatt` | **0,35** | 0,24 | 0,35 | 0,31 | 0,27 | 0,26 |
| `myst-stjarnkrona` | **0,43** | 0,31 | 0,43 | 0,38 | 0,36 | 0,33 |
| `hw-kattoron` | **0,40** | 0,29 | 0,40 | 0,36 | 0,28 | 0,31 |
| `hw-monsterhorn` | **0,39** | 0,27 | 0,39 | 0,35 | 0,27 | 0,30 |
| `hw-haxhatt` | **0,39** | 0,27 | 0,39 | 0,35 | 0,31 | 0,30 |
| `hw-pumpahuvud` | **0,39** | 0,28 | 0,39 | 0,35 | 0,34 | 0,30 |
| `jul-tomteluva` | **0,37** | 0,25 | 0,37 | 0,33 | 0,32 | 0,28 |
| `jul-renhorn` | **0,40** | 0,29 | 0,40 | 0,36 | 0,28 | 0,31 |
| `jul-oronmuffar` | **0,32** | 0,21 | 0,32 | 0,28 | 0,20 | 0,23 |
| `jul-luciakrona` | **0,35** | 0,23 | 0,35 | 0,30 | 0,27 | 0,26 |

- **Mätt så här:** figuren ligger i `sova`, och måttet är avståndet längs sängen (−z) från hjässan till hattens yttersta punkt, med kontur. Hjässan är huvudets översta punkt, utan öron och utan kontur. Skalan är figurens vanliga, 80 mått i bilden på en meter. Alla 42 figurer och robotens fyra senare utseenden är mätta. "Största" är över alla figurer.
- **`figur.hatthojd()`** ger samma tal i koden för figuren och hatten den bär.
- **Undantagen:** tomtenissen har hatten uppe på sin luva. Grodans och robotarnas hattar sitter högre. Lejonet och pumpgubben har lägre hjässa än de andra, men hatten sitter på samma plats. Spöket ligger 1 cm under de flesta.
- **Höga hattar går genom sänggaveln i provsidans säng:** partyhatten, trollkarlshatten, häxhatten (`hw-haxhatt`) och renhornen (`jul-renhorn`), och på grodan också vikinghjälmen, kockmössan och kattöronen (`hw-kattoron`). Provsidans säng är en attrapp med fast avstånd till gaveln. Hattarna är inte ändrade för det.

### Hand- och ansiktssakerna (#1037)

**Handsakerna**

- **Saken följer handen.** I dagens bild ligger den på samma plats på alla figurer. I 3D sitter den i handen, så på en vinge eller en gren hamnar den där handen är.
- **Den lutar lite framåt** runt handen, så att det som är högt går fritt från öronen. Framifrån syns lutningen knappt. Gitarren, boken, paketet och godispåsen är för tjocka att gripa om, och hålls framför handen.
- **Baksidan** har samma märken som framsidan, för i dagens bild är baksidan framsidan spegelvänd.
- **Den som bär något vinkar med den andra handen.** Annars hade saken följt med upp i ansiktet.
- **I sängen** ligger saken ner på madrassen med handen kvar runt den. Den försvinner inte. Ballongen pekar rakt upp i stället.
- **Fiskespöet** är flyttat 5,5 mått utåt, så att spöet går genom handen. I bilden går det bredvid.
- **Glittret närmast kroppen** på trollstaven och häxstaven sitter lite närmare staven än i bilden och en bit framför, så att det inte hamnar inne i kroppen.
- **Paraplyet, paketet, blomman och några till** hålls 1–4 mått längre ut än i bilden, så att de går fria från breda kroppar.
- **Ballongen är täckande**, som i bilden.

**Ansiktssakerna**

- **Höjden är bildens** på alla figurer. Djupet följer figurens eget ansikte: glas och masker välver sig som huvudet och ligger framför ögonen.
- **Glasen är täckande**, som i dagens bild. Därför syns inte ögonen blinka bakom dem. Genom spökmaskens hål syns ögonen, och de blinkar som vanligt.
- **Bara de rosiga kinderna är genomskinliga** (0,85, som i bilden). De kostar ett ritanrop till.
- **Bakifrån** har dagens bild inga ansiktssaker. Skalmarna går därför in i huvudet vid sidan. **Bandaget och ögonlappens band går runt hela huvudet** (#1039), annars slutar de tvärt när figuren vänder sig om. På lejonet och igelkotten går de in under manen och taggarna (`bandslut`). Mustaschens spetsar syns som en smal kant bakifrån. Tomteskägget är bredare än huvudet framifrån, som i bilden, och därför syns dess kanter bakifrån också.
- **Konturen är flyttad 2,6 mått framåt** (`KANTFRAM` i `ansikten.js`), annars går den ner i ansiktet på platta ytor som robotens. Spökmasken har den inte, för där hade den täckt ögonen.
- **Spökmaskens hål** följer figurens egna ögon. Grodans ögon sitter ovanför masken, så där syns ansiktet genom två hela runda hål, som i bilden. Hålen har en egen ring som streck, och maskens nederkant viker undan för den. Tomtenissens ögon sitter 4 mått lägre än hålen, så han har samma ringar på bildens plats, och ögonen syns delvis genom dem och delvis under masken, som i bilden.
- **Ögonlappens band** går snett över ansiktet, också över det andra ögat, som i bilden.
- **De rosiga kinderna** sitter 1–2 mått längre in än i bilden på runda huvuden. Annars hänger de utanför ansiktet snett framifrån.
- **Tomteskägget** hänger framför halsdukarna, slipsen och vampyrkragen, framför tomtenissens eget skägg och framför julpingvinens egen halsduk (`hals.haka`). I dagens bild ligger det som tas på sist överst, så där kan halsduken ligga på skägget. Fjäderboan, flugan och smyckena sticker fram nedanför skägget. Snögubbens halsduk sitter högre upp och täcker skäggets nederkant.
- **Mustaschen och skägget ligger tätt mot ansiktet** (#1039), och skägget tätt mot bröstet när figuren inte har något om halsen. Då går den vanliga konturen ner i ansiktet, så ett eget streck följer kanten på alla figurer. Skägget går också fritt från taggarna i Taggrobotens krage (`hals.haka`).
- **Tomtenissens egen luva** har en vit kant som når ner till ögonen. Glas, masker och band ligger utanpå den (`ansikte.brattet`), som i bilden. Från sidan står mustaschen ut en bit, för den ligger utanpå hans näsa.
- **Den glada masken på pingvinen och julpingvinen** har en urringning för näbben, som sitter högre än på kycklingen och ugglan. I bilden ligger masken platt över näbbens överkant. Där följer ett eget streck maskens kant, för den vanliga konturen blev en svart kil i urringningen.
- **Elefantens snabel** börjar bakom mustaschen och skägget och hänger ner nedanför mustaschen. **Snögubbens morot** sticker fram genom dem. I den platta bilden täcks båda. Moroten sticker också fram framför den glada masken, glasögonen och spökmasken.
- **Rävens svans** täcker bakifrån nästan hela paketet och delar av boken, gitarren och godispåsen när räven står. I dagens bild ligger saken ovanpå svansen.
- **Pärlhalsbandet under tomteskägget på pingvinen:** de flesta pärlorna är dolda, och några syns som halva prickar längs skäggets kant. Bara hänget syns helt nedanför.
- **Snett framifrån** syns ögats vita bredvid ögonlappen och snorkelmasken, för de är smalare än ögonen.

### Ryggsakerna (#1038)

- **Saken hänger utanpå allt figuren har på ryggen**: bakhuvudet, svansen, skalet, taggarna, ullen, raketerna, egna vingar, egen mantel, och det den har om halsen. Det räknas ut ur figurens egna former, så en ny figur behöver inga nya mått.
- **Höjden ligger mitt emellan.** I dagens bild hänger mantlarna och de små vingarna 13 mått lägre bakifrån än framifrån. I 3D är det samma plagg. Mantlarna sitter mitt emellan. De små vingarna sitter 3 mått lägre än i framsidan och är 13 % bredare, så att de sticker ut framifrån på alla figurer. Bakifrån är de därför högre och bredare än i dag.
- **Svansen ligger under manteln** och sticker ut vid sidan och nedanför, som i dagens bild. Den som har svans får en kortare mantel, för i 3D sitter svansen högre: hjältemanteln är 6 mått kortare och vampyrmanteln 9. Under vingarna och säcken syns svansen hel. Räven och katten har svansen långt bak, så vingarna står ut en bit från ryggen. Ett mörkt fäste går in till ryggen, och det syns från sidan.
- **Mantlarna sitter fast i nacken.** Hjältemantelns gula krage är ett enda band som går runt tygets sidor och in till halsen, på robotarna in under axelplattorna. På den som har svans går bandet i stället över tygets kant och in under huvudet till nacken. Där når den kortare manteln inte ut nedanför armarna, så tyget är brett ända upp och syns rött på båda sidor om halsen, som i dagens bild. Testet mäter det på alla 15. På vampyrmanteln går ett ok av samma tyg från överkanten in till halsen. I dagens bild syns inget av det, men utan fästet hänger tyget löst bakom figuren.
- **Mantlarna vajar.** Den nedre delen följer svansen, lyfter lite när figuren går och mer i hoppet. Det är leder, ingen tygsimulering. Vingarna fälls bakåt när figuren går och hoppar.
- **När figuren sitter** hänger mantlarna ovanför sitsen. De slutar minst 7 mått ovanför undersidan som figuren sitter på.
- **I sängen** plattas saken till och ligger på madrassen under figuren. Mantlarna breds ut på bredden, så att kragen och kanten syns bredvid alla figurer, också pingvinen och Blixtroboten. Av hjältemantelns krage ligger bara delen på ryggen kvar (leden `ryggL`). Bandet in till halsen (`ryggF`) göms, för tillplattat blir det ett trassel. Fladdermusvingarna och snöängelvingarna viks uppåt mot kudden. Allt ryms i en säng som är 0,9 meter bred.
- **Små vingar framifrån** syns som en kant på var sida, också på pingvinen, ugglan och biet. På biet är kanten smalare än i dag, för biets egna vingar är täckande i 3D. Minst syns drakvingarna där, bara spetsen.
- **Fladdermusvingarna och snöängelvingarna** är av samma skäl en aning smalare framifrån än i bilden. Bakifrån är de lika breda.
- **Stjärnorna** på fé- och änglavingarna är gula med tunnare streck. I dagens bild är de så små att strecket täcker nästan allt det gula.
- **Vingarnas spetsar och uddar** är kvar från bildens form. Testet mäter att konturen når till inom 2,5 mått från varje hörn.
- **Févingarna är täckande.** I dagens bild är de lite genomskinliga. En genomskinlig del får ingen kontur och kostar ett ritanrop.
- **Halsduken och fjäderboan på pingvinen** syns bakifrån ovanför de små vingarna och vampyrmanteln. I dagens baksida täcks de. Pingvinen har ingen hals, så varvet sitter högre där.
- **Säckens rem** går i en båge längs nacken ner i den andra axeln. I dagens bild går den högre, över bakhuvudet, och slutar i luften bredvid. I sängen ligger den kvar mot kroppen. På biet går den in bakom den egna vingen. På igelkotten har den nästan samma färg som taggarna, som i dagens bild, och syns därför svagt. Ovanför säckens kant syns mest rosetten och en smal bit av paketet.
- **Halssaker under de stora vingarna.** Bakifrån syns i dag en bit av vampyrkragen och fjäderboan nedanför fladdermusvingarna och snöängelvingarna. I 3D täcker vingarna dem: halssaken går runt halsen, och vingarnas nederkant når 6–7 mått längre ner. Högre upp skulle vingarna täcka mer av huvudet och hattarna än i dag.

### Plaggen i 3D-rummet (#1043)

Bilder: [räven, pingvinen, roboten och tomtenissen med sex saker i alla fem sängar](figurer-3d/rum-sangar.webp), [samma på sex sittplatser](figurer-3d/rum-stolar.webp), [mantlarna i fåtöljen på nära håll](figurer-3d/rum-fatolj-mantel.webp). De är gjorda med `karta` på `preview/rum-3d-figur.html`.

- **Saken i handen ligger på täcket.** Rummet sänker kroppen 10 cm i madrassen, och då hamnade saken under täcket: ballongen blev en bula. Armen som bär ligger också på täcket. Täcket trycks ner under saken, men aldrig ner i kroppen.
- **Figuren flyttar sig åt vänster i sängen** när saken annars når utanför sängens kant. På några figurer räcker det inte i de smala sängarna (enkelsängen, hängmattan och golvmadrassen). Där når ballongen, blomman, fiskespöet, paraplyet, godisklubban och polkagrisstaven ut, högst 15 cm på fladdermusen, 13 på draken och 10 på pingvinen. Det är luft där, om inte en annan möbel står tätt intill.
- **Det på ryggen flyttas upp på kudden**, bredvid huvudet, och lutar mer. Under täcket syntes mantlarna inte alls. Nu känns manteln, vingarna och säcken igen, och figuren ligger lika djupt som förut.
- **Stolarna med smalt ryggstöd** (köksstolen, barnstolen, matbänken): med mantel sitter figuren längre bak, så att manteln hänger utanpå ryggstödet. Med vingar eller säck sitter den halvvägs. Utan något på ryggen sitter den som förut. Djupa kroppar, som pingvinens, går då några centimeter in i ryggstödet, men manteln täcker det bakifrån.
- **Barnstolens skål** står 8 cm längre in på brickan, som når längre bakåt. Då göms den i magen på alla 42 figurer, med mantel, med vingar och utan.
- **Fåtöljen:** alla sitter 7 cm längre fram, så att vingarna och säcken går fria. Mantelns nederkant ligger mot sitsen och armstöden. Det ser ut som instoppat tyg, inte som att det skär igenom, varken i elevens kamera eller på nära håll.
- **Hängmattans stolpar** står längre ut, så att höga hattar ryms. I enkelsängen når tomtenissens stjärnkrona 1,3 cm in i gaveln och hans riddarhjälm 0,6 cm. Det syns inte.
- **Bandaget och ögonlappens band** går fria från kudden och ryggstöden. Sett på räven, pingvinen, roboten och tomtenissen.
- **Nära en möbel dras armen in**, så att saken hålls framför magen i stället för ute åt sidan (`satIntill`). Sett framifrån täcker höga saker (ballongen, svärdet, blomman, glasstruten, godisklubban och gitarren) då en del av ansiktet, och elefantens snabel går igenom boken och godispåsen. Är möbeln rakt framför dras armen lite bakåt. Rummet räknar ut hur nära möbeln är (`rum-intill.js`). Talen ändras jämnt, och armen glider mjukt också med minskad rörelse. Längs en rad möbler stannar armen inne förbi luckor på upp till en halvmeter. Figuren ritas precis där den går. Bilder: [intill möbler](figurer-3d/rum-intill-mobler.webp).
- **Lite beröring är godtaget.** Kroppens mitt står en decimeter från möbeln, så tätt intill är en del av saken inne i möbeln. I snitt är det en tredjedel av sakens punkter, räknat på alla 42 figurer och 15 saker. I en femtedel av fallen är det över hälften. Mest är det på spöket, julpingvinen och pingvinen: ungefär tre fjärdedelar i snitt, och 80–90 % med fiskespöet, svärdet och gitarren på de två första. Saken kan också gå in i magen på breda figurer. Ingen stor lös bit syns på andra sidan av köksön, soffan, garderoben eller bokhyllan.
- **Bakifrån, i elevens egen kamera, döljer ryggen saken** medan armen är indragen. Den syns igen när figuren går från möbeln.
- **Den som inte bär något** går som förut, och kroppen kan då gå in en bit i möbeln. Den platta figuren går också som förut.
- **Framför fönstret** döljs det figuren bär till hälften när den står tätt intill, precis som figuren själv. Det är rummets sätt och är kvar.
- **Namnskyltar** har bara djuren i rummet, inte figuren. Ingen hatt kan alltså krocka med en egen skylt.

`test/rum3d-plagg.test.js` mäter sakerna mot täcket, gaveln, stolparna och ryggstöden i den hela formen. `test/rum3d-intill.test.js` mäter armen nära möblerna.
